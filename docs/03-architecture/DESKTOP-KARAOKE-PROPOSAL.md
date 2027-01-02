# Karaoke focus and desktop app: proposal

**Status:** Accepted with the corrections below through ADR-0121 (2027-01-01). The owner chose Windows and
macOS with Tauri.

## Request

The owner wants Sonivo to lean towards karaoke, and a professional desktop app on their own computer to
run karaoke and singing groups, manage audio and handle more tracks ("36 instead of 32, or so").

**FACT:** Sonivo has no 32-track limit today. The web player plays one audio file at a time through one
HTML media element. The "32" comes from somewhere else, possibly a mixing desk; this needs confirmation.

## What professional products do

- KaraFun Pro: singer queue with guests joining from their phones, singer rotation, key and tempo change,
  second screen, offline library, and a commercial licence in the business tier
  ([KaraFun Pro](https://www.karafun.com/pro/), [features](https://www.karafun.com/features/)).
- MultiTracks Playback: multitrack backing with click and guide, song section rearranging, MIDI and
  timecode control ([App Store](https://apps.apple.com/us/app/playback/id751755884)).

These are vendor pages read through search summaries; exact behaviour was not tested.

## Gap and order of work

| Capability | Sonivo today | Proposal |
| --- | --- | --- |
| Large synced lyrics, word timing, second screen | Yes (stage mode) | Keep polishing |
| Tempo change | Playback rate exists in the player | Expose it in stage mode |
| Key change of the audio | Chords only | Needs a pitch-shift library |
| Singer queue and rotation | No | New domain concept; web and desktop |
| Several tracks at once (guide voice, backing, click) | No | Desktop engine |
| Separate outputs for click and guide | No | Desktop engine |
| Offline use | No | Desktop app |
| Song catalogue | Group uploads only | Do not ship a catalogue: recordings need licences |

Scoring stays out (ADR-0037).

## Track count

**ASSUMPTION:** 48 kHz stereo, 4-minute songs.

- Decoded 32-bit float audio is about 92 MB per stereo track. 36 tracks held in memory is about 3.3 GB.
- Read from disk instead, 36 tracks of 24-bit WAV is about 10 MB/s, which an SSD handles easily.

So the engine must stream from disk, and the track count is then a product limit rather than a technical
one. Recommendation: set no hard limit, test and advertise 48 stereo tracks. The limit that matters in
practice is the number of physical outputs: sending click and guide apart from the music needs an audio
interface with at least 4 outputs.

Formats: WAV and FLAC for stems; MP3 and AAC accepted on import.

## Technology

| Option | For | Against |
| --- | --- | --- |
| **Tauri 2 with a Rust engine (chosen)** | Windows and macOS; reuses the React UI; audio runs outside the webview | Adds Rust to the project |
| .NET shell with WebView2 and NAudio | Same language as the back end | Windows only, so it fails the macOS requirement |
| Electron with Web Audio | One language for UI and engine | Weak control of output devices for a multi-output mixer |
| Native C++ (JUCE) | Best audio control | Does not reuse the UI; separate licence terms |

## Self-critique

What did not hold in the first version, and what remains unproven.

1. **Separate outputs on Windows are not solved by `cpal` alone.** `cpal` 0.18 opens WASAPI in shared mode
   only; exclusive mode is announced for a later release
   ([releases](https://github.com/rustaudio/cpal/releases)). In shared mode the app gets the channel layout
   Windows exposes, and many interfaces show their output pairs as separate devices. Using two devices
   means two clocks and drift. For click and guide on their own outputs, Windows needs ASIO unless the
   interface exposes a single multichannel device.
2. **ASIO has a licence decision.** The SDK is offered under GPLv3 or Steinberg's proprietary agreement
   ([open-source terms](https://www.steinberg.net/developers/asiosdk-open/)). GPLv3 would force the app's
   source to be published under it. The proprietary agreement has to be signed by the owner. The ASIO name
   and logo are trademarks and are not covered by the GPL. The SDK has not been downloaded.
3. **macOS is untested.** CoreAudio handles multichannel devices, but nothing was built or run on a Mac.
   Distribution outside your own machine also needs a paid Apple developer account for notarization, and
   Windows code signing is paid as well. Nothing was bought.
4. **Key change:** Signalsmith Stretch is MIT ([crate](https://docs.rs/signalsmith-stretch)); Rubber Band
   is GPL or commercial and is avoided. CPU cost with many tracks is not measured; shifting a few buses
   instead of each track is the likely design.
5. **Formats:** phase 1 reads WAV and FLAC. MP3 and AAC need extra decoder features and a patent check
   before distribution.
6. **Resampling** is cubic interpolation without a low-pass filter. A windowed-sinc resampler would be a
   new dependency.

## Phase 1 result

Engine spike on Windows 11, WASAPI shared mode, Realtek headphones (2 channels, 48 kHz), 24-bit stereo WAV
of 60 s, output silenced:

| Tracks | Buffer | Output latency | Worst mix time | Starved blocks | Device xruns |
| --- | --- | --- | --- | --- | --- |
| 48 | 512 frames | 35.0 ms | 3.1 ms of 10.7 ms | 0 | 0 |
| 36 | 512 frames | 35.5 ms | 1.9 ms of 10.7 ms | 0 | 0 |

A browser test suite was running on the machine at the same time. Limits of this measurement: the files had
just been written, so the system cache probably served them; nothing was listened to; only stereo output
was available; 35 ms is fine for playback but too slow for monitoring a live voice.

Run it with:

```powershell
cargo run --release --manifest-path apps/desktop/engine/Cargo.toml -- gen stems 36 60 48000
```

```powershell
cargo run --release --manifest-path apps/desktop/engine/Cargo.toml -- play stems --gain 0.02
```

Open the window:

```powershell
cargo run --release --manifest-path apps/desktop/src-tauri/Cargo.toml
```

## Phases

1. Engine spike: synchronous playback and measurements. **Done** for stereo on Windows.
2. Local player. **Mostly done:** the Tauri window is localized (es, en, pt), opens a folder by picker, path
   or drag and drop, plays, pauses, restarts and seeks, sets volume, mute, solo and output pair per track, and
   resamples to the device rate. Checked on Windows with 12 tracks at 44.1 kHz on a stereo device.
   Pending: a check of drag and drop
   by hand and the move to the shared React UI.
3. Karaoke: **started.** An `.lrc` file in the track folder shows the current and next line, also in a second
   window that can fill another monitor. Word stamps (enhanced LRC) highlight the sung part.
   Pending: lyrics from the account, singer queue.
4. Sync with the Sonivo account and offline use. Needs token-based sign-in for native clients (see the
   native client contract in [`API.md`](./API.md)).

## Open owner decisions

Both are still open.

1. **Audio interface.** Recommendation: 4 line outputs or more (2 for the room, 2 for click and guide), its
   own ASIO driver on Windows and macOS support. Nothing is needed to keep developing: phase 1 runs on the
   computer's normal stereo output. Check the maker's page before buying.
2. **Selling the app.** It requires the proprietary ASIO agreement (or publishing the source under GPLv3),
   paid code signing for Windows, an Apple developer account for notarization, installers, updates, a privacy
   notice, support, and compliance with the MPL-2.0 terms of the decoder (ship its notice and any changes to
   its files). Recommendation: use it in your own group first, then sell.
