// Hides the console window in release builds on Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use std::sync::atomic::Ordering::Relaxed;
use std::sync::Mutex;

use sonivo_engine::Player;
use tauri::State;

#[derive(Default)]
struct Current(Mutex<Option<Player>>);

impl Current {
    fn with<T>(
        &self,
        action: impl FnOnce(&mut Player) -> sonivo_engine::Result<T>,
    ) -> Result<T, String> {
        let mut guard = self.0.lock().map_err(|e| e.to_string())?;
        let player = guard.as_mut().ok_or("no folder is open")?;
        action(player).map_err(|e| e.to_string())
    }
}

#[derive(Clone, serde::Serialize)]
struct Status {
    position: f64,
    starved: u64,
    xruns: u64,
    broken: u64,
    finished: bool,
}

#[derive(serde::Serialize)]
struct Folder {
    names: Vec<String>,
    channels: usize,
    seconds: f64,
}

/// Engine failures the window has its own text for; the rest travel as English detail.
fn code(error: impl std::fmt::Display) -> String {
    match error.to_string().as_str() {
        "no WAV or FLAC files" => "noFiles".into(),
        "no output device" => "noDevice".into(),
        other => other.into(),
    }
}

// Async so that decoding the first second of every file does not freeze the window.
#[tauri::command]
async fn open_folder(path: String, current: State<'_, Current>) -> Result<Folder, String> {
    let player = Player::open(&PathBuf::from(path), 0.5, None, &[]).map_err(code)?;
    let folder = Folder {
        names: player.names.clone(),
        channels: player.channels,
        seconds: player.seconds,
    };
    *current.0.lock().map_err(|e| e.to_string())? = Some(player);
    Ok(folder)
}

// Async for the same reason: seeking reopens every file.
#[tauri::command]
async fn seek(seconds: f64, current: State<'_, Current>) -> Result<(), String> {
    current.with(|player| player.seek(seconds))
}

#[tauri::command]
fn set_output(track: usize, output: usize, current: State<Current>) -> Result<(), String> {
    current.with(|player| player.set_output(track, output))
}

#[tauri::command]
fn play(current: State<Current>) -> Result<(), String> {
    current.with(Player::play)
}

#[tauri::command]
fn pause(current: State<Current>) -> Result<(), String> {
    current.with(Player::pause)
}

#[tauri::command]
fn set_gain(track: usize, gain: f32, current: State<Current>) -> Result<(), String> {
    current.with(|player| {
        player.set_gain(track, gain);
        Ok(())
    })
}

#[tauri::command]
fn status(current: State<Current>) -> Result<Status, String> {
    current.with(|player| {
        let stats = &player.stats;
        Ok(Status {
            position: player.position(),
            starved: stats.starved.load(Relaxed),
            xruns: stats.xruns.load(Relaxed),
            broken: stats.load_errors.load(Relaxed),
            finished: stats.finished.load(Relaxed),
        })
    })
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(Current::default())
        .invoke_handler(tauri::generate_handler![
            open_folder,
            play,
            pause,
            set_gain,
            set_output,
            seek,
            status
        ])
        .run(tauri::generate_context!())
        .expect("failed to start Sonivo Desktop");
}
