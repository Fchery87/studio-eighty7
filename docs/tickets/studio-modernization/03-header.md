# 03: Keep the selected track accessible while scrolling

Status: blocked
Branch:
Spec: [Studio modernization](../../specs/studio-modernization.md#interfaces)
Covers: AC-5
Builds: sticky Header, usePlayer, INV-1
Blocked by: 02
Size: small
Check:

## Goal
Keep a readable title and transport available across screen sizes, including long titles and mobile navigation.

## Done when
- [ ] AC-5: Given active playback, scrolling to Services leaves the title and pause/resume control reachable. Pausing there updates Listen and the hero; resuming continues from the paused position with one audible stream.
- [ ] Verify keyboard use and menu open/close at 390, 820 and 1280px. Regression tests and `npm run verify` pass.

## Limits
- Don't touch: CMS, server, form, routing, unrelated sections or new playback elements.
- How: Option C, `DESIGN.md` sticky header and 44px controls. Use the spec's blocked-network browser fixtures and a local track.
- Must match: `components/Header.tsx` and `usePlayer()` from PlayerProvider. Keep navigation and focus unobscured.

## Notes
Test an active track other than the first one. Keep progress ticks out of live announcements.
