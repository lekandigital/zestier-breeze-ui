# Dusk: token ledger

Each default is the winner's value. Stage units (3840×2160) are halved to CSS px at `--zb-scale: 1`. Lengths are written `calc(N * var(--zb-u))` so `--zb-scale` resizes them; the engine converts back to design units (2 per CSS px).

| Token | Default | Winner source (stage units unless noted) |
|---|---|---|
| `--zb-radius` | 39 px | panel corner 78 (`panels.glsl`, body + wing + sleeve) |
| `--zb-blur` | 41 px | front blur σ 82 (`renderer.js`) |
| `--zb-dusk-rear-blur` | 1.0609756 × `--zb-blur` | rear σ 87 / 82 |
| `--zb-accent` | `#31e2f1` | hue of the control glass; other accents turn it |
| `--zb-tint` | transparent | none in the winner (added knob, off by default) |
| `--zb-refraction` | 1 | bend 2.1 × edge normal, −1.7 × well groove (`pnBend`) |
| `--zb-dusk-lip` | 1.9375 px | rim width 3.875 |
| `--zb-dusk-transmission` | .702 | front plate transmission |
| `--zb-dusk-rear-transmission` | .778 | rear plate |
| `--zb-dusk-rear-haze` | .57 | sharp/diffuse mix where the front plate overlaps |
| `--zb-dusk-rear-soften` | .133 | highlight compression on the rear plate |
| `--zb-dusk-rear-reach` | 10 px | blur pad left of the wing, 20 |
| `--zb-dusk-overlap-mirror` | 1 | wing mirrored about the body edge in the blur pass |
| `--zb-dusk-shadow-strength` / `-blur` / `-drop` | .57 / 22.3 px / 5.25 px | drop shadow .57, σ 44.6, offset 10.5 |
| `--zb-dusk-contact-strength` / `-blur` / `-drop` | .16 / 3.45 px / 6.3 px | contact shadow .16, σ 6.9, offset 12.6 |
| `--zb-dusk-finish` | .38 .03 −.13 | final colour offsets (0–255 levels) |
| `--zb-dusk-transport-middle` | 156 px 39 px | middle capsule half size 312 × 78 |
| `--zb-dusk-transport-radii` | 23.325 px 23.44 px | outer / middle capsule corners 46.65 / 46.88 |
| `--zb-dusk-transport-disc` | 62.4 px | play disc radius 124.8 |
| `--zb-dusk-rail-radius` / `-grow` | 3.9 px / .725 px | rail half height 7.8, hover growth 1.45 |
| Well radius | 19.6 / 39 × `--zb-radius` | list recess 39.2 |
| Rear well radii | 11.75, 23.45, 23.45, 11.75 / 39 × `--zb-radius` | lyrics recess 23.5 / 46.9 |
| Transport | 479.68 × 62.4 px | outer capsule 959.36 × 124.8 |
| Lens | 93.6 px | mic lens Ø 187.2 |
| Cover art inset | 4.1875 / 3.8125 / 1.8125 / 4.1875 px | sleeve art rect inside the sleeve |
| Type | GlassRound 595 28.5/48; title 750 32.55; rows 707; cues 770 28.625/34.5, current 765 33.75/40.5 | `text.css` |
| Glow | 0 0 3.15 px rgb(0 0 0 / .39), strong .76 | `text.css` |
| Selected row and cue | gradients and lip masks as in `text.css`, halved | `text.css` |

Constants that stay in the shaders (they describe how the glass is lit, not its size): the 60 control colour stops (`ctStops`), the face/lens tint polynomials, the grain, the panel facet and plate maths, and the glyph positions inside the transport (scaled by its measured size).
