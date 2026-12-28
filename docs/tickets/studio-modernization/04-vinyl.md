# 04: Build the vinyl hero and waveform

Status: blocked
Branch:
Spec: [Studio modernization](../../specs/studio-modernization.md#ui)
Covers: AC-3, AC-10
Builds: Hero, motionEnabled, toggleMotion, INV-2
Blocked by: 02
Size: medium
Check:

## Goal
Combine First Pressing's dark record sleeve with Signal's waveform. Keep the sound controls usable without animation.

## Done when
- [ ] AC-3: Given a pending play or buffering event, controls show loading; only confirmed playback shows Pause and starts the vinyl and waveform. Pausing or reaching the last track’s end stops motion.
- [ ] AC-10: With reduced motion or the motion control switched off, vinyl and waveform stay static during playback while text status and progress remain usable. Offscreen or hidden graphics stop animating without pausing audio.
- [ ] Watch elapsed time advance with motion disabled. Check motion resumes on returning to view only if every INV-2 condition holds. Regression tests and `npm run verify` pass.

## Limits
- Don't touch: audio routing, frequency analysis, booking, CMS, CI, unrelated sections or persistent settings.
- How: Option C, `DESIGN.md`, `docs/prototypes/studio/pressing.html` and `signal.html`. Use the 87 label, six-second rotation, staggered pulses and responsive stacking. Keep graphics decorative.
- Must match: `components/Hero.tsx`, `index.css` and existing `usePlayer()` contract. Use isolated fixtures before navigation; no upstream traffic or demo loop in production code.

## Notes
Use `verify-live` at all three widths and compare to both source prototypes. Exercise system motion preference changes during playback.
