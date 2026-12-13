# Zestier Breeze UI

A Frutiger Aero design system for the web. Build glass panels, buttons, lists, and media controls with HTML and CSS. Add a WebGL 2 engine to bend the background around glass edges and draw highlights that follow the controls.

**[Open the playground](https://zestier-breeze-ui.vercel.app/docs/)** · [Compare with the original artwork](https://zestier-breeze-ui.vercel.app/docs/compare/) · [Browse components](https://zestier-breeze-ui.vercel.app/docs/#surfaces) · [Design tokens](https://zestier-breeze-ui.vercel.app/docs/#tokens)

| Dusk · Music player | Meadow · Social feed | Aqua · Music library |
| :---: | :---: | :---: |
| [![Dark glass player and lyrics floating over mountain peaks](readme/dusk.jpg)](https://zestier-breeze-ui.vercel.app/examples/music-player/) | [![Translucent blue feed and navigation over a sunlit meadow](readme/meadow.jpg)](https://zestier-breeze-ui.vercel.app/examples/twitter/) | [![Blue glass album browser with a green play button and track list](readme/aqua.jpg)](https://zestier-breeze-ui.vercel.app/examples/spotify/) |
| [Play with Dusk](https://zestier-breeze-ui.vercel.app/docs/#dusk) · [Compare](https://zestier-breeze-ui.vercel.app/docs/compare/#dusk) | [Play with Meadow](https://zestier-breeze-ui.vercel.app/docs/#meadow) · [Compare](https://zestier-breeze-ui.vercel.app/docs/compare/#meadow) | [Play with Aqua](https://zestier-breeze-ui.vercel.app/docs/#aqua) · [Compare](https://zestier-breeze-ui.vercel.app/docs/compare/#aqua) |

Click a screenshot to open the full app. Try seeking through a song in Dusk, writing a post in Meadow, or selecting a track in Aqua. Playback is simulated. Meadow starts with blank posts to match the original artwork and keeps new posts in memory.

## See how the glass works

In the playground, choose **Background → Optical grid** and increase **Refraction**. Watch the grid lines bend at the edges of a panel. Switch between styles to see how each handles the same background. Turn off **Glass engine** to see the CSS fallback.

The comparison slider puts the original artwork on the left and the running example on the right. Drag the divider or use the arrow keys. Choose **Live demo** to interact with the page, then **Reset** to return to the starting frame.

## Run locally

With Git and Python 3 installed, run the following commands. The compiled engines are included.

```sh
git clone https://github.com/lekandigital/zestier-breeze-ui.git
cd zestier-breeze-ui
python3 -m http.server 8183 --bind 127.0.0.1
```

Open [localhost:8183/docs/](http://localhost:8183/docs/). Use an HTTP server so the browser can load modules, shaders, and fonts.

## Use the components

Copy the [package directory](package/) to your site's root, keeping its subdirectories intact. Load the core stylesheet first, then the style you want. This example uses Meadow's CSS fallback.

```html
<link rel="stylesheet" href="/package/zestier-breeze.css">
<link rel="stylesheet" href="/package/styles/meadow.css">

<main class="zb-app zb-stage" data-zb-style="meadow"
      style="min-height: 24rem; background: linear-gradient(140deg, #269deb, #c7f197)">
  <section class="zb-panel zb-stack" style="padding: 2rem">
    <h2 class="zb-heading">Field notes</h2>
    <button class="zb-button zb-button--primary" style="padding: .6em 1.5em">
      New post
    </button>
  </section>
</main>
```

Set custom properties on the style root to adjust a component family. The six shared tokens are `--zb-scale`, `--zb-radius`, `--zb-blur`, `--zb-refraction`, `--zb-accent`, and `--zb-tint`.

```css
[data-zb-style="meadow"] {
  --zb-radius: 18px;
  --zb-blur: 12px;
  --zb-accent: #0876de;
}
```

See the [glass engine guide](https://zestier-breeze-ui.vercel.app/docs/#engine) to add WebGL to your own layout. The [token references](docs/tokens/) explain where the defaults came from.

## Embed a full example

Serve [examples/](examples/) and [package/](package/) together on the same origin as your page. The playground uses this same API. The preset keeps the original layout dimensions and scales the entire page to fit its container.

```html
<div id="demo" data-zb-preset="aqua"></div>
<script type="module">
  import { mountPreset } from '/package/presets/index.js'

  const demo = mountPreset(document.querySelector('#demo'), {
    src: '/examples/spotify/'
  })
  await demo.ready
</script>
```

Pair `dusk` with [music-player](examples/music-player/), `meadow` with [twitter](examples/twitter/), or `aqua` with [spotify](examples/spotify/). Call `await demo.update({ blur: 12 })` to change a setting and `demo.destroy()` when removing the example.

## Visual verification

These presets adapt the highest-scoring GPT-6.3 Astra prompt 1 builds from the [original experiments](https://github.com/lekandigital/zestier-breeze). The tests compare the default standalone pages and playground embeds against those winning renders. The artwork score measures a different comparison, the mean absolute RGB difference from the inspiration on a 0–255 scale. Lower is closer.

| Preset | CSS viewport | Pixel ratio | Artwork score | Changed pixels vs. winning render |
| --- | --- | ---: | ---: | ---: |
| Dusk | 1920 × 1080 | 2 | 1.2507 | 0 |
| Meadow | 1535 × 1024 | 1 | 1.6482 | 0 |
| Aqua | 1184 × 875 | 2 | 4.6762 | 0 |

These measurements use Chrome 149 on Linux with NVIDIA Vulkan. Rendering can vary with the device, viewport, browser, and settings. On the Mac, Aqua and the [unchanged winning page](https://github.com/lekandigital/zestier-breeze/tree/3b61c4a5d7f011eadcc5a8a3526eaf239d5ad342/experiments/spotify-style/results/codex-gpt-6.3-astra-prompt1-01a26d5b/page) also matched pixel for pixel. Both scored 4.79 against the artwork there.

## Development

Keep the local server running. Install Node.js, npm, and Chrome, then run `npm ci` and `npm test` in a second terminal. Override the server with `DOCS_URL` if needed.

| Command | Purpose |
| --- | --- |
| `npm test` | Check copied snippets, controls, shared backgrounds, fallback rendering, and the comparison slider at phone and desktop sizes. |
| `npm run build` | Rebuild the checked-in Dusk and Meadow engines after editing their sources. |
| `npm run test:reference` | Verify exact RGB hashes on the reference GPU setup. |
| `npm pack ./package` | Create a toolkit archive without the docs, reference artwork, or examples. |

## License

The toolkit code uses the [MIT license](LICENSE). Bundled fonts have [individual licenses](package/fonts/). The original artwork, lyrics, brand marks, and other third-party media shown in the examples and screenshots belong to their respective owners and are excluded from the toolkit license.
