# Zestier Breeze UI

Dusk, Meadow and Aqua share a CSS core and six design tokens. Each style has its own components, typography, CSS fallback and optional WebGL 2 engine.

## Run the docs

Run `npm start` from this directory with Python 3 available. Open [the playground](http://localhost:8183/docs/). The compiled engines are checked in. There is no install or build step for a preview.

- [Dusk](http://localhost:8183/docs/#dusk) shows a compact player with a seek rail and transport controls.
- [Meadow](http://localhost:8183/docs/#meadow) shows a feed with search, local posting, likes and bookmarks.
- [Aqua](http://localhost:8183/docs/#aqua) shows a library with artwork, track selection and a playback bar.

Switch to **Optical grid** to see the effects of blur and refraction. Turning off **Glass engine** shows the CSS fallback. Playback controls simulate time without streaming audio. Local sample state resets on a style switch. Token values persist per style until reset or reload.

## Use the package

Copy [package](package/) into a static site, preserving the subdirectories. See the [quick start](http://localhost:8183/docs/#quickstart). The HTML, CSS and JavaScript tabs use relative paths from `docs/`. The JavaScript tab includes example behavior from `docs/actions.js`. Replace it with your own event handlers for production.

- [Core CSS](package/zestier-breeze.css) defines shared tokens, layout and controls.
- [Styles](package/styles/) define the component classes. The optional workbench sheet styles the documentation navigation, tabs, sliders and switches. The Aqua desktop sheet supplies the expanded window variant.
- [Engines](package/engines/) expose a common ES module entry at `engines/<style>/index.js`. Mount one engine per application root. Dusk renders one front panel, an optional rear panel, one cover and one transport per root. Aqua also has limits on the number of surfaces. See each engine’s source for details.
- [Token references](docs/tokens/) record how the values were derived. Paths into the frozen reference builds refer to the source experiments, which are separate from this repository.

## Verification

For local checks, install Chrome, run `npm ci`, start the preview and run `npm test`. Override the preview with `DOCS_URL=http://127.0.0.1:PORT/docs/ npm test`. Use `npm run build` after editing Dusk or Meadow engine sources. The tests exercise light and dark modes, phone and desktop sizes, token changes, fallback switching and the standalone snippets.

The [full examples](examples/) include scene-specific optical adjustments, fonts, layout and content. These are separate from the reusable toolkit. Their mean absolute RGB differences against the reference artwork were measured in Chrome on the box using the original image comparison procedure. Lower is closer. These measurements apply to the reference viewports only.

| Style | Example | CSS viewport | DPR | Previous best | Rebuilt | Limit |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Dusk | [Music player](examples/music-player/) | 1920 × 1080 | 2 | 1.2507 | 1.2672 | 1.3507 |
| Meadow | [Social feed](examples/twitter/) | 1535 × 1024 | 1 | 1.6482 | 1.6482 | 1.7482 |
| Aqua | [Music library](examples/spotify/) | 1184 × 875 | 2 | 4.6762 | 4.6763 | 4.7762 |

## Distribution

Run `npm pack ./package` to create a toolkit archive without the examples or docs. The toolkit code is MIT licensed. Bundled fonts retain their own licenses. Example artwork, marks, lyrics and other third-party content remain separate and are excluded from the toolkit license.
