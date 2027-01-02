# Development plan: singing groups and karaoke

**Status:** PROPOSED (2027-01-02). Owner review required. It authorizes nothing by itself: accepted ADRs and
their scope limits still apply.

Written from the code and documents, with a critique by Codex that Claude compared and extended. Nothing here
was tested with real singers, a projector, multichannel hardware or a pulled cable.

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

## Order of work

| Step | Work | Size | Needs the owner |
|---|---|---|---|
| 1 | Desktop: choose the output device, recover after unplugging, warn on clipping, report lyric problems, audience blackout | M | Listening test |
| 2 | Desktop: MP3 and AAC import | S | No |
| 3 | Desktop: saved show queue with singer names | L | Approve the design |
| 4 | Web: speed in practice; readiness per event song; "Rehearse next event"; stage advances with the plan | M | Visual approval |
| 5 | Two real sessions: a group rehearsal (web and Android) and a karaoke night (desktop), measuring time to first song, song changes and recovery | M | People, projector, audio interface |
| 6 | Choose next from what the sessions show: change key, duet lanes, guide selection by voice part | M to L | Yes |
| 7 | Account sync and native sign-in (ADR-0121), installers and signing | L | Yes; signing certificates cost money |
| 8 | Release `develop` to `main`, deployment and the open board tickets (see [`FINISH-PLAN.md`](./FINISH-PLAN.md)) | M | Yes; server and access |

Steps 1 to 4 do not depend on the sessions. Codex would run the sessions first; they need people and
hardware that only the owner can arrange, and the faults in step 1 are already known from the code.

## Where Claude and Codex differ

- Codex defers key change until sessions show the need. Claude places it right after the queue, because it is a
  common karaoke request. Neither has user evidence.
- Codex did not raise MP3 and AAC. Claude puts them early: without them most karaoke libraries do not open.

## Decisions for the owner

1. Is the karaoke host a target user now, or only singing groups first?
2. Is the app for your own group, or to be sold? Selling brings licensing, signing and support.
3. Which audio interface, if any, must be supported?
4. Should a soloist be able to use Sonivo in the cloud without creating a group?
