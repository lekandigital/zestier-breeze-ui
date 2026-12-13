import {presetReady, engineEnabled} from '../../package/presets/index.js'
// Twitter-style example: app wiring. The glass comes from the meadow engine; the page's own
// background (wallpaper, its grading and the records fitted to it) is the optional scene layer.
// ?scene=off runs the engine's general material on the plain wallpaper; ?engine=off shows the
// package's CSS-only glass.
import {mount} from '../../package/engines/meadow/meadow.mjs';
import {installBackgrounds} from './backgrounds.js';
import {initUI} from './ui.js';

const W = 1535, H = 1024;
const root = document.querySelector('main');
const art = root.querySelector('#art');
const params = new URLSearchParams(location.search);
const pass = params.get('pass');

// Layout: the artboard keeps its design size, scaled to fit the window and centred.
function place() {
  const w = root.clientWidth || 1, h = root.clientHeight || 1, s = Math.min(w / W, h / H);
  art.style.transform = `translate(${(w - W * s) / 2}px,${(h - H * s) / 2}px) scale(${s})`;
}
place();
new ResizeObserver(place).observe(root);

function fail(error) {
  window.failure = error.stack || String(error);
  console.error(window.failure);
}
async function start() {
  let scene = null, wall;
  if (params.get('scene') !== 'off') {
    scene = await (await import('../../package/presets/meadow/index.js')).loadScene(root, {pass, url:new URL('scene/aero-bg.png',import.meta.url)});
    wall = scene.wallpaper;
  } else {
    wall = new Image();
    wall.src = new URL('scene/aero-bg.png', import.meta.url).href;
    await wall.decode();
  }
  window.zbWallpaper = wall;
  // Build the interface first: the scene registers its records to the interface's controls.
  let zb = null;
  const background = installBackgrounds(source => zb?.setBackground(source || wall), fail);
  if (!pass) await initUI({background});
  else art.hidden = true;
  zb = window.zb = mount(root, {engine:engineEnabled(), background: wall, scene});
  await zb.ready;
  if (engineEnabled() && zb.status !== 'active') console.warn('meadow engine: ' + zb.reason);
  await document.fonts.ready;
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  window.ready = {gpu: zb.gpu, engine: zb.status, scene: zb.scene, dpr: devicePixelRatio, pass: pass || 'complete',
    get frames() { return zb.frames; }};
}
start().then(presetReady).catch(fail);
