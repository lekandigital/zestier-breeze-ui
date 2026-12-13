# Zestier Breeze UI

Dusk, Meadow and Aqua share a CSS core and six design tokens. Each style has its own components, typography, CSS fallback and optional WebGL 2 engine.

## Run the docs

Run `npm start` from this directory with Python 3 available. Open [the playground](http://localhost:8183/docs/). The compiled engines are checked in. There is no install or build step for a preview.

- [Dusk](http://localhost:8183/docs/#dusk) shows the full music player with a seek rail and transport controls.
- [Meadow](http://localhost:8183/docs/#meadow) shows the original feed with search and local posting. The reference intentionally leaves the post text blank.
- [Aqua](http://localhost:8183/docs/#aqua) shows a library with artwork, track selection and a playback bar.

[Compare each original inspiration with its live demo](http://localhost:8183/docs/compare/). Drag the divider or use the arrow keys. Select **Live demo** to interact with it. **Reset** reloads the initial state. The unchanged source images in `docs/compare/originals/` are excluded from the toolkit and its license.

The playground shares the **Background** selection across all three tabs. Choose **Original** to restore each style’s own artwork, or **Optical grid** to inspect blur and refraction. Reset clears the shared background and the current style’s controls. Turning off **Glass engine** shows the CSS fallback. Playback controls simulate time without streaming audio. Switching styles or toggling the engine reloads the example. Token values persist per style until reset or reload.

## Use the package

Copy [package](package/) into a static site, preserving the subdirectories. See the [quick start](http://localhost:8183/docs/#quickstart). The HTML, CSS and JavaScript tabs use relative paths from `docs/`. For the full interactive presets, serve [examples](examples/) and [package](package/) on the same origin. Use the three playground tabs together and put the JavaScript in a module script.

- [Presets](package/presets/) include layout CSS, optical adjustments and the original WebGL programs. The playground calls `mountPreset(host, {src})` with the same example URL you can open directly. Set `data-zb-preset` on the host to `dusk`, `meadow` or `aqua`. Use `await demo.ready`, `demo.update({blur: 12})` and `demo.destroy()` on the returned instance.
- [Core CSS](package/zestier-breeze.css) defines shared tokens, layout and controls.
- [Styles](package/styles/) define the component classes. The optional workbench sheet styles the documentation navigation, tabs, sliders and switches. The Aqua desktop sheet supplies the expanded window variant.
- [Engines](package/engines/) expose a common ES module entry at `engines/<style>/index.js`. Mount one engine per application root. Dusk renders one front panel, an optional rear panel, one cover and one transport per root. Aqua also has limits on the number of surfaces. See each engine’s source for details.
- [Token references](docs/tokens/) record how the values were derived. Paths into the frozen reference builds refer to the source experiments, which are separate from this repository.

## Verification

For local checks, install Chrome, run `npm ci`, start the preview and run `npm test`. Override the preview with `DOCS_URL=http://127.0.0.1:PORT/docs/ npm test`. Use `npm run build` after editing Dusk or Meadow engine sources. The tests exercise light and dark modes, phone and desktop sizes, token changes, fallback switching and the standalone snippets.

The default WebGL presets reproduce the best captures for all three inspirations. Each score is the mean absolute RGB difference from the inspiration artwork. The final column compares the default docs embed with the previous winning render at native size. All measurements use the original Linux Chrome 149 and NVIDIA Vulkan setup. Other devices, resizing, edits and CSS fallback can produce different pixels.

| Style | Example | CSS viewport | DPR | Artwork score | Changed pixels vs winner |
| --- | --- | --- | ---: | ---: | ---: |
| Dusk | [Music player](examples/music-player/) | 1920 × 1080 | 2 | 1.2507 | 0 |
| Meadow | [Social feed](examples/twitter/) | 1535 × 1024 | 1 | 1.6482 | 0 |
| Aqua | [Music library](examples/spotify/) | 1184 × 875 | 2 | 4.6762 | 0 |

Aqua adapts the [GPT-6.3 Astra ultra prompt 1 page](https://github.com/lekandigital/zestier-breeze/tree/3b61c4a5d7f011eadcc5a8a3526eaf239d5ad342/experiments/spotify-style/results/codex-gpt-6.3-astra-prompt1-01a26d5b/page) to the shared toolkit. We compared that unchanged build and Aqua in Chrome at 1184 × 875 with DPR 2. Their default frames matched pixel for pixel on each machine. On the Mac, both scored 4.79 against the inspiration, matching the experiments repository. On the Linux GPU host, both scored 4.6762.

On the reference GPU host, run `npm run test:reference` with the same `DOCS_URL` to verify the raw RGB hashes of both the standalone examples and the playground. The test needs no access to the experiments repository.

## Distribution

Run `npm pack ./package` to create a toolkit archive without the examples or docs. The toolkit code is MIT licensed. Bundled fonts retain their own licenses. Example artwork, marks, lyrics and other third-party content remain separate and are excluded from the toolkit license.
