# meadow token ledger

Every `--zb-*` token meadow defines, its default (the winner's exact value) and where it came from.
Paths are relative to `winners/twitter/public/`. Lengths are CSS px at `--zb-scale: 1` (written `calc(N * var(--zb-u))`).
Colours written as three numbers are display RGB 0..1, exactly as in the winner's shaders.

## Top-level knobs

| Token | Default | Source |
|---|---|---|
| `--zb-scale` | `1` | 1 = winner size |
| `--zb-radius` | `22px` | card radius: composer/side plates `panels.glsl` radii (22.69, 22.09, 22.1 …) and `ui.css` `.popover` 21px; base for all radii |
| `--zb-blur` | `10px` | `ui.css:57` `.glass { backdrop-filter: blur(10px) }`; the engine's frost and the scene's fitted frost are multiplied by `--zb-blur / 10px` |
| `--zb-accent` | `#0876de` | `ui.css:10` focus outline `#0876de`; colours the selected navigation lens and primary buttons in the general engine |
| `--zb-tint` | `rgb(255 255 255 / 0)` | none in the winner (extra tint, off) |
| `--zb-refraction` | `1` | 1 = winner bending; multiplies every ray displacement in the engine |

## Style-wide

| Token | Default | Source |
|---|---|---|
| `--zb-meadow-ink` | `.005 .125 .29` | `common.glsl:55` `ink()` colour (engine and scene) |
| `--zb-meadow-grain` | `1` | `main.js:223` live accents grain `(1.03*grainAt(p)+.89*vapor(p))/255` |
| `--zb-meadow-backdrop` | `#073965` | `ui.css:4` body background (fill when there is no background picture) |
| `--zb-meadow-panel-radius` | `calc(var(--zb-radius) * 15 / 11)` = 30px | registered pane radii (frame/nav/account ≈ 30, `scene/registration.js`) |
| `--zb-meadow-card-radius` | `var(--zb-radius)` = 22px | composer/feed/side/lower ≈ 22 |
| `--zb-meadow-well-radius` | `calc(var(--zb-radius) * 7 / 11)` = 14px | inset square 13.57 → 14 |

## Glass material (read per element by `engines/meadow`)

The general material is the winner's live-media path (`live.glsl`, `bevel.glsl` live branch, `panels.glsl`, `controls.glsl`, `overlay.glsl`),
which the winner used for every background other than its own wallpaper. `frost` is the σ of the winner's fast kernel
(`main.js:107-112`: taps .227027 / .316216 at ±1.384615 / .070270 at ±3.230769, σ = 1.6369 × amount) for the live amounts
`main.js:237-239` (frame 1.48, panels 2.95, controls 1.65).

| Element | depth | haze | milk | light | rim | bevel row | frost | sheen | Source |
|---|---|---|---|---|---|---|---|---|---|
| `.zb-panel` (account) | 6 | .92 | .15 | .38 .72 .99 | 5.5 | 2 | 2.4226 | .31 .14 10 67 31 | `live.glsl:29-31,40` |
| `.zb-sidebar.zb-panel` (nav) | 8.5 | .88 | .19 | 〃 | 〃 | 1 | 〃 | .48 .42 9 183 42 | `live.glsl:29-30,34` |
| `.zb-panel--clear` (frame) | 6 | .73 | .085 | 〃 | 〃 | 0 | 〃 | .61 .5 2 101 46 | `live.glsl:19,29-30` |
| `.zb-card` (composer) | 6.5 | .97 | .76 | .948 .971 1 | 5 | 3 | 4.8289 | .21 .787 3 90 54 | `live.glsl:51-58,64` |
| `.zb-card.zb-list` (feed) | 〃 | .97 | .695 | 〃 | 〃 | 4 | 〃 | 0 | `live.glsl:51-53` |
| `.zb-card--tinted` (side) | 〃 | .88 | .43 | .82 .92 1 | 〃 | 5 | 〃 | .13 .042 17 75 113 | `live.glsl:51-53,63` |
| `.zb-card--clear` (lower) | 〃 | .63 | .12 | .82 .95 .99 | 〃 | 6 | 〃 | 0 | `live.glsl:51-54` |
| `.zb-card--raised` (tile) | 6 | .78 | .17 | .16 .68 .98 | – | – | 2.7009 | – | `live.glsl:70-71`; shadow `.08 .47 .8` `controls.glsl:5` |
| `.zb-well` (inset square) | – | – | .2 | .78 .87 .97 | – | – | 0 | – | `live.glsl:87` |
| lenses (`.zb-search`, `.zb-pill`, `.zb-badge`) | – | .55 | .23 | .79 .89 .98 | – | – | 2.7009 | – | `live.glsl:101,108` (profile lens .23) |
| `.zb-icon-button--glass` | – | .55 | .42 | .79 .89 .98 | – | – | 〃 | – | `live.glsl:108` (down lens .42) |
| `.zb-avatar` | – | .55 | .19 | .57 .8 .97 | – | – | 〃 | – | `live.glsl:112` |
| `.zb-button--primary`, `.zb-nav-item[aria-current]` | – | .55 | .29 | accent | – | – | 〃 | – | `pills.glsl:88,155` (ray share .29) |
| `.zb-bubble` | – | – | .9 (opacity) | .83 .92 .99 | – | – | 0 | – | `accents.glsl:157` |
| `.zb-sparkle` | – | – | .9 | 1 .991 .94 | – | – | 0 | – | `accents.glsl:734` ivory |

Rim widths (5.5 panels, 5 cards) are the mean inset of the winner's fitted inner bevel bounds (`scene/registration.js` PANES inner − outer).
Bevel rows are the winner's fitted rim profiles, `materials.json` `Bevel` rows 0-6 (frame, nav, account, composer, feed, side, lower), copied unchanged
to `package/engines/meadow/materials.json`.

## Scene (examples/twitter/scene, not tokens)

| Record | Value | Source |
|---|---|---|
| fitted frost (kernel amount, σ = 3 × amount) | panel .83, card 1, control .8 (× `--zb-blur`/10px) | `main.js:229-232` |
| selected lens centre at Home | 146.14351 | `ui.js:7` |
| avatar centres | 323.94, 457.52, 627.38 | `feed.js:5-7` |
| registration boxes and fitted bounds | see `scene/registration.js` | `glass.glsl`, `panels.glsl`, `controls.glsl`, `small.glsl`, `pills.glsl`, `materials.json` |
