// Hides the console window in release builds on Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::Ordering::Relaxed;
use std::sync::Mutex;

use sonivo_engine::Player;
use tauri::{AppHandle, Manager, State, WebviewUrl, WebviewWindowBuilder, WindowEvent};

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
#[serde(rename_all = "camelCase")]
struct Status {
    position: f64,
    starved: u64,
    xruns: u64,
    broken: u64,
    finished: bool,
    channels: usize,
    device_error: bool,
}

#[derive(serde::Serialize)]
struct Folder {
    names: Vec<String>,
    channels: usize,
    seconds: f64,
    /// Contents of the first `.lrc` file in the folder.
    lyrics: Option<String>,
}

/// Larger files are not lyrics.
const LYRICS_LIMIT: u64 = 1 << 20;

fn lyrics_in(dir: &Path) -> Option<String> {
    let mut paths: Vec<PathBuf> = fs::read_dir(dir)
        .ok()?
        .filter_map(|entry| Some(entry.ok()?.path()))
        .filter(|p| p.extension().is_some_and(|e| e.eq_ignore_ascii_case("lrc")))
        .collect();
    paths.sort();
    let path = paths.into_iter().next()?;
    if fs::metadata(&path).ok()?.len() > LYRICS_LIMIT {
        return None;
    }
    Some(String::from_utf8_lossy(&fs::read(path).ok()?).into_owned())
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
    let path = PathBuf::from(path);
    let player = Player::open(&path, 0.5, None, &[]).map_err(code)?;
    let folder = Folder {
        names: player.names.clone(),
        channels: player.channels,
        seconds: player.seconds,
        lyrics: lyrics_in(&path),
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
async fn set_output(
    track: usize,
    output: usize,
    current: State<'_, Current>,
) -> Result<(), String> {
    current.with(|player| player.set_output(track, output))
}

// Async: creating a window from a synchronous command deadlocks on Windows.
#[tauri::command]
async fn show_lyrics(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("lyrics") {
        return window.set_focus().map_err(|e| e.to_string());
    }
    WebviewWindowBuilder::new(&app, "lyrics", WebviewUrl::App("lyrics.html".into()))
        .title("Sonivo")
        .inner_size(900.0, 500.0)
        .build()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

// Async: replaying a finished song reopens every file.
#[tauri::command]
async fn play(current: State<'_, Current>) -> Result<(), String> {
    current.with(Player::play)
}

// Async, like every command that takes the player lock: a seek must not freeze the window.
#[tauri::command]
async fn pause(current: State<'_, Current>) -> Result<(), String> {
    current.with(Player::pause)
}

#[tauri::command]
async fn set_gain(track: usize, gain: f32, current: State<'_, Current>) -> Result<(), String> {
    current.with(|player| {
        player.set_gain(track, gain);
        Ok(())
    })
}

// Async: waiting for a seek to release the player must not freeze the window.
#[tauri::command]
async fn status(current: State<'_, Current>) -> Result<Status, String> {
    current.with(|player| {
        let stats = &player.stats;
        Ok(Status {
            position: player.position(),
            starved: stats.starved.load(Relaxed),
            xruns: stats.xruns.load(Relaxed),
            broken: stats.load_errors.load(Relaxed),
            finished: stats.finished.load(Relaxed),
            channels: player.channels,
            device_error: stats.stream_errors.load(Relaxed) > 0,
        })
    })
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(Current::default())
        .on_window_event(|window, event| {
            // The lyrics screen must not outlive the controls.
            if window.label() == "main" && matches!(event, WindowEvent::Destroyed) {
                window.app_handle().exit(0);
            }
        })
        .invoke_handler(tauri::generate_handler![
            open_folder,
            play,
            pause,
            set_gain,
            set_output,
            seek,
            show_lyrics,
            status
        ])
        .run(tauri::generate_context!())
        .expect("failed to start Sonivo Desktop");
}
