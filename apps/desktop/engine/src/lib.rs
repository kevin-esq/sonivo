//! Playback core: streams audio files from disk and mixes them on one clock (ADR-0121).

use std::fs::{self, File};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicU64, Ordering::Relaxed};
use std::sync::Arc;
use std::time::{Duration, Instant};

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{BufferSize, Device, FromSample, SampleFormat, SizedSample, StreamConfig};
use rtrb::{Consumer, Producer};
use symphonia::core::codecs::audio::{AudioDecoder, AudioDecoderOptions};
use symphonia::core::formats::probe::Hint;
use symphonia::core::formats::{FormatReader, TrackType};
use symphonia::core::io::MediaSourceStream;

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
pub fn mix(
    tracks: &mut [Consumer<f32>],
    routes: &[Route],
    out: &mut [f32],
    channels: usize,
) -> Block {
    out.fill(0.0);
    let frames = out.len() / channels;

    let mut ready = frames;
    let mut live = false;
    for track in tracks.iter() {
        // Read the flag before the count: data pushed before the drop is then visible.
        let done = track.is_abandoned();
        let available = track.slots() / 2;
        if !done {
            ready = ready.min(available);
        }
        live |= !done || available > 0;
    }
    if !live {
        return Block::Finished;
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
    if ready < frames {
        Block::Starved
    } else {
        Block::Full
    }
}

/// One file being decoded into its ring buffer.
pub struct Source {
    format: Box<dyn FormatReader>,
    decoder: Box<dyn AudioDecoder>,
    track_id: u32,
    pub sample_rate: u32,
    channels: usize,
    decoded: Vec<f32>,
    stereo: Vec<f32>,
    sent: usize,
}

impl Source {
    pub fn open(path: &Path) -> Result<Self> {
        let stream = MediaSourceStream::new(Box::new(File::open(path)?), Default::default());
        let mut hint = Hint::new();
        if let Some(extension) = path.extension().and_then(|e| e.to_str()) {
            hint.with_extension(extension);
        }
        let format = symphonia::default::get_probe().probe(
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
        Ok(Self {
            format,
            decoder,
            track_id,
            sample_rate,
            channels,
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
            let Some(packet) = self.format.next_packet()? else {
                return Ok(false);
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
                self.stereo.extend_from_slice(&[frame[0], frame[right]]);
            }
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

/// A folder of stems playing on the default output device. Dropping it stops playback.
pub struct Player {
    stream: cpal::Stream,
    gains: Arc<Vec<AtomicU32>>,
    pub stats: Arc<Stats>,
    pub names: Vec<String>,
    pub device_name: String,
    pub channels: usize,
    pub rate: u32,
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
        let device = cpal::default_host()
            .default_output_device()
            .ok_or("no output device")?;
        let supported = device.default_output_config()?;
        let channels = usize::from(supported.channels());
        let rate = supported.sample_rate();

        let mut paths: Vec<PathBuf> = fs::read_dir(dir)?
            .map(|entry| Ok(entry?.path()))
            .collect::<Result<_>>()?;
        paths.retain(|p| matches!(p.extension().and_then(|e| e.to_str()), Some("wav" | "flac")));
        paths.sort();
        if paths.is_empty() {
            return Err("no WAV or FLAC files".into());
        }

        let mut loaders = Vec::new();
        let mut consumers = Vec::new();
        let mut routes = Vec::new();
        let mut names = Vec::new();
        for path in &paths {
            let mut source = Source::open(path)?;
            // shortcut: no resampler yet; add one when imports can differ from the device rate.
            if source.sample_rate != rate {
                return Err(format!(
                    "{}: {} Hz, the device runs at {rate} Hz",
                    path.display(),
                    source.sample_rate
                )
                .into());
            }
            let name = path
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or_default();
            let output = named_routes
                .iter()
                .find(|(part, _)| name.contains(part.as_str()))
                .map_or(0, |(_, o)| *o);
            if output + 2 > channels {
                return Err(format!(
                    "{name}: output {output} needs more than the device's {channels} channels"
                )
                .into());
            }
            let (mut producer, consumer) = rtrb::RingBuffer::new(rate as usize * 2); // One second.
            let open = source.fill(&mut producer)?;
            loaders.push(open.then_some((source, producer)));
            consumers.push(consumer);
            routes.push(Route { gain, output });
            names.push(name.to_string());
        }

        let stats = Arc::new(Stats::default());
        let loader_stats = stats.clone();
        // Ends on its own when the files are read or the stream drops its consumers.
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

        let gains = Arc::new(
            routes
                .iter()
                .map(|r| AtomicU32::new(r.gain.to_bits()))
                .collect::<Vec<_>>(),
        );
        let config = StreamConfig {
            channels: supported.channels(),
            sample_rate: rate,
            buffer_size: buffer,
        };
        let stream = match supported.sample_format() {
            SampleFormat::F32 => start::<f32>(
                &device,
                config,
                consumers,
                routes,
                gains.clone(),
                stats.clone(),
            )?,
            SampleFormat::I32 => start::<i32>(
                &device,
                config,
                consumers,
                routes,
                gains.clone(),
                stats.clone(),
            )?,
            SampleFormat::I16 => start::<i16>(
                &device,
                config,
                consumers,
                routes,
                gains.clone(),
                stats.clone(),
            )?,
            other => return Err(format!("unsupported device format {other:?}").into()),
        };
        let device_name = device.description()?.name().to_string();
        Ok(Self {
            stream,
            gains,
            stats,
            names,
            device_name,
            channels,
            rate,
        })
    }

    pub fn play(&self) -> Result<()> {
        Ok(self.stream.play()?)
    }

    pub fn pause(&self) -> Result<()> {
        Ok(self.stream.pause()?)
    }

    pub fn set_gain(&self, track: usize, gain: f32) {
        if let Some(slot) = self.gains.get(track) {
            slot.store(gain.clamp(0.0, 2.0).to_bits(), Relaxed);
        }
    }
}

fn start<T>(
    device: &Device,
    config: StreamConfig,
    mut tracks: Vec<rtrb::Consumer<f32>>,
    mut routes: Vec<Route>,
    gains: Arc<Vec<AtomicU32>>,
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
            let len = data.len().min(scratch.len());
            for (route, gain) in routes.iter_mut().zip(gains.iter()) {
                route.gain = f32::from_bits(gain.load(Relaxed));
            }
            let block = mix(&mut tracks, &routes, &mut scratch[..len], channels);
            for (out, sample) in data.iter_mut().zip(&scratch[..len]) {
                *out = T::from_sample(*sample);
            }
            stats
                .worst_mix_us
                .fetch_max(begun.elapsed().as_micros() as u64, Relaxed);
            if block == Block::Finished {
                stats.finished.store(true, Relaxed);
                return;
            }
            let stamp = info.timestamp();
            stats.latency_us.fetch_max(
                stamp.playback.duration_since(stamp.callback).as_micros() as u64,
                Relaxed,
            );
            stats.buffer_frames.store((len / channels) as u64, Relaxed);
            stats.callbacks.fetch_add(1, Relaxed);
            if block == Block::Starved {
                stats.starved.fetch_add(1, Relaxed);
            } else {
                stats.frames.fetch_add((len / channels) as u64, Relaxed);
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
        assert_eq!(mix(&mut tracks, &routes, &mut out, 4), Block::Starved);
        assert_eq!(out, [0.1, 0.1, 0.25, 0.25, 0.0, 0.0, 0.0, 0.0]);

        click_in.push(0.4).unwrap();
        click_in.push(0.4).unwrap();
        assert_eq!(mix(&mut tracks, &routes, &mut out[..4], 4), Block::Full);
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

        assert_eq!(mix(&mut tracks, &routes, &mut out, 2), Block::Full);
        assert_eq!(out, [0.2, 0.2, 0.1, 0.1]);
        drop(long_in);
        assert_eq!(mix(&mut tracks, &routes, &mut out, 2), Block::Finished);
    }
}
