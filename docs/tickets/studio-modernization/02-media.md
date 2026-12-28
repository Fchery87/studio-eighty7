# 02: Synchronize controls with browser playback

Status: blocked
Branch:
Spec: [Studio modernization](../../specs/studio-modernization.md#interfaces)
Covers: AC-1, AC-2, AC-4, AC-6
Builds: usePlayer, retryPlayback, retryTracks, INV-1
Blocked by: 01
Size: medium
Check:

## Goal
Wire the contract to media events and provide accessible loading, cancellation, failure and retry in Hero and Listen.

## Done when
- [ ] AC-1: Given a fresh page with the first track missing audio, when I press Play in the hero, the first playable entry in CMS order starts; no audio starts before that gesture.
- [ ] AC-2: Given an empty or entirely unplayable list, Play is unavailable with an explanation; given a failed list request, Retry reloads it without reloading the page.
- [ ] AC-4: Given a rejected play or media error, an announced error offers Retry on the same track; after I switch tracks, a late failure of the old request leaves the current track unchanged.
- [ ] AC-6: Given playable tracks A and C around an unavailable B, Next and natural completion of A both select C and Previous from C selects A. In Listen, seeking to 5s on a paused 20s clip sets media time within 0.25s, mute toggles audio.muted and 50% volume sets audio.volume to 0.5 on desktop.
- [ ] Verify cancellation during loading, late events, successful retry and replay at zero, including real local audio in a browser. Regression tests and `npm run verify` pass.

## Limits
- Don't touch: booking, CMS, paid APIs, CI, Hook Lab, visualizer or live data.
- How: Use the spec's isolated browser fixtures before navigation; block proxy traffic. Follow Option C in `DESIGN.md` for controls and feedback.
- Must match: Ticket 01 contract and `components/player/PlayerProvider.tsx`. Keep shared controls consistent in Header during loading and failure.

## Notes
Validate native event state as well as promise attempts. Distinguish list retry from media retry. Never pause just because status becomes loading.
