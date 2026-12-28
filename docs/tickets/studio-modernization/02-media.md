# 02: Synchronize controls with browser playback

Status: done
Branch: ticket/02-media
Spec: [Studio modernization](../../specs/studio-modernization.md#interfaces)
Covers: AC-1, AC-2, AC-4, AC-6
Builds: usePlayer, retryPlayback, retryTracks, INV-1
Blocked by: 01
Size: medium
Check: exit 0 at 0b2ca90 (`npm run verify`)

## Goal
Wire the contract to media events and provide accessible loading, cancellation, failure and retry in Hero and Listen.

## Done when
- [x] AC-1: Given a fresh page with the first track missing audio, when I press Play in the hero, the first playable entry in CMS order starts; no audio starts before that gesture.
  - Verified: Chrome `gap` stayed paused at 0 through metadata, then Hero Play advanced the first available WAV.
- [x] AC-2: Given an empty or entirely unplayable list, Play is unavailable with an explanation; given a failed list request, Retry reloads it without reloading the page.
  - Verified: `empty` and `unavailable` disabled Play and explained in both sections. `fail` returned 503; Retry restored rows and enabled Play in the same document.
- [x] AC-4: Given a rejected play or media error, an announced error offers Retry on the same track; after I switch tracks, a late failure of the old request leaves the current track unchanged.
  - Verified: `errors` simulated media failure and rejection, checked alert text and Retry, then Enter started the same local track. An older rejection and queued waiting, ended and error events left C playing.
- [x] AC-6: Given playable tracks A and C around an unavailable B, Next and natural completion of A both select C and Previous from C selects A. In Listen, seeking to 5s on a paused 20s clip sets media time within 0.25s, mute toggles audio.muted and 50% volume sets audio.volume to 0.5 on desktop.
  - Verified: default Chrome fixture passed Next/Previous, native end after seeking near the end, paused 5s seek within tolerance, mute/unmute and 0.5 volume on real 20s WAVs.
- [x] Verify cancellation during loading, late events, successful retry and replay at zero, including real local audio in a browser. Regression tests and `npm run verify` pass.
  - Verified: cancelled pending promise stayed paused on late success, controlled buffering preserved intent and resumed, final end paused and replay advanced from the start (<0.5s). Verify passed 11 player and 4 service tests, types and both builds.
  - Review follow-up: before the fix, Chrome `external` left Pause visible after `audio.pause()`. At 390 and 1280px, native pause now shows Play in Hero, Listen and Header. Both `audio.play()` and Hero Play continued from the paused position. A simulated stale pause left playback running. Native completion still skipped gaps and stopped after the final track. Two new regression tests cover source, media state and attempt guards.

## Browser evidence
Local `.shipwright/browser.mjs` with `/tmp/opencode/media02.mjs` on the checked build; fixtures intercepted before navigation, no contact calls or console errors. Screenshots `/tmp/opencode/{m,l}02-{390,820,1280}.png` with reduced motion: Option C pill, circular controls and amber feedback fit at each width after moving the compact header breakpoint. External imagery blocked; vinyl and mobile title belong to later tickets.

Chrome accessibility tree exposed Retry in all three controls, alert and named sliders. Tab moved from Hero Retry to Book, Enter activated Retry; 2px amber focus, bone on rec 4.60:1, amber on panel/walnut 7.92/8.62:1. Screen reader speech and a full keyboard walkthrough were not tested.

## Limits
- Don't touch: booking, CMS, paid APIs, CI, Hook Lab, visualizer or live data.
- How: Use the spec's isolated browser fixtures before navigation; block proxy traffic. Follow Option C in `DESIGN.md` for controls and feedback.
- Must match: Ticket 01 contract and `components/player/PlayerProvider.tsx`. Keep shared controls consistent in Header during loading and failure.

## Notes
Validate native event state as well as promise attempts. Distinguish list retry from media retry. Never pause just because status becomes loading.
