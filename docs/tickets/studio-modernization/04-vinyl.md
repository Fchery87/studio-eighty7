# 04: Build the vinyl hero and waveform

Status: done
Branch: ticket/04-vinyl
Spec: [Studio modernization](../../specs/studio-modernization.md#ui)
Covers: AC-3, AC-10
Builds: Hero, motionEnabled, toggleMotion, INV-2
Blocked by: 02
Size: medium
Check: exit 0 at 2e46b45 (`npm run verify`)

## Goal
Combine First Pressing's dark record sleeve with Signal's waveform. Keep the sound controls usable without animation.

## Done when
- [x] AC-3: Given a pending play or buffering event, controls show loading; only confirmed playback shows Pause and starts the vinyl and waveform. Pausing or reaching the last track’s end stops motion.
  - Verified in isolated Chrome: simulated pending play and low readiness with waiting produced Cancel loading and paused animations. Real local WAV playback showed Pause and ran both animations. Pause and final end after skipping the unavailable track stopped both.
- [x] AC-10: With reduced motion or the motion control switched off, vinyl and waveform stay static during playback while text status and progress remain usable. Offscreen or hidden graphics stop animating without pausing audio.
  - Verified: switching the emulated system preference during playback, Motion off, scrolling away and a simulated document.hidden change each paused both animations. Audio continued. At 390px scrolling only the bars out of view left the disc running.
- [x] Watch elapsed time advance with motion disabled. Check motion resumes on returning to view only if every INV-2 condition holds. Regression tests and `npm run verify` pass.
  - Verified: 0:00 → 0:01 with Playing: Velvet Hours and Motion off. Returning onscreen with motion disabled kept both paused until enabled. Enabling motion under system reduction also kept both paused. All 17 tests, type check and builds passed.

## Limits
- Don't touch: audio routing, frequency analysis, booking, CMS, CI, unrelated sections or persistent settings.
- How: Option C, `DESIGN.md`, `docs/prototypes/studio/pressing.html` and `signal.html`. Use the 87 label, six-second rotation, staggered pulses and responsive stacking. Keep graphics decorative.
- Must match: `components/Hero.tsx`, `index.css` and existing `usePlayer()` contract. Use isolated fixtures before navigation; no upstream traffic or demo loop in production code.

## Notes
Use `verify-live` at all three widths and compare to both source prototypes. Exercise system motion preference changes during playback.

`node .shipwright/browser.mjs /tmp/opencode/vinyl.mjs` used intercepted fixtures and local audio; no browser faults or submissions. Screenshots in `/tmp/opencode/v{390,820,1280,play}.png`.

| Screen | Look | Contrast | Keyboard | Accessibility tree |
| --- | --- | --- | --- | --- |
| Hero | First Pressing hierarchy and grooved amber-label disc, Signal bars below controls per DESIGN.md. Stacked through 820px, side by side at 1280px, no horizontal overflow. Offline screenshots use fallback type. | Computed bone/walnut 14.85:1, bone/red 4.60:1, dust/walnut 6.25:1, amber focus/walnut 8.62:1. | Enter played and cancelled, Tab reached Book then Motion with visible focus, Space toggled motion. | Chrome exposed heading, Play, status, alert and Motion pressed state. No external screen reader run. |
