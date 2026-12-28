# 06: Verify the integrated listening and service journey

Status: done
Branch: ticket/06-journey
Spec: [Studio modernization](../../specs/studio-modernization.md#test-seams)
Covers: AC-9
Builds: integrated Hero, Header, Listen, Services and Book flow, INV-1, INV-2, INV-3
Blocked by: 03, 04, 05
Size: medium
Check: exit 0 at 29c66d8 (`npm run verify`)

## Goal
Exercise the complete keyboard and pointer journey and resolve layout or focus problems across component boundaries.

## Done when
- [x] AC-9: At 390, 820 and 1280 CSS pixels, show the dark hero, vinyl, waveform and service rows without horizontal scrolling or obscured controls. Keyboard users can play, pause, retry and select services with visible focus; Space in a text field only types a space.
  - Verified in Chrome at each width: Tab and Enter triggered a simulated rejection, Space retried with native WAV playback, Enter paused. Pointer controls resumed playback and operated the sticky transport. Keyboard selection and pointer reselection focused checked Mixing, ArrowRight selected Mastering, and Name accepted a single space while playback continued. Chrome’s accessibility tree exposed Mixing as a named checked radio. No screen reader software was run.
- [x] Save an automated cross-section regression check from playback through service focus. Compare screenshots against Option C, check reduced motion, console errors and zero contact requests. Record evidence for each width.
  - Verified with `node tests/browser/journey.mjs` after build. All three widths passed motion changes during playback (system preference, user toggle and scrolling), focus outlines, hit testing and overflow checks. Zero console errors, exceptions, unexpected routes or contact requests. The integrated UI already existed; forcing the vinyl paused in a disposable build caused the expected failure at Retry.
  - Option C comparison: 390px stacked dark sleeve and full-width service rows; 820px stacked sleeve with disc continuing below the fold and full-width rows; 1280px side-by-side sleeve and horizontal choices. Signal bars sit below the actions at each width. Focus rings clear the sticky header. Screenshots: `/tmp/opencode/{hero,services,book}-{390,820,1280}.png` (local only). External fonts blocked; Archivo rendering unverified.
  - Computed contrast: bone on walnut 14.85:1, bone on red 4.60:1, dust on walnut 6.25:1 and amber on walnut 8.62:1.
- [x] Run `npm run verify`, `verify-live`, whole-feature review and Shipwright coverage check. Document any remaining release blockers.
  - Verified: 18 tests, types and builds passed; offline browser journey passed above. Independent review of 0b15841..0e5f8aa passed including fixture isolation. `trace.sh built` found no gaps across 11 criteria. Disabled unused test WebSockets after a port collision. Booking delivery and contact logging remain release blockers.

## Limits
- Don't touch: submission, delivery, live data, analytics, CI, unrelated redesigns, deployment or provider APIs.
- How: Option C from `DESIGN.md` and both `docs/prototypes/studio/` previews. Intercept fixtures before navigation. No real enquiries or provider requests.
- Must match: approved spec and existing shared player and service interfaces. Keep accessibility fixes scoped to this journey.

## Notes
The booking delivery issue still blocks production. Passing this milestone does not authorize release.
