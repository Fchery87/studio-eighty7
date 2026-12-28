---
version: alpha
name: Studio Eighty7
description: A dark record sleeve with playback motion and direct service selection for artists.
colors:
  primary: '#c9211c'
  on-primary: '#efe7da'
  accent: '#f0a23b'
  neutral: '#a39585'
  surface: '#1a1411'
  panel: '#241c18'
  line: '#3a2e27'
  on-surface: '#efe7da'
  error: '#f0a23b'
typography:
  display: {fontFamily: Archivo, fontSize: 'clamp(48px, 7.6vw, 112px)', fontWeight: 900, lineHeight: 0.95, letterSpacing: '-0.05em'}
  headline: {fontFamily: Archivo, fontSize: 'clamp(21px, 2.8vw, 40px)', fontWeight: 700, lineHeight: 1.15}
  body: {fontFamily: Archivo, fontSize: 17px, fontWeight: 400, lineHeight: 1.6}
  label: {fontFamily: Archivo, fontSize: 16px, fontWeight: 700, lineHeight: 1.25}
spacing: {xs: 4px, sm: 8px, md: 16px, lg: 32px, xl: 64px}
rounded: {none: 0px, sm: 4px, pill: 40px}
motion:
  feedback: {duration: 200ms, timingFunction: ease-out}
  rotation: {duration: 6s, timingFunction: linear}
components:
  button-primary: {backgroundColor: '{colors.primary}', textColor: '{colors.on-primary}', typography: '{typography.label}', rounded: '{rounded.pill}'}
---

# Studio Eighty7 design

Selected by the owner on 2026-12-27: C combines [First Pressing](docs/prototypes/studio/pressing.html) with [Signal](docs/prototypes/studio/signal.html).

## Overview
Lead with the record. A vinyl disc with an amber 87 label sits beside the headline. A narrow waveform beneath the listening controls links the visual identity to playback. Keep the existing navigation and real catalogue.

## Colors
Use the existing Tailwind tokens. Walnut is the page, bone is foreground, panel separates the player, dust carries secondary text. Use rec for sound, booking and the logo. Reserve amber for the label, focus and explicit feedback. Pair errors with readable text. Use line only for decorative separation.

## Typography
Archivo throughout. Start with “Records made right here.” Keep the display heading clear of the record and allow natural wrapping. Use tabular numbers for elapsed time. Let service names wrap in full.

## Layout
Use an 88% wide composition up to 1280px. Above 820px, give the disc up to 43vw and align the copy left. Stack at 820px and below, actions before artwork. Keep the waveform visible near Play. Collapse the horizontal service choices into full-width rows on small screens; support a variable number of services.

## Elevation & Depth
Use fine concentric grooves, fixed highlights and a soft shadow on the disc. Keep text on solid backgrounds. Use rules to separate services.

## Shapes
Echo the circular disc in the play control and pill buttons. Keep service rows square with a trailing Lucide arrow.

## Motion & Micro-interaction
Rotate the label every six seconds and animate bars with staggered 650ms pulses during confirmed playback. Pause in place during buffering or pause. Stop offscreen, in hidden tabs, on system reduced motion or when the visitor turns motion off. Suppress transitions under reduced motion. Keep elapsed time and text status available. No automatic audio.

## Voice & Content Strategy
Name actions directly: “Play”, “Pause”, “Book a session”. Use “This track couldn’t play. Try again.” for media failures. Never imply that selecting a service confirms a session.

## Components
Keep Play, loading/cancel, Pause and Retry in a stable position. The sticky header shows the selected title and transport; the full player keeps seeking and volume. Expose status changes to assistive technology without announcing each time tick. Disable unavailable Play with a reason. Show retry for failed loads. Service buttons preselect the inline enquiry option. Use underlines on hover and a high-contrast focus ring. Provide 44px touch targets.

## Do's and Don'ts
Keep decorative graphics out of the accessibility tree. Always offer a keyboard path. Avoid fabricated CMS entries, track durations and simulated audio measurements.
- Use the [favicon pack](public/brand/favicon/README.md) and its [design sheet](public/brand/favicon/preview.html) for browser and app icons: a walnut tile with a continuous bone tape-loop ribbon, amber spools and a recording-red loop point. The 16px export uses a simplified small cut (`favicon-small.svg`); full details appear from 32px up; maskable sources are full bleed.
