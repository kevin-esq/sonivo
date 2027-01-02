// App commands are declared so that each window is granted only the ones it uses.
fn main() {
    let commands = &[
        "open_folder",
        "play",
        "pause",
        "set_gain",
        "set_output",
        "seek",
        "show_lyrics",
        "status",
    ];
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(commands)),
    )
    .expect("failed to run the Tauri build script");
}
