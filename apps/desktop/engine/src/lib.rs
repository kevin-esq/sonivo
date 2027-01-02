//! Playback core: streams audio files from disk and mixes them on one clock (ADR-0121).

use std::fs::{self, File};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicU64, AtomicUsize, Ordering::Relaxed};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{BufferSize, Device, FromSample, SampleFormat, SizedSample, StreamConfig};
use rtrb::{Consumer, Producer};
use symphonia::core::codecs::audio::{AudioDecoder, AudioDecoderOptions};
use symphonia::core::formats::probe::Hint;
use symphonia::core::formats::{FormatReader, SeekMode, SeekTo, TrackType};
use symphonia::core::io::MediaSourceStream;
use symphonia::core::units::Time;

pub type Result<T> = std::result::Result<T, Box<dyn std::error::Error + Send + Sync>>;

/// Where one track goes: `output` is the first channel of its stereo pair.
#[derive(Clone, Copy)]
pub struct Route {
    pub gain: f32,
    pub output: usize,
}

#[derive(Debug, PartialEq)]
pub enum Block {
    Full,
    /// The disk reader fell behind: the block was padded with silence.
    Starved,
    Finished,
}

/// Mixes interleaved stereo tracks into `out`. Every live track advances by the same number of
/// frames, so a late track delays all of them instead of drifting. Real-time safe: no allocation.
/// Also returns how many frames of the song were mixed; the rest of `out` is silence.
pub fn mix(
    tracks: &mut [Consumer<f32>],
    routes: &[Route],
    out: &mut [f32],
    channels: usize,
) -> (Block, usize) {
    out.fill(0.0);
    let frames = out.len() / channels;

    let mut ready = frames;
    let mut live = false;
    let mut waiting = false;
    let mut tail = 0;
    for track in tracks.iter() {
        // Read the flag before the count: data pushed before the drop is then visible.
        let done = track.is_abandoned();
        let available = track.slots() / 2;
        if done {
            tail = tail.max(available);
        } else {
            waiting = true;
            ready = ready.min(available);
        }
        live |= !done || available > 0;
    }
    if !live {
        return (Block::Finished, 0);
    }
    // Once every file is fully read, the song ends where its longest tail does.
    if !waiting {
        ready = frames.min(tail);
    }

    for (track, route) in tracks.iter_mut().zip(routes) {
        let take = ready.min(track.slots() / 2);
        let Ok(chunk) = track.read_chunk(take * 2) else {
            continue;
        };
        let (head, tail) = chunk.as_slices();
        for (index, sample) in head.iter().chain(tail).enumerate() {
            out[(index / 2) * channels + route.output + index % 2] += sample * route.gain;
        }
        chunk.commit_all();
    }

    for sample in out.iter_mut() {
        *sample = sample.clamp(-1.0, 1.0);
    }
    if waiting && ready < frames {
        (Block::Starved, ready)
    } else {
        (Block::Full, ready)
    }
}

/// Streaming rate conversion of stereo frames by Catmull-Rom interpolation.
// shortcut: no low-pass filter; move to a windowed-sinc resampler (e.g. rubato) if aliasing is
// audible, which matters most when the file rate is above the device rate.
struct Resampler {
    from: u32,
    to: u32,
    frames: Vec<[f32; 2]>,
    index: usize,
    /// Position between `index` and `index + 1`, in `to`-ths of a frame.
    fraction: u32,
}

impl Resampler {
    fn new(from: u32, to: u32) -> Self {
        Self {
            from,
            to,
            frames: Vec::new(),
            index: 1,
            fraction: 0,
        }
    }

    fn push(&mut self, frame: [f32; 2]) {
        // The curve needs one frame of history before the first one.
        if self.frames.is_empty() {
            self.frames.push(frame);
        }
        self.frames.push(frame);
    }

    /// Repeats the last frame so that the tail of the file comes out.
    fn flush(&mut self) {
        if let Some(last) = self.frames.last().copied() {
            self.frames.extend([last, last]);
        }
    }

    /// Appends every output frame that the input so far allows, as interleaved samples.
    fn pull(&mut self, out: &mut Vec<f32>) {
        while self.index + 2 < self.frames.len() {
            let t = self.fraction as f32 / self.to as f32;
            let [a, b, c, d] = [0, 1, 2, 3].map(|n| self.frames[self.index - 1 + n]);
            for side in 0..2 {
                let (p0, p1, p2, p3) = (a[side], b[side], c[side], d[side]);
                out.push(
                    p1 + 0.5
                        * t
                        * (p2 - p0
                            + t * (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3
                                + t * (3.0 * (p1 - p2) + p3 - p0))),
                );
            }
            self.fraction += self.from;
            self.index += (self.fraction / self.to) as usize;
            self.fraction %= self.to;
        }
        // Keep one real frame: an empty buffer would make `push` add the history again.
        let used = (self.index - 1).min(self.frames.len().saturating_sub(1));
        self.frames.drain(..used);
        self.index -= used;
    }
}

/// Length in seconds of an audio file, or 0 when the container does not say.
fn seconds_of(format: &dyn FormatReader, rate: u32) -> f64 {
    format
        .default_track(TrackType::Audio)
        .and_then(|t| t.num_frames)
        .map_or(0.0, |frames| frames as f64 / f64::from(rate))
}

/// One file being decoded into its ring buffer.
pub struct Source {
    format: Box<dyn FormatReader>,
    decoder: Box<dyn AudioDecoder>,
    track_id: u32,
    channels: usize,
    pub seconds: f64,
    resampler: Resampler,
    /// Frames to drop because the container could only seek to an earlier point.
    skip: u64,
    ended: bool,
    decoded: Vec<f32>,
    stereo: Vec<f32>,
    sent: usize,
}

impl Source {
    /// Opens a file to be played at `rate`, beginning `start` seconds in.
    pub fn open(path: &Path, rate: u32, start: f64) -> Result<Self> {
        let stream = MediaSourceStream::new(Box::new(File::open(path)?), Default::default());
        let mut hint = Hint::new();
        if let Some(extension) = path.extension().and_then(|e| e.to_str()) {
            hint.with_extension(extension);
        }
        let mut format = symphonia::default::get_probe().probe(
            &hint,
            stream,
            Default::default(),
            Default::default(),
        )?;
        let track = format
            .default_track(TrackType::Audio)
            .ok_or("no audio track")?;
        let params = track
            .codec_params
            .as_ref()
            .and_then(|p| p.audio())
            .ok_or("no audio parameters")?;
        let sample_rate = params.sample_rate.ok_or("unknown sample rate")?;
        let channels = params
            .channels
            .as_ref()
            .map(|c| c.count())
            .ok_or("unknown channel layout")?;
        let track_id = track.id;
        let decoder = symphonia::default::get_codecs()
            .make_audio_decoder(params, &AudioDecoderOptions::default())?;
        let seconds = seconds_of(format.as_ref(), sample_rate);
        let mut skip = 0;
        let mut ended = false;
        if start > 0.0 {
            if seconds > 0.0 && start >= seconds {
                ended = true;
            } else {
                let time = Time::try_from_secs_f64(start).ok_or("invalid position")?;
                let to = SeekTo::Time {
                    time,
                    track_id: Some(track_id),
                };
                let seeked = format.seek(SeekMode::Accurate, to)?;
                // Audio containers count time in frames.
                skip = seeked
                    .required_ts
                    .get()
                    .saturating_sub(seeked.actual_ts.get())
                    .max(0) as u64;
            }
        }
        Ok(Self {
            format,
            decoder,
            track_id,
            channels,
            seconds,
            resampler: Resampler::new(sample_rate, rate),
            skip,
            ended,
            decoded: Vec::new(),
            stereo: Vec::new(),
            sent: 0,
        })
    }

    /// Decodes until the ring is full. Returns `false` once the file is exhausted.
    pub fn fill(&mut self, ring: &mut Producer<f32>) -> Result<bool> {
        loop {
            let (_, rest) = ring.push_partial_slice(&self.stereo[self.sent..]);
            self.sent = self.stereo.len() - rest.len();
            if self.sent < self.stereo.len() {
                return Ok(true);
            }
            if self.ended {
                return Ok(false);
            }
            let Some(packet) = self.format.next_packet()? else {
                self.ended = true;
                self.stereo.clear();
                self.sent = 0;
                self.resampler.flush();
                self.resampler.pull(&mut self.stereo);
                continue;
            };
            if packet.track_id != self.track_id {
                continue;
            }
            let audio = self.decoder.decode(&packet)?;
            self.decoded.resize(audio.samples_interleaved(), 0.0);
            audio.copy_to_slice_interleaved(&mut self.decoded);
            self.stereo.clear();
            self.sent = 0;
            // Mono is duplicated; channels beyond the first two are ignored.
            let right = usize::from(self.channels > 1);
            for frame in self.decoded.chunks_exact(self.channels) {
                if self.skip > 0 {
                    self.skip -= 1;
                    continue;
                }
                self.resampler.push([frame[0], frame[right]]);
            }
            self.resampler.pull(&mut self.stereo);
        }
    }
}

/// Live counters, written by the audio thread.
#[derive(Default)]
pub struct Stats {
    pub callbacks: AtomicU64,
    pub frames: AtomicU64,
    pub starved: AtomicU64,
    pub xruns: AtomicU64,
    pub stream_errors: AtomicU64,
    /// Tracks that stopped early because their file could not be decoded.
    pub load_errors: AtomicU64,
    pub buffer_frames: AtomicU64,
    pub latency_us: AtomicU64,
    pub worst_mix_us: AtomicU64,
    pub finished: AtomicBool,
}

/// Tracks prepared for another position, waiting for the audio thread to take them.
#[derive(Default)]
struct Jump {
    tracks: Vec<Consumer<f32>>,
    frames: u64,
    finished: bool,
    pending: bool,
}

impl Jump {
    /// A later seek replaces one that was never taken.
    fn offer(&mut self, tracks: Vec<Consumer<f32>>, frames: u64, finished: bool) {
        *self = Self {
            tracks,
            frames,
            finished,
            pending: true,
        };
    }
}

/// Runs on the audio thread: never waits, allocates or frees. The replaced tracks stay in the
/// slot, so the control thread drops them on the next seek.
fn take_jump(slot: &Mutex<Jump>, tracks: &mut Vec<Consumer<f32>>, stats: &Stats) {
    let Ok(mut jump) = slot.try_lock() else {
        return;
    };
    if jump.pending {
        jump.pending = false;
        std::mem::swap(tracks, &mut jump.tracks);
        stats.frames.store(jump.frames, Relaxed);
        stats.finished.store(jump.finished, Relaxed);
    }
}

/// A folder of stems on the default output device. Dropping it stops playback.
pub struct Player {
    stream: cpal::Stream,
    paths: Vec<PathBuf>,
    buffer: BufferSize,
    gains: Arc<Vec<AtomicU32>>,
    outputs: Arc<Vec<AtomicUsize>>,
    jump: Arc<Mutex<Jump>>,
    playing: bool,
    pub stats: Arc<Stats>,
    pub names: Vec<String>,
    pub device_name: String,
    pub channels: usize,
    pub rate: u32,
    /// Length of the longest track.
    pub seconds: f64,
}

struct Output {
    stream: cpal::Stream,
    jump: Arc<Mutex<Jump>>,
    stats: Arc<Stats>,
    device_name: String,
    channels: usize,
    rate: u32,
    seconds: f64,
}

/// The WAV and FLAC files of a folder, in name order.
fn stems(dir: &Path) -> Result<Vec<PathBuf>> {
    let mut paths: Vec<PathBuf> = fs::read_dir(dir)?
        .map(|entry| Ok(entry?.path()))
        .collect::<Result<_>>()?;
    paths.retain(|p| {
        p.extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("wav") || e.eq_ignore_ascii_case("flac"))
    });
    paths.sort();
    Ok(paths)
}

/// A stereo pair starting at `output` must exist on the device.
fn pair_fits(output: usize, channels: usize) -> Result<()> {
    if output.checked_add(2).is_some_and(|end| end <= channels) {
        return Ok(());
    }
    Err(format!("output {output} needs more than the device's {channels} channels").into())
}

/// Opens every file at `from` seconds, fills one second of each and keeps decoding on a thread
/// that ends when the files are read or the returned tracks are dropped.
fn prepare(
    paths: &[PathBuf],
    rate: u32,
    from: f64,
    stats: &Arc<Stats>,
) -> Result<(Vec<Consumer<f32>>, f64)> {
    let mut loaders = Vec::new();
    let mut consumers = Vec::new();
    let mut seconds = 0.0f64;
    for path in paths {
        let mut source = Source::open(path, rate, from)?;
        seconds = seconds.max(source.seconds);
        let (mut producer, consumer) = rtrb::RingBuffer::new(rate as usize * 2); // One second.
        let open = source.fill(&mut producer)?;
        loaders.push(open.then_some((source, producer)));
        consumers.push(consumer);
    }

    let loader_stats = stats.clone();
    std::thread::spawn(move || {
        while loaders.iter().any(Option::is_some) {
            for slot in loaders.iter_mut() {
                if let Some((source, producer)) = slot {
                    let more = !producer.is_abandoned()
                        && source.fill(producer).unwrap_or_else(|error| {
                            eprintln!("decode: {error}");
                            loader_stats.load_errors.fetch_add(1, Relaxed);
                            false
                        });
                    if !more {
                        *slot = None;
                    }
                }
            }
            std::thread::sleep(Duration::from_millis(5));
        }
    });
    Ok((consumers, seconds))
}

/// Opens every file at `from` seconds and builds a stopped stream over them.
fn load(
    paths: &[PathBuf],
    buffer: BufferSize,
    from: f64,
    gains: &Arc<Vec<AtomicU32>>,
    outputs: &Arc<Vec<AtomicUsize>>,
) -> Result<Output> {
    let device = cpal::default_host()
        .default_output_device()
        .ok_or("no output device")?;
    let supported = device.default_output_config()?;
    let channels = usize::from(supported.channels());
    let rate = supported.sample_rate();

    let mut routes = Vec::new();
    for output in outputs.iter() {
        // The default device may have changed to one with fewer channels.
        if pair_fits(output.load(Relaxed), channels).is_err() {
            pair_fits(0, channels)?;
            output.store(0, Relaxed);
        }
        let output = output.load(Relaxed);
        routes.push(Route { gain: 0.0, output });
    }

    let stats = Arc::new(Stats::default());
    stats.frames.store((from * f64::from(rate)) as u64, Relaxed);
    let (consumers, seconds) = prepare(paths, rate, from, &stats)?;
    let jump = Arc::new(Mutex::new(Jump::default()));

    let config = StreamConfig {
        channels: supported.channels(),
        sample_rate: rate,
        buffer_size: buffer,
    };
    let (gains, outputs, shared) = (gains.clone(), outputs.clone(), stats.clone());
    let slot = jump.clone();
    let stream = match supported.sample_format() {
        SampleFormat::F32 => start::<f32>(
            &device,
            config,
            consumers,
            routes,
            (gains, outputs),
            slot,
            shared,
        )?,
        SampleFormat::I32 => start::<i32>(
            &device,
            config,
            consumers,
            routes,
            (gains, outputs),
            slot,
            shared,
        )?,
        SampleFormat::I16 => start::<i16>(
            &device,
            config,
            consumers,
            routes,
            (gains, outputs),
            slot,
            shared,
        )?,
        other => return Err(format!("unsupported device format {other:?}").into()),
    };
    Ok(Output {
        stream,
        jump,
        stats,
        device_name: device.description()?.name().to_string(),
        channels,
        rate,
        seconds,
    })
}

impl Player {
    /// Loads every WAV and FLAC file in `dir`. Call `play` to start.
    /// `named_routes` sends files whose name contains a text to another output pair.
    pub fn open(
        dir: &Path,
        gain: f32,
        buffer: Option<u32>,
        named_routes: &[(String, usize)],
    ) -> Result<Self> {
        let buffer = buffer.map_or(BufferSize::Default, BufferSize::Fixed);
        let paths = stems(dir)?;
        if paths.is_empty() {
            return Err("no WAV or FLAC files".into());
        }
        let names: Vec<String> = paths
            .iter()
            .map(|p| {
                p.file_stem()
                    .and_then(|s| s.to_str())
                    .unwrap_or_default()
                    .to_string()
            })
            .collect();
        let gains = Arc::new(
            names
                .iter()
                .map(|_| AtomicU32::new(gain.to_bits()))
                .collect::<Vec<_>>(),
        );
        let outputs = Arc::new(
            names
                .iter()
                .map(|name| {
                    let output = named_routes
                        .iter()
                        .find(|(part, _)| name.contains(part.as_str()))
                        .map_or(0, |(_, o)| *o);
                    AtomicUsize::new(output)
                })
                .collect::<Vec<_>>(),
        );
        let out = load(&paths, buffer, 0.0, &gains, &outputs)?;
        Ok(Self {
            stream: out.stream,
            jump: out.jump,
            paths,
            buffer,
            gains,
            outputs,
            playing: false,
            stats: out.stats,
            names,
            device_name: out.device_name,
            channels: out.channels,
            rate: out.rate,
            seconds: out.seconds,
        })
    }

    pub fn play(&mut self) -> Result<()> {
        if self.stats.finished.load(Relaxed) {
            self.seek(0.0)?;
        }
        self.stream.play()?;
        self.playing = true;
        Ok(())
    }

    pub fn pause(&mut self) -> Result<()> {
        self.stream.pause()?;
        self.playing = false;
        Ok(())
    }

    /// Moves to `seconds`, keeping gains, outputs and whether it was playing. The running
    /// stream takes the new position at its next block.
    // shortcut: reopens every file; seek the open decoders if a large folder makes it slow.
    pub fn seek(&mut self, seconds: f64) -> Result<()> {
        let from = if seconds.is_finite() {
            seconds.clamp(0.0, self.seconds)
        } else {
            0.0
        };
        // Nothing left to play: the next `play` starts over.
        let finished = from >= self.seconds && self.seconds > 0.0;
        // A failed stream cannot be reused: start again on the default device.
        if self.stats.stream_errors.load(Relaxed) > 0 {
            return self.reopen(from, finished);
        }
        let (tracks, _) = prepare(&self.paths, self.rate, from, &self.stats)?;
        let frames = (from * f64::from(self.rate)) as u64;
        self.jump
            .lock()
            .map_err(|e| e.to_string())?
            .offer(tracks, frames, finished);
        self.stats.finished.store(finished, Relaxed);
        Ok(())
    }

    fn reopen(&mut self, from: f64, finished: bool) -> Result<()> {
        let out = load(&self.paths, self.buffer, from, &self.gains, &self.outputs)?;
        out.stats.finished.store(finished, Relaxed);
        if self.playing {
            out.stream.play()?;
        }
        self.device_name = out.device_name;
        self.channels = out.channels;
        self.rate = out.rate;
        self.stream = out.stream;
        self.jump = out.jump;
        self.stats = out.stats;
        Ok(())
    }

    /// Seconds into the song.
    pub fn position(&self) -> f64 {
        // While paused, a seek has not reached the audio thread yet.
        let waiting = self
            .jump
            .lock()
            .ok()
            .filter(|j| j.pending)
            .map(|j| j.frames);
        let frames = waiting.unwrap_or_else(|| self.stats.frames.load(Relaxed));
        frames as f64 / f64::from(self.rate)
    }

    pub fn set_gain(&self, track: usize, gain: f32) {
        if let Some(slot) = self.gains.get(track) {
            slot.store(gain.clamp(0.0, 2.0).to_bits(), Relaxed);
        }
    }

    /// Sends a track to the stereo pair that begins at channel `output`.
    pub fn set_output(&self, track: usize, output: usize) -> Result<()> {
        pair_fits(output, self.channels)?;
        let slot = self.outputs.get(track).ok_or("no such track")?;
        slot.store(output, Relaxed);
        Ok(())
    }
}

fn start<T>(
    device: &Device,
    config: StreamConfig,
    mut tracks: Vec<rtrb::Consumer<f32>>,
    mut routes: Vec<Route>,
    // Gain and output pair of each track, as the controls set them.
    (gains, outputs): (Arc<Vec<AtomicU32>>, Arc<Vec<AtomicUsize>>),
    jump: Arc<Mutex<Jump>>,
    stats: Arc<Stats>,
) -> Result<cpal::Stream>
where
    T: SizedSample + FromSample<f32>,
{
    let channels = usize::from(config.channels);
    let errors = stats.clone();
    // Sized once so the audio thread never allocates for any realistic block.
    let mut scratch = vec![0.0f32; 1 << 17];
    let stream = device.build_output_stream(
        config,
        move |data: &mut [T], info: &cpal::OutputCallbackInfo| {
            let begun = Instant::now();
            take_jump(&jump, &mut tracks, &stats);
            for ((route, gain), output) in routes.iter_mut().zip(gains.iter()).zip(outputs.iter()) {
                route.gain = f32::from_bits(gain.load(Relaxed));
                // Never index past this stream's channels, whatever was asked for.
                route.output = output.load(Relaxed).min(channels.saturating_sub(2));
            }
            // A block larger than the scratch buffer is mixed in whole-frame pieces.
            let chunk = scratch.len() / channels * channels;
            let (mut mixed, mut starved, mut finished) = (0, false, false);
            for part in data.chunks_mut(chunk) {
                let (block, frames) =
                    mix(&mut tracks, &routes, &mut scratch[..part.len()], channels);
                for (out, sample) in part.iter_mut().zip(&scratch) {
                    *out = T::from_sample(*sample);
                }
                mixed += frames;
                starved |= block == Block::Starved;
                finished |= block == Block::Finished;
            }
            stats
                .worst_mix_us
                .fetch_max(begun.elapsed().as_micros() as u64, Relaxed);
            stats.frames.fetch_add(mixed as u64, Relaxed);
            if finished {
                stats.finished.store(true, Relaxed);
                return;
            }
            let stamp = info.timestamp();
            stats.latency_us.fetch_max(
                stamp.playback.duration_since(stamp.callback).as_micros() as u64,
                Relaxed,
            );
            stats
                .buffer_frames
                .store((data.len() / channels) as u64, Relaxed);
            stats.callbacks.fetch_add(1, Relaxed);
            if starved {
                stats.starved.fetch_add(1, Relaxed);
            }
        },
        move |error: cpal::Error| {
            if error.kind() == cpal::ErrorKind::Xrun {
                errors.xruns.fetch_add(1, Relaxed);
            } else {
                errors.stream_errors.fetch_add(1, Relaxed);
                eprintln!("stream: {error}");
            }
        },
        None,
    )?;
    Ok(stream)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ring(frames: &[f32]) -> (Producer<f32>, Consumer<f32>) {
        let (mut producer, consumer) = rtrb::RingBuffer::new(64);
        for value in frames {
            producer.push(*value).unwrap();
            producer.push(*value).unwrap();
        }
        (producer, consumer)
    }

    #[test]
    fn a_seek_replaces_the_tracks_at_the_next_block_and_keeps_only_the_latest() {
        let stats = Stats::default();
        stats.frames.store(999, Relaxed);
        stats.finished.store(true, Relaxed);
        let slot = Mutex::new(Jump::default());
        let (_old, old) = ring(&[0.1]);
        let mut tracks = vec![old];
        take_jump(&slot, &mut tracks, &stats);
        assert_eq!(stats.frames.load(Relaxed), 999);

        let (_first, first) = ring(&[0.2]);
        let (_second, second) = ring(&[0.3]);
        slot.lock().unwrap().offer(vec![first], 100, false);
        slot.lock().unwrap().offer(vec![second], 200, false);
        take_jump(&slot, &mut tracks, &stats);
        assert_eq!(stats.frames.load(Relaxed), 200);
        assert!(!stats.finished.load(Relaxed));

        let routes = [Route {
            gain: 1.0,
            output: 0,
        }];
        let mut out = [0.0; 2];
        mix(&mut tracks, &routes, &mut out, 2);
        assert_eq!(out, [0.3, 0.3]);
    }

    #[test]
    fn a_late_track_holds_the_others_back_and_routes_stay_separate() {
        let (_music, music) = ring(&[0.1, 0.2, 0.3]);
        let (mut click_in, click) = ring(&[0.5]);
        let mut tracks = [music, click];
        let routes = [
            Route {
                gain: 1.0,
                output: 0,
            },
            Route {
                gain: 0.5,
                output: 2,
            },
        ];
        let mut out = [9.0; 8];

        // Two frames of four channels asked, the click only has one.
        assert_eq!(mix(&mut tracks, &routes, &mut out, 4), (Block::Starved, 1));
        assert_eq!(out, [0.1, 0.1, 0.25, 0.25, 0.0, 0.0, 0.0, 0.0]);

        click_in.push(0.4).unwrap();
        click_in.push(0.4).unwrap();
        assert_eq!(
            mix(&mut tracks, &routes, &mut out[..4], 4),
            (Block::Full, 1)
        );
        assert_eq!(out[..4], [0.2, 0.2, 0.2, 0.2]);
    }

    #[test]
    fn a_finished_short_track_does_not_stall_playback() {
        let (short_in, short) = ring(&[0.1]);
        let (long_in, long) = ring(&[0.1, 0.1]);
        drop(short_in);
        let mut tracks = [short, long];
        let routes = [Route {
            gain: 1.0,
            output: 0,
        }; 2];
        let mut out = [0.0; 4];

        assert_eq!(mix(&mut tracks, &routes, &mut out, 2), (Block::Full, 2));
        assert_eq!(out, [0.2, 0.2, 0.1, 0.1]);
        drop(long_in);
        assert_eq!(mix(&mut tracks, &routes, &mut out, 2), (Block::Finished, 0));
    }

    #[test]
    fn the_clock_counts_only_the_song_frames_mixed() {
        let (mut input, track) = ring(&[0.1]);
        let mut tracks = [track];
        let routes = [Route {
            gain: 1.0,
            output: 0,
        }];
        let mut out = [0.0; 8];

        // Four frames asked while the reader is behind: one is played, so the clock moves one.
        assert_eq!(mix(&mut tracks, &routes, &mut out, 2), (Block::Starved, 1));
        input.push(0.2).unwrap();
        input.push(0.2).unwrap();
        drop(input);
        // The tail of the song is one frame long, the rest of the block is silence.
        assert_eq!(mix(&mut tracks, &routes, &mut out, 2), (Block::Full, 1));
    }

    #[test]
    fn downsampling_does_not_depend_on_how_the_input_is_split() {
        let resample = |packet: usize| {
            let mut resampler = Resampler::new(192_000, 44_100);
            let mut out = Vec::new();
            for (index, value) in (0..4000).enumerate() {
                resampler.push([value as f32; 2]);
                if (index + 1) % packet == 0 {
                    resampler.pull(&mut out);
                }
            }
            resampler.flush();
            resampler.pull(&mut out);
            out
        };
        assert_eq!(resample(4000), resample(3));
    }

    #[test]
    fn stems_are_found_whatever_the_case_of_their_extension() {
        let dir = std::env::temp_dir().join(format!("sonivo-{}-stems", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        for name in ["b.FLAC", "a.WAV", "notes.txt"] {
            fs::write(dir.join(name), []).unwrap();
        }
        let found = stems(&dir).unwrap();
        assert_eq!(found, [dir.join("a.WAV"), dir.join("b.FLAC")]);
        fs::remove_dir_all(dir).unwrap();
    }
}

#[cfg(test)]
mod playback_tests {
    use super::*;

    /// 16-bit stereo WAV at 8 kHz whose sample value is the frame index.
    fn ramp(name: &str, frames: u32) -> PathBuf {
        let mut bytes = b"RIFF".to_vec();
        bytes.extend((36 + frames * 4).to_le_bytes());
        bytes.extend(b"WAVEfmt ");
        bytes.extend(16u32.to_le_bytes());
        bytes.extend([1, 0, 2, 0]);
        bytes.extend(8000u32.to_le_bytes());
        bytes.extend(32000u32.to_le_bytes());
        bytes.extend([4, 0, 16, 0]);
        bytes.extend(b"data");
        bytes.extend((frames * 4).to_le_bytes());
        for frame in 0..frames {
            bytes.extend((frame as i16).to_le_bytes());
            bytes.extend((frame as i16).to_le_bytes());
        }
        let path = std::env::temp_dir().join(format!("sonivo-{}-{name}.wav", std::process::id()));
        fs::write(&path, bytes).unwrap();
        path
    }

    /// Everything the source produces, as left-channel frame indexes.
    fn drain(path: &Path, rate: u32, start: f64) -> Vec<f32> {
        let mut source = Source::open(path, rate, start).unwrap();
        let (mut producer, mut consumer) = rtrb::RingBuffer::new(1 << 16);
        while source.fill(&mut producer).unwrap() {}
        let mut out = Vec::new();
        while let Ok(left) = consumer.pop() {
            consumer.pop().unwrap();
            out.push(left * 32768.0);
        }
        out
    }

    #[test]
    fn a_file_at_another_rate_is_resampled_to_the_device_rate() {
        let path = ramp("rate", 4000);
        assert_eq!(drain(&path, 8000, 0.0).len(), 4000);
        let doubled = drain(&path, 16000, 0.0);
        assert_eq!(doubled.len(), 8000);
        for (index, value) in doubled.iter().enumerate().take(7000).skip(10) {
            assert!(
                (value - index as f32 / 2.0).abs() < 0.01,
                "{index}: {value}"
            );
        }
        fs::remove_file(path).unwrap();
    }

    #[test]
    fn a_source_starts_at_the_requested_second() {
        let path = ramp("seek", 8000);
        let half = drain(&path, 8000, 0.5);
        assert_eq!((half.len(), half[0]), (4000, 4000.0));
        // A short stem that already ended is silent, not an error.
        assert!(drain(&path, 8000, 3.0).is_empty());
        fs::remove_file(path).unwrap();
    }
}
