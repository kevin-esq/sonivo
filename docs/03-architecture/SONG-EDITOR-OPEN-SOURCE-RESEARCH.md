# Open-source references for editing lyrics and chords

**Review date:** 2026-10-30
**Purpose:** Compare the editors in the attached document with Sonivo's Arrangement editing workflow and distinguish useful patterns from claims the code does not confirm.
**Scope:** Inspect code, public APIs, documentation, and historical changes related to lyric authoring, synchronization, ChordPro, chord placement, import/export, and mobile experience. This is not an audit of every product area or every commit in these repositories.

## Executive summary

**Observed:** The attached document presents eight distinct references as though they were eight comparable web editors. They are not. LRC Studio, Lsync, and LRC Maker are applications; ChordProject Editor and ChordBook Editor are CodeMirror packages; softChord is a desktop editor/viewer suite; ChordPro is a format implementation and typesetter; wavelyric is a single-page synchronization editor.

**Observed:** Sonivo already has a dedicated lyric/chord editor, linked player, line/word synchronization, instrumental-break editing, reviewed import, chord search, ChordPro snippets, visible validation, and export. Routes and controls live in `ArrangementDetailPage`, `PracticePage`, and `VisualChordEditor`; the format is adapted with custom code.

**Observed:** Sonivo does not yet have full functional parity with these references. The visual editor models word slots, not persistent character anchors; no custom undo/redo stack was observed for visual drafts; and manual placement requires selecting a chord and then its destination. Source editing does preserve the textarea's native undo, but that is not coordinated undo for lyrics, chords, and timings.

**Inferred:** Copying a complete application would not solve integration. These repositories serve different purposes, and several manage accounts, projects, data, or external workflows Sonivo does not need. The useful transfer is to select bounded patterns: synchronizer first, source editor second, contextual preview, anchor preservation, and draft protection.

**Proposed:** First close the work-preservation and chord-placement gaps while keeping lyric and chord editing separate, as Sonivo requires. Do not adopt complete applications or replace the Arrangement/ChordPro contract.

## Method and limits

- Reviewed READMEs, manifests, public interfaces, components, and utilities directly related to authoring. Inspected selected code-path histories and diffs for commits that introduced or corrected relevant behavior.
- The SHAs below pin each reviewed snapshot; GitHub links do not depend on the current branch.
- “The documentation says” is distinguished from “the code does.” A README alone does not prove a use case.
- The attachment is an editorial assessment, not a primary technical source. Its ranking (“mejor,” “más completo”) is not a property verifiable from code.
- This review did not inspect every line across thousands of commits unrelated to the editor. ChordPro, for example, has more than four thousand commits; only relevant editing/format interfaces were considered.
- No files were copied and none of these projects were installed in Sonivo. References describe patterns; Sonivo implements them through its own routes, identity, and invariants.

## Findings by repository

### 1. LRC Studio — synchronized editing with multiple modes

**Snapshot:** `crimsonCarnival/lrc-studio-client` `6e73542`.

**Observed — structure and flow:** `Editor.tsx` coordinates editing state, player, line/word modes, panels, actions, search, counterpart, and mobile layout. It is not a small component or editor library; it is the central screen of a larger application. `VirtualizedLineList.tsx` renders lines with TanStack Virtual; its extractor keeps the active line rendered even when it falls outside the viewport range. `WordsFocus.tsx` separates line navigation from the word timeline. `WordsModeColumn.tsx` keeps words as chips and uses per-word CSS fill instead of updating React for every progress percentage.

**Observed — synchronization and data safeguards:** The word timeline constrains dragging between neighboring marks, maintains a minimum 20 ms gap, and flags words shorter than 80 ms as suspicious. `useHistory.ts` groups nearby changes into one entry and bounds the history. `useWordsMode.ts` handles splitting/merging words, readings, singer attribution, and mark cleanup; splitting a word does not guess where its second part begins.

**Observed — mobile:** `MobileEditorLayout.tsx` separates Sync, Lyrics, and Preview into tabs; the sync flow retains touch controls and a fixed bar. This reduces the simultaneous desktop panel without removing tools.

**Verified history:** `e3e5ad8` redesigned lyric/word modes and mobile tabs in a large change; `fedf893` extracted the word-focus row to separate measurement/rendering; `5dd92e8` fixed virtual rows retaining stale heights after deletion or editing. This is evidence that virtualizing without remeasurement breaks layout, not a reason to virtualize Sonivo automatically.

**Not transferable:** It includes search/importers, projects, collaborators, counterpart/languages, and transcription assistance. The README documents these features, but they are not reusable components or authorization to add those capabilities to Sonivo. Automatic assistance remains outside Sonivo's accepted scope.

Sources: [Editor orchestration](https://github.com/crimsonCarnival/lrc-studio-client/blob/6e73542/src/features/editor/components/core/Editor.tsx#L1-L54) · [measurement/virtualization](https://github.com/crimsonCarnival/lrc-studio-client/blob/6e73542/src/features/editor/components/core/VirtualizedLineList.tsx#L175-L265) · [timeline bounds](https://github.com/crimsonCarnival/lrc-studio-client/blob/6e73542/src/features/editor/components/modes/WordsFocus.tsx#L9-L13) and [drag/interval](https://github.com/crimsonCarnival/lrc-studio-client/blob/6e73542/src/features/editor/components/modes/WordsFocus.tsx#L90-L173) · [karaoke fill](https://github.com/crimsonCarnival/lrc-studio-client/blob/6e73542/src/features/editor/components/modes/WordsModeColumn.tsx#L32-L77) · [history](https://github.com/crimsonCarnival/lrc-studio-client/blob/6e73542/src/features/editor/hooks/useHistory.ts#L19-L100) · [mobile tabs](https://github.com/crimsonCarnival/lrc-studio-client/blob/6e73542/src/features/editor/components/mobile/MobileEditorLayout.tsx#L39-L190) · [mobile redesign](https://github.com/crimsonCarnival/lrc-studio-client/commit/e3e5ad8) · [remeasurement after deletion](https://github.com/crimsonCarnival/lrc-studio-client/commit/5dd92e8).

### 2. Lsync — explicit synchronization and retiming workflow

**Snapshot:** `code4nigel/Lsync` `fbd3e86`.

**Observed:** It is a React SPA. `TabSync.jsx` combines line selection, keyboard timestamp marking, seeking, playback speed, latency, A/B loops, pause marks, line endings, and retiming. `useLrc.ts` uses a reducer to distinguish the selected line, active line, and next mark. The README describes line and word synchronization, LRCLIB search, video-link import, and LRC/eLRC/JSON/TXT/DOC export. `lrcParser.js` contains Enhanced LRC parse/serialize logic, but the README does not prove every external source is trustworthy or every export retains all metadata.

**Observed — mobile:** The README describes a fixed touch dock. History includes specific fixes: `f9750ec` repaired mobile mark/undo handlers; `d123afe` separated the sync dock and reserved bottom space; `caa6fbe` corrected font size and scroll restoration. This supports keeping controls at hand and testing the reserved space with real scrolling.

**What it is not:** It is not a published React widget for integration; it is a complete application. It includes LRCLIB and external video sources, which are not adopted by copying its interface.

Sources: [README and advertised workflows](https://github.com/code4nigel/Lsync/blob/fbd3e86/README.md#L14-L94) · [TabSync state](https://github.com/code4nigel/Lsync/blob/fbd3e86/src/components/TabSync.jsx#L21-L40) · [retimer](https://github.com/code4nigel/Lsync/blob/fbd3e86/src/components/TabSync.jsx#L89-L124) · [keyboard marking/adjustment](https://github.com/code4nigel/Lsync/blob/fbd3e86/src/components/TabSync.jsx#L85-L177) · [Enhanced LRC parser](https://github.com/code4nigel/Lsync/blob/fbd3e86/src/utils/lrcParser.js#L13-L114) · [dock fix](https://github.com/code4nigel/Lsync/commit/d123afe) · [mobile action fix](https://github.com/code4nigel/Lsync/commit/f9750ec).

### 3. LRC Maker — keyboard-driven React synchronization with optional waveform

**Snapshot:** `magic-akari/lrc-maker` `eeba3cc`.

**Observed:** It is TypeScript/React and stores the document in `useReducer` (`useLrc.ts`). `Synchronizer` distinguishes the selected line from the audio-highlighted line, listens to the clock through pub/sub, marks with `Space`, moves selection with arrow keys, adjusts time, and disables shortcuts when focus is in an input. `audio.tsx` can show a WaveSurfer waveform with draggable seeking; waveform is optional for local audio. `editor.tsx` offers open/parse, copy, download, and save to Gist.

**Verified history:** `41caea9` added fine adjustment of the selected timestamp with `-`/`+`; `46572a6` extracted shortcuts into a configurable system after they had been bound to fixed keys. The useful pattern is to make the shortcut visible/configurable and active only when focus is not in a field.

**Correction to the attachment:** The attachment lists word-synchronization support as “No verificado.” The current README presents a Words mode; the manifest declares a separate `@lrc-maker/lrc-parser` package. This proves the editor has a mode, not that the parser package itself provides an editing experience.

**What it is not:** The app is not an embeddable web component; the parser is a separate package. Auto Stamp, Gist, and external providers are not needed to edit an Arrangement song.

Sources: [README: modes](https://github.com/magic-akari/lrc-maker/blob/eeba3cc/README.md#L53-L75) · [synchronizer/selection](https://github.com/magic-akari/lrc-maker/blob/eeba3cc/src/components/synchronizer.tsx#L35-L94) · [focus and shortcuts](https://github.com/magic-akari/lrc-maker/blob/eeba3cc/src/components/synchronizer.tsx#L116-L177) · [interactive waveform](https://github.com/magic-akari/lrc-maker/blob/eeba3cc/src/components/waveform.tsx#L16-L50) · [LRC state](https://github.com/magic-akari/lrc-maker/blob/eeba3cc/src/hooks/useLrc.ts#L66-L155) · [timestamp adjustment](https://github.com/magic-akari/lrc-maker/commit/41caea9) · [configurable shortcuts](https://github.com/magic-akari/lrc-maker/commit/46572a6).

### 4. ChordProject Editor — embeddable API for ChordPro text

**Snapshot:** `chordproject/chordproject-editor` `25926e3`, package `@chordproject/editor`.

**Observed:** This is the closest reference to a reusable editor. `createChordProEditor(options)` creates CodeMirror 6 in a container and returns controls for `getValue/setValue`, theme changes, chord insertion, autocomplete/search, name suggestions/normalization, and destroying the instance. The host supplies `onChange` and localized labels. Autocomplete prioritizes previously used chords and progression context. Snippets expand with Tab; folding understands blocks; the linter separates errors from warnings and can insert a missing closing directive.

**Visible failure cases in history:** `ccf1b99` added search/replace and language support; `aa984e0` added syntax diagnostics and normalization; `5a569ea` fixed false unclosed-section warnings when a later closing directive existed. The lesson matters: a ChordPro linter must not treat a valid section as an error just because it parses locally.

**Limit:** This is a source editor, not a visual view that anchors chords to lyrics, an LRC timing editor, or an arrangement application. The manifest requires a peer parser. Its API demonstrates a clear integration seam; it does not prove that replacing Sonivo's visual editor would be better for nontechnical users.

Sources: [API and options](https://github.com/chordproject/chordproject-editor/blob/25926e3/src/index.ts#L20-L58) · [composition and lifecycle](https://github.com/chordproject/chordproject-editor/blob/25926e3/src/index.ts#L59-L122) · [chord priority](https://github.com/chordproject/chordproject-editor/blob/25926e3/src/autocomplete/chords.ts#L17-L98) · [diagnostics](https://github.com/chordproject/chordproject-editor/blob/25926e3/src/linting.ts#L83-L188) · [folding](https://github.com/chordproject/chordproject-editor/blob/25926e3/src/folding.ts#L16-L40) · [search/replace UI](https://github.com/chordproject/chordproject-editor/blob/25926e3/src/search-panel.ts#L43-L80) · [corrected false positive](https://github.com/chordproject/chordproject-editor/commit/5a569ea).

### 5. ChordBook Editor — minimal CodeMirror editor

**Snapshot:** `chordbook/editor` `50788ad`, package `@chordbook/editor`.

**Observed:** `createEditor(config)` builds CodeMirror with ChordPro language support, autocomplete, snippets, history, linting, and a dark theme. Its stated scope is narrower than ChordProject Editor: syntax highlighting, completion for previously used chords, and parser-error reporting. History shows `919d7bd` for completion; `bd3830e` added a basic linter whose error message is generic because of syntax-tree limitations; `cba580f` adjusted scrolling so the editor container, rather than its parent, scrolls.

**What it does not offer:** Its README does not document audio synchronization, file import/export, or visual anchor editing. The attachment's claim that the API is “sencilla” is supported by `createEditor`; “Excelente” as an integration is an assessment, not a result established by the code.

Sources: [README and stated contract](https://github.com/chordbook/editor/blob/50788ad/README.md#L1-L35) · [API](https://github.com/chordbook/editor/blob/50788ad/src/index.ts#L1-L20) · [extensions](https://github.com/chordbook/editor/blob/50788ad/src/extensions/index.ts#L1-L52) · [generic linter](https://github.com/chordbook/editor/blob/bd3830e/src/extensions/linter.ts#L1-L28) · [scroll change](https://github.com/chordbook/editor/commit/cba580f).

### 6. softChord — chord position anchored to a character

**Snapshot:** `matvey83/softChord` `2735f0b`.

**Observed:** This is the most useful reference for “what happens when the lyrics change?” A chord is stored as a character index in the text; diffs preserve the prefix/suffix, shift chords after the edited range, and detach anchors on deleted text. Undo restores text and chords as one unit. The web app draws chords over the same editable document, reserving height so lines do not move when a chord appears. Edit Text and Edit Chords are separate modes with Save/Discard. In chord mode, chords can move with pointer/keyboard; canceled dragging rolls back, and the gesture is one undo action. The documents record Unicode, IME, drag-touch, invalid-chord, and open/close-scroll limits.

**Verified history:** `c052986` added lyric editing on the sheet with 2,422 lines across implementation, tests, and documentation; `3dd3339` removed chord visual spacing from edit history so Undo does not revert layout instead of text; `8c5c101` fixed chords without lyrics that broke copy/rendering. The team explicitly documents limitations and unimplemented state: multi-select/marquee and Alt-drag-copy are not built.

**Limit:** It is a local multi-app songbook, not a collaborative multiuser backend or React package. The web app says changes are lost on exit. Its anchor algorithm is a semantic reference, but Sonivo must preserve its ChordPro model and Arrangement boundaries.

Sources: [README: behavior](https://github.com/matvey83/softChord/blob/2735f0b/README.md#L1-L55) · [re-anchoring rules](https://github.com/matvey83/softChord/blob/2735f0b/docs/lyric_editing.md#L1-L42) · [keyboard/drag/cancel](https://github.com/matvey83/softChord/blob/2735f0b/docs/chord_editing.md#L18-L67) · [character layout](https://github.com/matvey83/softChord/blob/2735f0b/src/softchord_layout.py#L229-L258) · [chord parse/transpose](https://github.com/matvey83/softChord/blob/2735f0b/src/softchord_chords.py#L291-L351) · [new web editing](https://github.com/matvey83/softChord/commit/c052986) · [layout outside undo](https://github.com/matvey83/softChord/commit/3dd3339).

### 7. Official ChordPro — grammar, interpretation, and output

**Snapshot:** `ChordPro/chordpro` `4b25408d`.

**Observed:** This is the reference Perl implementation of the ChordPro 6 language. It converts lyric/chord files into printable sheets and exposes a CLI, GUI, and composition options. Its value for Sonivo is the format semantics: directives, metadata, chords, comments, blocks, and output. It is not a React editor or a small library to mount inside a modal. The format should not be reduced to “text with brackets” if unknown directives must be preserved.

**Limit:** The fact that the project accepts or renders a file does not mean Sonivo should imitate its desktop GUI. Sonivo uses ChordPro as one of its Arrangement text formats and exports the sheet through its own UI.

Sources: [README: product, language, and license](https://github.com/ChordPro/chordpro/blob/4b25408d/README.md#L1-L36) · [documentation index](https://github.com/ChordPro/chordpro/blob/4b25408d/docs/README.md).

### 8. wavelyric — waveform canvas and manual markers

**Snapshot:** `SyntaxBlitz/wavelyric` `2e528b6`.

**Observed:** This is a 2016 AngularJS app, not React or a component. `MarkerEditor` draws a waveform/markers/cursor with Canvas and `requestAnimationFrame`; it supports pointer-centered zoom, scrolling, marker dragging, and seeking. The controller associates markers with rows and prevents two from getting within 50 ms; hotkeys move through lines, seeking, and marking. It exports karaoke LRC for Steno Hero and can export Ogg audio.

**Limit:** Its old UI and narrow scope do not cover modern accessible/touch editing or collaboration. It is useful as a reference for timeline interaction and marker bounds, not as a visual design to copy.

Sources: [README: scope/export](https://github.com/SyntaxBlitz/wavelyric/blob/2e528b6/README.md#L1-L12) · [marker constructor/listeners](https://github.com/SyntaxBlitz/wavelyric/blob/2e528b6/markerEditor.js#L32-L162) · [distance bound and drag](https://github.com/SyntaxBlitz/wavelyric/blob/2e528b6/markerEditor.js#L53-L83) and [reordering while moving](https://github.com/SyntaxBlitz/wavelyric/blob/2e528b6/markerEditor.js#L217-L255) · [waveform canvas](https://github.com/SyntaxBlitz/wavelyric/blob/2e528b6/waveform.js#L161-L190) · [hotkeys/markers](https://github.com/SyntaxBlitz/wavelyric/blob/2e528b6/index.js#L63-L113) · [non-audio file handling](https://github.com/SyntaxBlitz/wavelyric/commit/48272be).

## Comparison with current Sonivo

| Capability | Sonivo observed | Technical reference | Actionable difference |
|---|---|---|---|
| Separate lyric/chord editing | Routes/modal and per-section mode in `ArrangementDetailPage.tsx`; playback mode opens the same modal from `PracticePage.tsx` | softChord separates modes; LRC Studio separates task tabs on mobile | Keep the separation and ensure entry/exit preserves source and draft |
| Audio synchronization | `VisualChordEditor.tsx` uses PracticePlayer, line/word marks, and keyboard controls | LRC Maker and Lsync | Show shortcuts near the control and keep them inactive in editable fields |
| Manipulable timeline | Word/instrumental-break marking and closing plus global timing adjustment; visual text marks the active word | LRC Studio has draggable/nudgeable word blocks; wavelyric has a timeline canvas | Sonivo does not currently expose the same per-word segment timeline for dragging endpoints |
| ChordPro editing | `ChordProSourceEditor.tsx`: highlighting, snippets, find/replace, suggestions, and custom validation | ChordProject Editor / ChordBook | Confirm cursor/selection behavior and show actionable errors without duplicating feedback |
| Visual placement | `chordProDigitizer.ts` models fragment/word slots; select a chord, then click its destination | softChord anchors to a character; ChordProject works on source | **Main gap:** lyric edits may re-anchor by slot index; there is no character-based model like softChord |
| Coordinated undo/redo | Textarea keeps native history; form uses draft, save, and discard confirmation | LRC Studio groups undo; softChord groups movement and lyrics/chords | **Gap:** no custom undo/redo was observed that groups text, placement, and marks as one action |
| Editing protection | Discard confirmation and version conflict on save | softChord has draft/Save/Discard; LRC Studio has history | Review cancel, conflict, section change, and recovery after errors with real data |
| Mobile | Visual editor reflows to one column; controls retain touch targets | LRC Studio and Lsync use task modes/specific docks | Validate that the primary task is not buried beneath audio/import/retiming |

The cited Sonivo routes describe the current implementation in this worktree: [`VisualChordEditor.tsx`](../../web/apps/app/src/repertoire/VisualChordEditor.tsx#L181), [`ChordProSourceEditor.tsx`](../../web/apps/app/src/repertoire/ChordProSourceEditor.tsx#L67), [`chordProDigitizer.ts`](../../web/apps/app/src/repertoire/chordProDigitizer.ts#L6), [`ArrangementDetailPage.tsx`](../../web/apps/app/src/repertoire/ArrangementDetailPage.tsx#L67), and [`PracticePage.tsx`](../../web/apps/app/src/repertoire/PracticePage.tsx#L133).

## Implementation considerations for Sonivo

**Observed — binding limits:** ADR-0028 keeps ChordPro within Arrangement; ADR-0096 defines manual word timing; ADR-0100/0101 allow rich import/export without inventing timing. ADR-0096 prohibits copying code and adding GPL/AGPL dependencies. These limits already authorize building a custom editor, not changing the backend for visual reasons.

**Proposed — order by user risk:**

1. **Draft undo/redo** for lyric/chord/timing changes; treat one drag as one entry; keep layout changes out of history.
2. **Preserve chords when editing lyrics:** replace blind index alignment with a tested mapping of retained segments and explicit rules for insertion, deletion, duplicates, and Unicode. If an anchor lands on deleted text, mark it orphaned or ask for review; do not silently move it to another word.
3. **Word timeline** with visible bounds, keyboard nudge, clamping between neighbors, indicators for short/overlapping marks, and seeking from the timeline. Preserve `ChordTimingJson` precision and current validations.
4. **Source chords:** keep CodeMirror only if users really need to edit raw ChordPro. Improve discoverability of snippets, suggestions, and diagnostics; never replace visual editing with a technical textarea.
5. **Task-based mobile flow:** Sync / Lyrics / Preview when user testing demonstrates a need; keep sticky controls from covering the last line or virtual keyboard.
6. **Playwright:** test mobile and desktop editing, save/cancel/conflict, moving/anchoring chords after lyric edits, line/word marks, instrumental breaks, keyboard use, and return to the original point.

Item 2 changes chord-anchor semantics. Before implementation, define its contract and rules in the active spec; do not introduce it as a “visual refactor” because it can alter saved data.

## Research validation

- Temporary local clones; no dependency installation and no changes to those repositories.
- Verified snapshots, READMEs/manifests, and named code paths; consulted histories of related paths, not unrelated commits.
- Reviewed Sonivo by reading source and decisions. This note does not claim the eight projects were visually reproduced in a browser or that Sonivo's redesign is complete.
- No application tests were run during this research.
