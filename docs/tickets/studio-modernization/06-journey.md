# 06: Verify the integrated listening and service journey

Status: blocked
Branch:
Spec: [Studio modernization](../../specs/studio-modernization.md#test-seams)
Covers: AC-9
Builds: integrated Hero, Header, Listen, Services and Book flow, INV-1, INV-2, INV-3
Blocked by: 03, 04, 05
Size: medium
Check:

## Goal
Exercise the complete keyboard and pointer journey and resolve layout or focus problems across component boundaries.

## Done when
- [ ] AC-9: At 390, 820 and 1280 CSS pixels, show the dark hero, vinyl, waveform and service rows without horizontal scrolling or obscured controls. Keyboard users can play, pause, retry and select services with visible focus; Space in a text field only types a space.
- [ ] Save an automated cross-section regression check from playback through service focus. Compare screenshots against Option C, check reduced motion, console errors and zero contact requests. Record evidence for each width.
- [ ] Run `npm run verify`, `verify-live`, whole-feature review and Shipwright coverage check. Document any remaining release blockers.

## Limits
- Don't touch: submission, delivery, live data, analytics, CI, unrelated redesigns, deployment or provider APIs.
- How: Option C from `DESIGN.md` and both `docs/prototypes/studio/` previews. Intercept fixtures before navigation. No real enquiries or provider requests.
- Must match: approved spec and existing shared player and service interfaces. Keep accessibility fixes scoped to this journey.

## Notes
The booking delivery issue still blocks production. Passing this milestone does not authorize release.
