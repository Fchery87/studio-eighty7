# Studio Eighty7 — Favicon Design Pack

**Version 2.0 · Tape Loop · 2026-12-27 · Option C visual system**

A favicon and app-icon family built around a single studio object: a reel-to-reel tape ribbon bending into a continuous loop. The loop quietly nods to Studio Eighty7 without using numerals, a vinyl sleeve or waveform bars.

## Open the pack

Open [preview.html](./preview.html) directly or run `npm run dev` and visit `/brand/favicon/preview.html`.

## Design idea

- **Ribbon:** one continuous bone stroke (`#efe7da`) crosses through the center and bends into two loops, forming an abstract 8 / infinity / tape loop.
- **Spools:** two amber hubs (`#f0a23b`) sit inside the loops.
- **Loop point:** one recording-red dot (`#c9211c`) marks the center.
- **Sleeve tile:** deep walnut (`#1a1411`) rounded square. The loop and its three dots are the only content.
- **Small cut:** the 16px export uses `favicon-small.svg` — a heavier ribbon and single amber center dot so the mark stays clean in a browser tab. The full three-dot mark is used from 32px up.

No text or fonts are used. Every shape is pure vector and renders identically everywhere.

## Asset map

| File | Size / viewBox | Purpose |
|---|---|---|
| `favicon.svg` | 64 × 64 vector | Standard browser-tab mark (32–48px and SVG favicon) |
| `favicon-small.svg` | 64 × 64 vector | Simplified small cut used for the 16px export |
| `favicon.ico` | 16, 32, 48 | Legacy browser fallback (multi-size ICO) |
| `favicon-16x16.png` | 16 × 16 | Browser tab (from `favicon-small.svg`) |
| `favicon-32x32.png` | 32 × 32 | Browser tab / taskbar |
| `favicon-48x48.png` | 48 × 48 | Browser shortcut / Windows tile |
| `icon.svg` | 512 × 512 vector | Detailed app icon source |
| `icon-192.png` | 192 × 192 | PWA / app icon (`any`) |
| `icon-512.png` | 512 × 512 | PWA / app icon (`any`) |
| `apple-touch-icon.png` | 180 × 180 | iOS home screen, full bleed |
| `maskable.svg` | 512 × 512 vector | Full-bleed source for adaptive masks |
| `icon-maskable-192.png` | 192 × 192 | PWA adaptive icon |
| `icon-maskable-512.png` | 512 × 512 | PWA adaptive icon |
| `safari-pinned-tab.svg` | 64 × 64 vector mask | Safari pinned-tab silhouette |
| `site.webmanifest` | — | Installable app metadata |
| `preview.html` | — | Visual design pack / usage sheet |

## Palette

| Token | Hex | Role |
|---|---|---|
| Walnut | `#1a1411` | Tile and maskable background |
| Bone | `#efe7da` | Tape ribbon |
| Amber | `#f0a23b` | Tape hubs |
| Recording red | `#c9211c` | Loop point and interaction accent |

## Geometry

- Standard vector viewBox: `64 × 64`, tile radius `14`.
- 512px source viewBox: `512 × 512`, tile inset `16`, radius `112`.
- Ribbon: continuous cubic path, stroke width `6` at 64 (`44` at 512), round caps and joins.
- Hubs: `r 3.5` at 64 (`28` at 512), centered at `x 19 / 45`, `y 32` (`152 / 360`, `256` at 512).
- Loop point: `r 2.5` at 64 (`20` at 512), centered at `32,32` (`256,256` at 512).
- Maskable/Apple source: full-bleed walnut square; artwork stays inside the centered safe zone.

## Usage rules

**Do**

- Use `favicon.svg` / `favicon.ico` for browser tabs, bookmarks and shortcuts.
- Keep the dedicated 16px small cut for 16px outputs; use the three-dot mark from 32px up.
- Use `apple-touch-icon.png` for iOS and the `any` PWA icons on regular surfaces.
- Use the maskable exports whenever a platform crops icons to a circle, squircle or other shape.
- Keep clear space around the tile when placing the mark in a larger composition.

**Don't**

- Don't recolor the ribbon, hubs, loop point or tile separately.
- Don't add the vinyl grooves, 87 numeral, waveform bars or other illustration back into the icon.
- Don't use the full-bleed maskable source as a transparent tile on light surfaces.
- Don't stretch the mark or alter the tile corner radius.
- Don't render the 16px export from the detailed three-dot mark; use `favicon-small.svg`.

## Site integration

`index.html` links the SVG, ICO fallback, PNG favicons, Apple touch icon, manifest and Safari pinned-tab mask:

```html
<link rel="icon" href="/brand/favicon/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/brand/favicon/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/brand/favicon/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/brand/favicon/favicon-16x16.png" />
<link rel="apple-touch-icon" href="/brand/favicon/apple-touch-icon.png" />
<link rel="manifest" href="/brand/favicon/site.webmanifest" />
<link rel="mask-icon" href="/brand/favicon/safari-pinned-tab.svg" color="#c9211c" />
```

## Regenerating

The SVGs are the source of truth. Rebuild the raster exports from the repository root:

```bash
rsvg-convert -w 16 -h 16 public/brand/favicon/favicon-small.svg -o public/brand/favicon/favicon-16x16.png
for size in 32 48; do
  rsvg-convert -w "$size" -h "$size" public/brand/favicon/favicon.svg -o "public/brand/favicon/favicon-${size}x${size}.png"
done
magick public/brand/favicon/favicon-16x16.png public/brand/favicon/favicon-32x32.png public/brand/favicon/favicon-48x48.png public/brand/favicon/favicon.ico
rsvg-convert -w 180 -h 180 public/brand/favicon/maskable.svg -o public/brand/favicon/apple-touch-icon.png
rsvg-convert -w 192 -h 192 public/brand/favicon/icon.svg -o public/brand/favicon/icon-192.png
rsvg-convert -w 512 -h 512 public/brand/favicon/icon.svg -o public/brand/favicon/icon-512.png
rsvg-convert -w 192 -h 192 public/brand/favicon/maskable.svg -o public/brand/favicon/icon-maskable-192.png
rsvg-convert -w 512 -h 512 public/brand/favicon/maskable.svg -o public/brand/favicon/icon-maskable-512.png
```

Requires `rsvg-convert` (librsvg) and ImageMagick (`magick`). No external fonts or image services are needed.

## Brand alignment

Matches [DESIGN.md](../../../DESIGN.md): walnut surfaces, bone foreground, amber label and recording-red accent. The tape loop was chosen from [fresh favicon explorations](../../../docs/prototypes/favicon/fresh.html) as the studio-native mark for the redesigned Studio Eighty7 site.
