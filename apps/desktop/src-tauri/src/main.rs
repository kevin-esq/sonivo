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
        action: impl FnOnce(&Player) -> sonivo_engine::Result<T>,
    ) -> Result<T, String> {
        let guard = self.0.lock().map_err(|e| e.to_string())?;
        let player = guard.as_ref().ok_or("no folder is open")?;
        action(player).map_err(|e| e.to_string())
    }
}

#[derive(Clone, serde::Serialize)]
struct Status {
    seconds: f64,
    starved: u64,
    xruns: u64,
    broken: u64,
    finished: bool,
}

// Async so that decoding the first second of every file does not freeze the window.
#[tauri::command]
async fn open_folder(path: String, current: State<'_, Current>) -> Result<Vec<String>, String> {
    let player = Player::open(&PathBuf::from(path), 0.5, None, &[]).map_err(|e| e.to_string())?;
    let names = player.names.clone();
    *current.0.lock().map_err(|e| e.to_string())? = Some(player);
    Ok(names)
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
            seconds: stats.frames.load(Relaxed) as f64 / f64::from(player.rate),
            starved: stats.starved.load(Relaxed),
            xruns: stats.xruns.load(Relaxed),
            broken: stats.load_errors.load(Relaxed),
            finished: stats.finished.load(Relaxed),
        })
    })
}

fn main() {
    tauri::Builder::default()
        .manage(Current::default())
        .invoke_handler(tauri::generate_handler![
            open_folder,
            play,
            pause,
            set_gain,
            status
        ])
        .run(tauri::generate_context!())
        .expect("failed to start Sonivo Desktop");
}
