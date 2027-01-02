# Performance and native-feel review (2027-01-02)

Code-based review of `apps/desktop` and `apps/web`, done in two rounds between Claude and Codex, each checking the other's findings. ADR-0121 still applies.

## Decision for the owner: keep Tauri 2

**Recommendation: keep Tauri 2.** Status: ACCEPTED by the owner on 2027-01-02.

The slow or fragile paths found are in the audio engine and in how commands use it. Another shell would keep them.

| Option | Gain | Cost |
|---|---|---|
| Tauri 2 (current) | Small binary, system webview, Rust engine unchanged | Three different webviews to test |
| Electron | Same renderer everywhere | Much larger download and memory; Rust engine needs a bridge |
| Qt Widgets | Closest to desktop widget conventions | UI rewrite, Rust bindings, licence terms to check |
| Slint | No webview, Rust first | UI rewrite; native look varies by platform |
| Flutter | One rendering engine | UI rewrite, Rust bridge, draws its own widgets |

Reconsider only if webview differences keep blocking releases. Electron, Qt, Slint and Flutter were compared from their documented characteristics, not prototyped.

## Measured on Windows, release build

| | Before | After |
|---|---|---|
| Executable | 9.8 MiB | 8.85 MiB (LTO, strip) |
| Window handle after launch | 91–339 ms | 93–410 ms (no measurable change) |
| Private memory, 7 processes | about 160 MB | not measured again |

Time to first paint and to first audio were not measured. macOS and Linux were not run by hand.

## Done

- Commands that take the player lock are async, so a seek no longer blocks the window.
- Space plays and pauses.
- The window no longer behaves like a web page: labels cannot be selected and the webview menu is gone.
- A volume fader sends only its own track; status requests no longer pile up.
- CI builds and tests the desktop app on Windows, macOS and Linux.
- Web: the ChordPro source editor (CodeMirror) loads only in chord mode.

## Next, in order

1. ~~Seek inside the running stream, keeping only the latest target.~~ Done. A seek still reopens the files, and it no longer switches to a new default device unless the stream has failed.
2. Choose the output device and resume after it is unplugged. Today the app uses the system default, and moves to a new one only after the stream fails.
3. Measure slow storage with many tracks before changing how tracks are refilled: one late track silences the whole mix.
4. Lyric highlighting follows a 100 ms poll; interpolate if the steps are visible.
5. Web: load Group Home cards independently instead of waiting for all requests; load only the chosen language; stop the workspace re-rendering on every playback tick; reduce layout work in stage autoscroll; self-host the default font. None of these has a measured baseline yet.
6. Installers and signing (bundling is disabled); signing certificates cost money and need the owner's approval.
