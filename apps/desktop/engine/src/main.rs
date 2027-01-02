//! Phase 1 spike: play many stereo files on one clock and report dropouts and latency.
//!
//!   sonivo-engine devices
//!   sonivo-engine gen <dir> <tracks> <seconds> <rate>
//!   sonivo-engine play <dir> [--gain G] [--buffer FRAMES] [--route NAME=FIRST_OUTPUT]...

use std::fs;
use std::io::{BufWriter, Write};
use std::path::Path;
use std::sync::atomic::Ordering::Relaxed;
use std::time::{Duration, Instant};

use cpal::traits::{DeviceTrait, HostTrait};
use sonivo_engine::{Player, Result};

fn main() -> Result<()> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match args.first().map(String::as_str) {
        Some("devices") => devices(),
        Some("gen") if args.len() == 5 => generate(
            Path::new(&args[1]),
            args[2].parse()?,
            args[3].parse()?,
            args[4].parse()?,
        ),
        Some("play") if args.len() >= 2 => play(Path::new(&args[1]), &args[2..]),
        _ => Err(
            "usage: devices | gen <dir> <tracks> <seconds> <rate> | play <dir> [options]".into(),
        ),
    }
}

fn devices() -> Result<()> {
    for host_id in cpal::available_hosts() {
        let host = cpal::host_from_id(host_id)?;
        for device in host.output_devices()? {
            let config = device.default_output_config()?;
            println!(
                "{host_id:?} | {} | {} ch | {} Hz | {:?}",
                device.description()?.name(),
                config.channels(),
                config.sample_rate(),
                config.sample_format()
            );
        }
    }
    Ok(())
}

/// 24-bit stereo WAV sine waves, one pitch per track.
fn generate(dir: &Path, tracks: u32, seconds: u32, rate: u32) -> Result<()> {
    fs::create_dir_all(dir)?;
    for track in 0..tracks {
        let data_len = rate * seconds * 6;
        let mut file = BufWriter::new(fs::File::create(
            dir.join(format!("track{:02}.wav", track + 1)),
        )?);
        file.write_all(b"RIFF")?;
        file.write_all(&(36 + data_len).to_le_bytes())?;
        file.write_all(b"WAVEfmt ")?;
        file.write_all(&16u32.to_le_bytes())?;
        file.write_all(&1u16.to_le_bytes())?;
        file.write_all(&2u16.to_le_bytes())?;
        file.write_all(&rate.to_le_bytes())?;
        file.write_all(&(rate * 6).to_le_bytes())?;
        file.write_all(&6u16.to_le_bytes())?;
        file.write_all(&24u16.to_le_bytes())?;
        file.write_all(b"data")?;
        file.write_all(&data_len.to_le_bytes())?;
        let pitch = 110.0 + f64::from(track) * 20.0;
        for frame in 0..rate * seconds {
            let phase = f64::from(frame) * pitch / f64::from(rate);
            let sample = ((phase * std::f64::consts::TAU).sin() * 100_000.0) as i32;
            let bytes = sample.to_le_bytes();
            file.write_all(&bytes[..3])?;
            file.write_all(&bytes[..3])?;
        }
        file.flush()?;
    }
    println!(
        "{tracks} tracks of {seconds} s at {rate} Hz in {}",
        dir.display()
    );
    Ok(())
}

fn play(dir: &Path, options: &[String]) -> Result<()> {
    let mut gain = 0.0f32; // Silent by default: the spike measures the engine, not the speakers.
    let mut buffer = None;
    let mut routes: Vec<(String, usize)> = Vec::new();
    for pair in options.chunks(2) {
        let [flag, value] = pair else {
            return Err("every option needs a value".into());
        };
        match flag.as_str() {
            "--gain" => gain = value.parse()?,
            "--buffer" => buffer = Some(value.parse()?),
            "--route" => {
                let (name, output) = value.split_once('=').ok_or("--route NAME=FIRST_OUTPUT")?;
                routes.push((name.to_string(), output.parse()?));
            }
            other => return Err(format!("unknown option {other}").into()),
        }
    }

    let mut player = Player::open(dir, gain, buffer, &routes)?;
    let started = Instant::now();
    player.play()?;
    let stats = &player.stats;
    while !stats.finished.load(Relaxed) && stats.stream_errors.load(Relaxed) == 0 {
        std::thread::sleep(Duration::from_millis(50));
    }
    let wall = started.elapsed().as_secs_f64();
    let rate = player.rate;

    println!(
        "device: {} | {} ch | {rate} Hz",
        player.device_name, player.channels
    );
    println!("tracks: {}", player.names.len());
    println!(
        "played: {:.2} s in {wall:.2} s",
        stats.frames.load(Relaxed) as f64 / f64::from(rate)
    );
    println!(
        "buffer: {} frames | output latency: {:.1} ms",
        stats.buffer_frames.load(Relaxed),
        stats.latency_us.load(Relaxed) as f64 / 1000.0
    );
    println!(
        "callbacks: {} | worst mix: {} us",
        stats.callbacks.load(Relaxed),
        stats.worst_mix_us.load(Relaxed)
    );
    println!("broken tracks: {}", stats.load_errors.load(Relaxed));
    println!(
        "starved blocks: {} | device xruns: {} | other errors: {}",
        stats.starved.load(Relaxed),
        stats.xruns.load(Relaxed),
        stats.stream_errors.load(Relaxed)
    );
    Ok(())
}
