# Spec: Studio Eighty7 modernization

Status: agreed
Related: [Studio previews](../prototypes/studio/index.html)

## Problem
Artists need to hear the studio’s work and reach the right service. Playback can appear active after failure, and the enquiry endpoint acknowledges messages without delivering them.

## Goal
Make the studio recognizable through motion and give artists a reliable path from listening to choosing a service.

## Decisions
- 2026-12-27: Keep manual push and merge approval so the owner controls releases.
- 2026-12-27: Owner selected C to combine the dark vinyl identity with Signal's waveform and service selection. Scope ends at the preselected form.

## User stories and acceptance criteria
### 1. As an artist I want to audition a track and recover if playback fails.

- AC-1: Given a fresh page with the first track missing audio, when I press Play in the hero, the first playable entry in CMS order starts; no audio starts before that gesture.
- AC-2: Given an empty or entirely unplayable list, Play is unavailable with an explanation; given a failed list request, Retry reloads it without reloading the page.
- AC-3: Given a pending play or buffering event, controls show loading; only confirmed playback shows Pause and starts the vinyl and waveform. Pausing or reaching the last track’s end stops motion.
- AC-4: Given a rejected play or media error, an announced error offers Retry on the same track; after I switch tracks, a late failure of the old request leaves the current track unchanged.
- AC-5: Given active playback, scrolling to Services leaves the title and pause/resume control reachable. Pausing there updates Listen and the hero; resuming continues from the paused position with one audible stream.
- AC-6: Given playable tracks A and C around an unavailable B, Next and natural completion of A both select C and Previous from C selects A. In Listen, seeking to 5s on a paused 20s clip sets media time within 0.25s, mute toggles audio.muted and 50% volume sets audio.volume to 0.5 on desktop.

### 2. As an artist I want to carry a service choice into my enquiry.

- AC-7: Given a service list, activating a row moves focus to the matching checked choice in Book. Changing the choice works and neither action submits the form.
- AC-8: Given loading, empty or failed services, show the corresponding status, keep Book reachable with Something else available, and offer Retry on failure. A successful retry restores rows.

### 3. As a visitor I want to use the page with my device and motion preferences.

- AC-9: At 390, 820 and 1280 CSS pixels, show the dark hero, vinyl, waveform and service rows without horizontal scrolling or obscured controls. Keyboard users can play, pause, retry and select services with visible focus; Space in a text field only types a space.
- AC-10: With reduced motion or the motion control switched off, vinyl and waveform stay static during playback while text status and progress remain usable. Offscreen or hidden graphics stop animating without pausing audio.

### Supporting check for story 1: playback state

- AC-11: Given a cancelled or superseded play attempt, resolving or rejecting that attempt leaves the current state unchanged. Given an active failure, retry creates a fresh attempt and only its confirmed playback returns the state to playing.

## Test seams
Browser flows using local WordPress fixtures, synthetic playable media, controlled media events and rejected promises. Before navigation intercept every `/wp-api` request including attachment lookups, block upstream traffic, fail unexpected API/media calls and assert zero contact submissions. Include one real browser media playback check. Run browser checks separately from `npm run verify` (type checks and builds); include automated regression tests in verify as tickets land.

## Design
Approved: 2026-12-27

### UI
Explore → C. [First Pressing](../prototypes/studio/pressing.html) supplies the hero, [Signal](../prototypes/studio/signal.html) supplies the bars and rows. Follow [DESIGN.md](../../DESIGN.md). The app uses real tracks and the existing inline form in place of prototype demo audio and dialogs.

### Builds on
`services/wordpressService.ts` → `components/useRemote.ts` → `components/player/PlayerProvider.tsx` → Hero, Listen and Header. `App.tsx` owns service selection and connects Services to Contact.

### Data model
Reuse `types.ts` Track (string id, title, artist, cover, genre, audioUrl; nullable string duration), Service (string id, title, description) and Remote. CMS owns these read-only values. No storage or migration. Keep `selectedService: string | null` in App, using the existing title contract.

PlayerProvider owns transient index and attempt (integers), currentTime and duration (seconds), volume (0–1), muted and motion preference (booleans), and status (idle, loading, playing, paused, error). Error copy derives from status. No preference persists on reload.

- INV-1: One playback element; the provider accepts events only for the current source and play intent. Increment attempt on play, source switch, retry or cancel. Ignore obsolete promises and verify media state before accepting native events (AC-1–6).
- INV-2: Motion defaults on and requires playing, visible document, visible graphic, enabled preference and no system reduction. CSS and visibility observers enforce these conditions independently of sound and resume only when all hold (AC-3, AC-9–10).
- INV-3: Service activation only selects an existing option and moves focus; it cannot send data (AC-7–8).

### Interfaces
Playable means a nonblank normalized URL; runtime failures enter error. Metadata probes may never play. Track `wantsPlay: boolean` separately from status. While true, `playing` confirms playback and `waiting` signals buffering. Check current URL, paused, ended, error and readiness against each event; native events have no attempt ID. On cancel clear intent, pause and ignore late success. Same-source retry reloads media under a fresh attempt. `retryPlayback(): void` only acts in error. Expose `motionEnabled: boolean` and `toggleMotion(): void`. Clamp finite volume to 0–1 and ignore nonfinite input.

`usePlayer()` retains select(index), toggle(), next(), prev(), seek(seconds), setVolume(value), toggleMute() and retryTracks(). Add retryPlayback() for failed media and a session motion toggle. Ignore invalid selections, guard nonfinite seeks, cancel pending play on toggle, and keep list errors separate from playback errors. On final end pause; on replay start at zero. Hero controls the selected track after first play. Header reuses sticky controls at every width.

`Services.onBook(title: string)` → `App.bookService` → Contact radio group; focus on every activation including reselection after rendering, respecting sticky header offset. Map identical titles to one radio option, including the reserved Something else choice; keep distinct service rows keyed by CMS ID. Use the existing generic booking link if services are unavailable. No endpoint changes.

### Options and pick
Use a decorative waveform synchronized to transport state as in Signal. Audio frequency analysis requires verified cross-origin support and can silence media when misconfigured. Defer that work. Reuse the sticky header to keep mobile controls clear of the form. Reverting the UI commits restores existing behavior without data cleanup.

### Constraints
No paid calls, live data or production changes. Booking delivery blocks release.

## Out of scope
Enquiry submission and delivery, personal data or logging changes, live frequency analysis, CMS changes, CI, strict mode migration, Hook Lab and unrelated section redesigns. No production release.

## Open questions
None.
