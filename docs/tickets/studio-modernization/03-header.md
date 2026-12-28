# 03: Keep the selected track accessible while scrolling

Status: done
Branch: ticket/03-header
Spec: [Studio modernization](../../specs/studio-modernization.md#interfaces)
Covers: AC-5
Builds: sticky Header, usePlayer, INV-1
Blocked by: 02
Size: small
Check: exit 0 at 50cb238 (`npm run verify`)

## Goal
Keep a readable title and transport available across screen sizes, including long titles and mobile navigation.

## Done when
- [x] AC-5: Given active playback, scrolling to Services leaves the title and pause/resume control reachable. Pausing there updates Listen and the hero; resuming continues from the paused position with one audible stream.
  - Verified: blocked-network Chrome (`browser.mjs` + `transport.mjs` and `/tmp/opencode/header-extra.mjs`) played the third local WAV entry, Midnight Drive. At Services, Enter paused and resumed all three controls together. One unmuted audio element advanced from each paused position (0.56, 0.83, 1.14s). Chrome muted speaker output. No console errors or submissions.
- [x] Verify keyboard use and menu open/close at 390, 820 and 1280px. Regression tests and `npm run verify` pass.
  - Verified: `tests/header.test.mjs` initially found two Pause buttons; now one transport with the full title for playing, paused, loading and error. The browser initially missed the mobile title and retained scroll lock after resizing. Both passed after the change. Normal and reduced motion runs, including an extended title under reduced motion, showed 44px controls and zero horizontal overflow.
  - Verified: Tab reached playback and navigation. At 390/820 Enter opened the menu, Escape restored focus; resizing to 1280 closed it and released scroll lock. At 1280 inline links replace the menu.

| Screen | Look vs DESIGN.md | Contrast | Keyboard | Accessibility tree |
| --- | --- | --- | --- | --- |
| Header and navigation | Solid walnut, compact logo on narrow screens, circular transport and visible title. Local captures `/tmp/opencode/headers.png`, `/tmp/opencode/menu390.png`. External fonts blocked. | Computed bone/walnut 14.85:1, dust/walnut 6.25:1, bone/rec 4.60:1, amber/walnut 8.62:1 | Visible 2px focus ring and menu behavior above | Chrome exposed brand, action, track and navigation names; expanded state checked in DOM. Progress excluded from announcements. No physical screen reader test. |

## Limits
- Don't touch: CMS, server, form, routing, unrelated sections or new playback elements.
- How: Option C, `DESIGN.md` sticky header and 44px controls. Use the spec's blocked-network browser fixtures and a local track.
- Must match: `components/Header.tsx` and `usePlayer()` from PlayerProvider. Keep navigation and focus unobscured.

## Notes
Test an active track other than the first one. Keep progress ticks out of live announcements.
