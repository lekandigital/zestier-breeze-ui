# aqua token ledger

Every token in `package/styles/aqua.css`, its default and where the value comes from. `O` = `winners/spotify/src/optics.glsl`,
`P` = `winners/spotify/src/player.glsl`, `L`/`F` = `winners/spotify/src/layout.css` / `fine.css`.
Values without a unit are engine values: design units (two per CSS px at `--zb-scale` 1, i.e. the winner's 2368 x 1750 stage px),
strengths (0..1) or, for the bar, 0..255 code values. Defaults are the winner's digits exactly; where the winner had two code paths
(left/right pane, style 0/1/2 capsule, green/clear lens) the default is one path and the variant selector sets the other.

## Top-level knobs

| Token | Default | Source |
|---|---|---|
| `--zb-radius` | `calc(22 * var(--zb-u))` (44 design units) | O:109 pane radius `r=44.` |
| `--zb-blur` | `calc(8 * var(--zb-u))` (16 units) | O:112 sidebar top frost `mix(16.,…)`; every `bg()` sigma is multiplied by `--zb-blur / 16 units` |
| `--zb-refraction` | `1` | multiplies every refraction offset (`bg(p - n*…)`) |
| `--zb-accent` | `color(srgb .354 .845 .12)` | O:385 green lens colour |
| `--zb-tint` | `transparent` | (new) mixed into every glass surface by its alpha |

## Shared material

| Token | Default | Source |
|---|---|---|
| `--zb-aqua-shadow` | `color(srgb .06 .22 .32)` | O:41 `shadow()` colour |
| `--zb-aqua-gloss` | `color(srgb .97 1 1)` | O:16 `gloss()` target |
| `--zb-aqua-adaptive-shade` | `color(srgb .05 .189 .275)` | O:38 `readable()` colour |

## Window frame (`.zb-window`)

| Token | Default | Source |
|---|---|---|
| `--zb-aqua-window-rim` | `.58` | O:46 |
| `--zb-aqua-window-haze` | `.081` | O:46 |
| `--zb-aqua-window-line` | `.06` | O:47 |
| `--zb-aqua-window-fade` | `5` | O:46 `smoothstep(1746.,1751.,…)`, frame bottom 1751 |

## Panes (`.zb-panel`, default = main pane; `.zb-panel--frosted` = sidebar)

| Token | Default (main) | `--frosted` | Source |
|---|---|---|---|
| `--zb-aqua-panel-frost` | `0 0` | `16 4.8` | O:112 |
| `--zb-aqua-panel-tint` | `color(srgb .1 .67 .95)` | `.25 .61 .76` | O:132 / O:116 |
| `--zb-aqua-panel-tint-amount` | `.012 .04` | `.04 .09` | O:132 / O:116 |
| `--zb-aqua-panel-side-gloss` | `.036` | `.07` | O:133 / O:117 |
| `--zb-aqua-panel-edge-gloss` | `.029 7` | `.024 11` | O:133 / O:117 |
| `--zb-aqua-panel-warm` | `0 0 0` | `.1 .049 .019` | O:118 |
| `--zb-aqua-panel-top-gloss` | `.31` | `.38` | O:135 |
| `--zb-aqua-panel-top-dim` | `.74` | `0` | O:144 |
| `--zb-aqua-panel-side-gain` | `.22` | `-.32` | O:145 / O:142 |
| `--zb-aqua-panel-side-light` | `.012 .038 .06` | `0 0 0` | O:147 |
| `--zb-aqua-panel-rim` | `.462` | `.556` | O:150 |
| `--zb-aqua-panel-inner-line` | `.19 0` | `.42 .08` | O:151 |
| `--zb-aqua-panel-lower-rim` | `0` | `.395` | O:155 |
| `--zb-aqua-panel-side-rim` | `.19 2.8 1.37` | `.234 1.18 1.15` | O:165 / O:155 |
| `--zb-aqua-panel-side-light-low` | `0 0 0` | `-.042 .035 .114` | O:156 |
| `--zb-aqua-panel-base-line` | `0 0 0` | `.155 .151 .24` | O:157 |
| `--zb-aqua-panel-base-band` | `0 0 0` | `.012 .006 .022` | O:159 |
| `--zb-aqua-panel-south-light` | `-.018 .042 .057` | `0 0 0` | O:166 |
| `--zb-aqua-panel-south-gloss` | `.145` | `0` | O:167 |
| `--zb-aqua-panel-south-shade` | `.082` | `0` | O:168 |

## Capsules (`.zb-pill` = style 0; `.zb-pill--bright`, `.zb-search` = style 2; selected `.zb-nav-item` = style 1)

| Token | Default | Variants | Source |
|---|---|---|---|
| `--zb-aqua-pill-shadow` | `.089` | nav `.086` | O:179 |
| `--zb-aqua-pill-blur` | `5` | nav `21` | O:181 |
| `--zb-aqua-pill-tint` | `color(srgb .055 .67 .99)` | nav `.074 .42 .65` | O:182 / O:185 |
| `--zb-aqua-pill-tint-amount` | `.299` | nav `.38` | O:182 / O:185 |
| `--zb-aqua-pill-rim` | `.067` | search `.112` | O:199 |
| `--zb-aqua-pill-sheen` | `.222 .075 .39 .20 1.08 .30 .045 12 0 0 .86 .17` | nav `.50 .02 .38 .072 1 .25 .06 14 .038 .045 .86 .17` | O:183 / O:186 |
| `--zb-aqua-pill-sheen-lift` | `0` | bright `.046` | O:194 |
| `--zb-aqua-pill-lift` | `0 0 0` | bright `.001 .007 .004`, nav `.013 .025 .041` | O:195 / O:187 |
| `--zb-aqua-pill-ramp` | `0 0 0` | bright `.042 .046 .03` | O:195 |
| `--zb-aqua-pill-topline` | `0` | nav `.106` | O:191 |
| `--zb-aqua-pill-glow` | `0` | nav `.18` | O:199 |

## Wells, rows, scroll tracks

| Token | Default | Variant | Source |
|---|---|---|---|
| `--zb-aqua-well-clear` | `.26` | `--deep` `.062` | O:224 / O:260 |
| `--zb-aqua-well-tint` | `color(srgb .12 .51 .57)` | | O:262 (deep only) |
| `--zb-aqua-well-tint-amount` | `.063 .143` | | O:262 |
| `--zb-aqua-well-shade` | `.039` | | O:263 |
| `--zb-aqua-row-clear` | `.252` | | O:275 |
| `--zb-aqua-row-tint` | `color(srgb .008 .29 .587)` | | O:278 |
| `--zb-aqua-row-tint-amount` | `.219` | | O:278 |

## Cover (`.zb-cover`)

| Token | Default | Source |
|---|---|---|
| `--zb-aqua-cover-shadow` | `.149` | O:290 |
| `--zb-aqua-cover-tint` | `color(srgb .12 .31 .42)` | O:296 |
| `--zb-aqua-cover-tint-amount` | `.25` | O:296 |
| `--zb-aqua-cover-rim-tint` | `color(srgb .039 .4 .683)` | O:306 |
| `--zb-aqua-cover-rim-tint-amount` | `.68` | O:306 |
| `--zb-aqua-cover-refraction` | `10` | O:295 |

## Lenses (`.zb-icon-button--lens`, `--primary`)

| Token | Default | Variant | Source |
|---|---|---|---|
| `--zb-aqua-lens-shadow` | `.087` | primary `.227` | O:374 |
| `--zb-aqua-lens-tint` | `color(srgb .11 .51 .75)` | | O:384 |
| `--zb-aqua-lens-tint-amount` | `.35` | | O:384 |
| (primary colour) | `--zb-accent` | | O:385 |

## Bottom bar (`.zb-bar`), 0..255

| Token | Default | Source |
|---|---|---|
| `--zb-aqua-bar-inset` | `4.89 10.03 8.89 7.79` | P:20 inner box (27.16, 29, 2311.61, 208.15) inside outer (19.37, 24.11, 2329.43, 217.04) |
| `--zb-aqua-bar-inner-radius` | `36.73` | P:18 |
| (outer radius) | `border-radius: calc(21.835 * var(--zb-u))` = 43.67 | P:19 |
| `--zb-aqua-bar-shadow` | `.154 .552` | P:352 |
| `--zb-aqua-bar-band` | `.186 .071 .033` | O:431 |
| `--zb-aqua-bar-transmission` | `.183 .209 .159 .125 .123 .148` | P:30 |
| `--zb-aqua-bar-crosstalk` | `.047 0 .036 .003 0 .071` | P:31 |
| `--zb-aqua-bar-glint` | `18 20 14` | P:367 |
| `--zb-aqua-bar-depth-tint` | `6 83 86 -21 -30 -27 14 8.5 25` | P:37 (the `-u*` term is stored negated) |
| `--zb-aqua-bar-depth-sky` | `74 69 63 14 5 29 -22 -8 -30` | P:38 |
| `--zb-aqua-bar-depth-shade` | `-13 -21 -13 29 39 23 -11 -8 4` | P:39 |
| `--zb-aqua-bar-depth-bounce` | `2 28 52 6 20 19 34 33 34` | P:40 |
| `--zb-aqua-bar-crown` | `34 126 115 69 139 153 26 120 175` | P:156-158 |
| `--zb-aqua-bar-sole` | `5 85 107 9 86 123` | P:189 |
| `--zb-aqua-bar-shell` | `8 104 112 10 92 141` | P:209 |

## Engine constants (not tokens)

The fine profile of each surface (gaussian widths and depths of rims and bevels, the lens bevel and button-rim coefficients
O:325-367, the ivory disc P:241-275, the bar rim shapes P:150-224) stays in `package/engines/aqua/aqua.glsl.js` as written by the
winner: they describe the material's shape, not a value a page would set. Values fitted to the one picture (reflections, light
patches, per-control corrections, the bar's measured profile) are in `examples/spotify/scene/scene.glsl.js`, not in the package.
