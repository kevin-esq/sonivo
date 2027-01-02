# Development plan: singing groups and karaoke

**Status:** PROPOSED (2027-01-02). Owner review required. It authorizes nothing by itself: accepted ADRs and
their scope limits still apply.

Written from the code and documents, with a critique by Codex that Claude compared and extended. Nothing here
was tested with real singers, a projector, multichannel hardware or a pulled cable.

## Product split and business model (set by the owner on 2027-01-02)

- The web app is administration and everything that is paid for.
- The desktop app is a public karaoke system, close to a DJ application combined with karaoke.
- With a Sonivo account connected, the desktop app also shows what the person administers and keeps in the
  cloud. Without one it has local files and local functions only.
- The desktop app is free, with some ads or sponsored content. Administration and cloud belong to the paid
  plan, because a native app can be replicated and the lasting value is the plan.

## Summary

Sonivo already prepares a rehearsal well: a leader orders versions, members open the right one and practise.
It does not yet run a whole session. A group cannot go from the event plan to a playable show, and a karaoke
host cannot go from one singer to the next without handling files.

## Where each user stands

"Design" needs a product decision first. "Build" reuses what exists.

| User | Works today | Missing: design | Missing: build |
|---|---|---|---|
| Soloist | Web and Android practice with timed lyrics; tuner and warm-ups; desktop plays local tracks with lyrics, no account | Whether a personal library without a group is an offer | Playback speed in practice (today only in the word-timing editor); clear message for missing or wrong lyrics |
| Duet | Two timed lines at once on web stage and Android; mute or solo a guide track | How singers mark who sings (A, B, both) and how that picks the guide track | Check both parts stay readable on narrow screens; desktop shows one line only |
| Vocal group | Shared materials, event order, conductor position; desktop routes tracks to output pairs; soprano to bass roles | Whether a member's voice part selects their view and guide | Make current version, guide and next song obvious; show which output pairs the device has |
| Group leader | Setlists, apply to event, RSVP, rehearsal queue | What "ready to run" means; how a prepared desktop show follows later changes | Mark missing material per event song; next-song controls while stage is open |
| Karaoke host | Desktop plays one folder and mirrors lyrics to a second screen | Singer rotation with skip, recall and recovery | Audience blackout, projector preview, MP3 and AAC files |

## What is good, what is not

| | Desktop | Web |
|---|---|---|
| Good | One clock for all tracks, local files, independent tracks, second screen | Song, version and resource model; event queue; portable lyric timing; conductor |
| Weak | A new folder resets the mix and takes the first `.lrc`; system default device only; no clipping warning; no installer | Study, warm-up, advanced and tuner compete at the same level; queue navigation sits outside stage; group home waits for every request |
| Add | Saved show, device choice and recovery, level and clip meters, pre-show check | "Rehearse next event" entry, readiness per song, stage that advances with the plan |
| Move out of the way | Typed path, language, underrun counters; output selector when there is one pair | Digitizing, timing and harmony tools belong in the version editor, not in rehearsal |

## Feature options

| Feature | Recommendation | Alternative | Main cost or risk |
|---|---|---|---|
| Show queue | Saved queue run by the host on the desktop | Just a list of song folders | Reordering, duplicates and recovery; guest requests by QR need moderation and access design, so later |
| MP3 and AAC | Add them: karaoke users rarely have WAV stems | Convert files outside the app | Decoder features of a library already in use; check patent terms before selling |
| Change key | Build after the queue | Keep alternate backing versions per key | Audio quality, CPU and keeping click in sync |
| Change speed | Expose the existing web control | None | Small |
| Duet lanes | Pilot with today's parallel lines before designing named lanes | Colour per singer from the start | Changes the lyric format contract |
| Live microphone effects | Do not build: leave voices to the sound desk | Monitor through the app | About 35 ms output latency measured; too slow to monitor a voice |
| Lyrics and audio catalogue | Users bring material they may use | Licensed catalogue later | Display, playback, copies and venue use may each need permission; no grant was found |
| Offline | Reliable local folders and saved show on desktop | Downloadable event pack | A pack raises storage, permission and stale-chart rules, and is outside ADR-0098 and ADR-0100 |
| Scoring | Keep out (ADR-0037) | Reopening it needs a new ADR | Scores without a reference melody mislead |

## Free and paid

Recommendation: **free local karaoke host, paid shared workspaces.**

| Access | What it gets |
|---|---|
| Signed out | Local library, import, saved shows, singer rotation, mixing, output devices, projection, recovery; works offline; one sponsor card |
| Signed in, no paid group | The same, plus account status and a link to the web to join or subscribe |
| Signed in, member of a covered group | Also the authorized songs, versions, events and files, playable in the app; editing and billing stay on the web; no sponsor on cloud screens |
| Expired or signed out | Local functions stay; cloud access follows ADR-0113; cached cloud copies are not kept by right of that window |

The paid unit stays the organization (ADR-0113, ADR-0117): invited members use the access their group gives
them. Rejected: a paid unlock of local functions (contradicts the free app), and a free personal cloud for
soloists (storage, support and rights costs; needs a new decision).

## Ads

Recommendation: **one static card labelled "Sponsored" on the library or setup screen**, bundled with the app.
Never on the audience screen or in the live controls; no audio, animation, pre-roll or focus change; a link
opens the system browser only on click. No ad SDK, tracking or install id, so the signed-out app makes no ad
request. Sell the placement directly for a period.

| Option | Assessment |
|---|---|
| Direct sponsor or own promotion | Recommended. Changing the card needs an app release |
| Google AdSense in the desktop webview | Not allowed: [AdSense placement rules](https://support.google.com/adsense/answer/1346295) exclude desktop software. Google's webview ad paths are for Android and iOS |
| A network that supports desktop | Reported to exist; terms, approval and what its SDK collects were not verified. Adds tracking and consent duties |

If a network is used later, Mexico's data protection law, and the GDPR and ePrivacy rules in Europe, require
notice and in many cases prior consent. This is not legal advice; check before launch.

## What does not fit the split today

| Area | Today | Change |
|---|---|---|
| Web | Also practises, runs a rehearsal queue and a stage window | Keep them for paid groups as rehearsal and preview; put public karaoke hosting on the desktop |
| Desktop | No account, saved show, singer rotation, installer or sponsor card | All are work items below |
| Sign-in | Native clients registered are Android and iOS (ADR-0094) | A desktop client with system-browser sign-in, credentials in the operating system store, never in the webview |
| Android | ADR-0098 requires full web parity, including administration | Decide: keep parity, or narrow it to a rehearsal companion with a new ADR |
| Repository | Public on GitHub, with no licence file | Anyone can read the code, which makes replication easier. No licence means no permission to reuse it, but does not prevent it. Making it private is the owner's call |

## Order of work

| Step | Work | Size | Needs the owner |
|---|---|---|---|
| 1 | Desktop: output device choice and recovery, clipping warning, lyric problems, audience blackout | M | Listening test |
| 2 | Desktop: MP3 and AAC import (size not verified) | S | Check patent terms before public release |
| 3 | Desktop: saved show queue with singer rotation | L | Approve the design |
| 4 | One real karaoke night with a projector and, if used, an audio interface | S | People and hardware |
| 5 | Public release: installers, updates, signing, privacy notice, sponsor card | L | Yes: signing certificates and a developer account cost money |
| 6 | Paid connection: desktop sign-in, authorized group and event, play one version; test invited, expired, revoked | L | Yes |
| 7 | Web: speed in practice, readiness per event song, "Rehearse next event", stage advances with the plan | M | Visual approval |
| 8 | Choose from real use: change key, duet lanes, guest requests, DJ transitions | M to L | Yes |
| 9 | Release `develop` to `main`, deployment and open board tickets (see [`FINISH-PLAN.md`](./FINISH-PLAN.md)) | M | Yes; server and access |

Web paid-billing launch gates stay separate from the free desktop release. Scoring stays out (ADR-0037).

## Risks

- Venue use of lyrics and recordings may need licences; hosts may also bring karaoke videos the app cannot open.
- On a shared computer, signing out must leave no credentials, group names or cloud files behind.
- Lost network, expired sign-in or an unplugged device during a song: the show needs a local fallback.
- One fixed sponsor card may not pay for sales and support. Do not rely on more ad views.
- A free desktop user whose trial has ended needs a clear way to buy on the web.

## Where Claude and Codex differ

- Codex would move MP3 only if test libraries need it. Claude puts it early: karaoke libraries commonly use MP3.
- Codex places change of key after more sessions. Claude would take it first among step 8, as a common karaoke
  request. Neither has user evidence.

## Decisions for the owner

1. Approve the free and paid boundary and the single sponsor card.
2. Android: full parity, or rehearsal companion?
3. Should the repository stay public?
4. Is a budget available for code signing and an Apple developer account?
5. Which audio interface, if any, must be supported?
