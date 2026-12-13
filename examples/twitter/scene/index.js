// Twitter-style example · scene layer (not part of the package).
// Everything here is fitted to the one original picture at its one size: the supplied wallpaper
// and its grading (wall, meadow, bend, breeze, sun, extend), the fitted glass passes and their
// records (materials.json, highlights.json, frost.json) and the registration of those records to
// the page's zb- elements (registration.js). The meadow engine hands drawing to this layer only
// while match() holds; otherwise it draws the general material from the package.
import {createFitted, materialTable} from './fitted.js';
import {register, measure, PANES, LENSES, BUBBLES, TOLERANCE} from './registration.js';
import {numbers, colour} from '../../../package/engines/meadow/meadow.mjs';

const HERE = new URL('./', import.meta.url);
const W = 1535, H = 1024;
const SHADERS = ('common lighting bevel landscape meadow wall bend breeze extend glass panels rails corners pills small ' +
  'controls search sun polish accents overlay').split(' ');
// Fitted frost of the three blurred passes (Gaussian kernel amount, sigma = 3 x amount artboard px).
// --zb-blur scales them (10px = as fitted).
export const FROST = {panel: .83, card: 1, control: .8};
// The knobs this layer cannot follow. Any other value hands drawing back to the general material.
const KNOBS = {scale: 1, refraction: 1, accent: '#0876de'};
// The selected navigation lens: fitted centre for the Home button (top 122 in the artboard).
const SELECTED = {top: 122, y: 146.14351};
// Fitted centres of the three original feed avatars (rows 0..2).
const AVATARS = [323.94, 457.52, 627.38];

async function text(file) {
  const r = await fetch(new URL(file, HERE));
  if (!r.ok) throw Error('Cannot load ' + file);
  return r.text();
}
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= TOLERANCE);

// root: the zb-app element; its #art holds the registered zb- elements.
export async function loadScene(root, {pass = null} = {}) {
  const art = root.querySelector('#art');
  const wallpaper = new Image();
  wallpaper.src = new URL('aero-bg.png', HERE).href;
  const [S, tables] = await Promise.all([
    Promise.all(SHADERS.map(async k => [k, await text(k + '.glsl')])).then(Object.fromEntries),
    Promise.all(['materials.json', 'highlights.json', 'frost.json'].map(text)),
    wallpaper.decode()
  ]);
  const geometry = {selectedY: SELECTED.y, avatars: AVATARS.slice(), sheets: new Float32Array(32),
    radii: new Float32Array(8), sheetCount: 0, hasMenu: false};
  let fit = null, table = null, boxes = null;

  // The page element each fitted record is registered to (default #g-<name>).
  const ELEMENT = {tile: '#feature', search: '#search', gear: '#settings', dot: '#notify', down: '#more-topics',
    audience: '#audience', submit: '#post', home: 'nav .zb-nav-item', post: '#compose'};
  const elements = () => {
    const id = k => art.querySelector(ELEMENT[k] || '#g-' + k);
    const out = Object.fromEntries([...Object.keys(PANES), ...Object.keys(LENSES)].map(k => [k, id(k)]));
    out.bubbles = [...art.querySelectorAll('.zb-bubble')];
    return out;
  };
  // Register once; afterwards every element must stay where it was registered.
  function registration() {
    const els = elements();
    if (!fit) {
      fit = register(art, els);
      if (!fit.ok) { const reason = fit.reason; fit = null; return reason; }
      const [materials, highlights, frost] = tables.map(t => JSON.parse(t));
      fit.patch({materials});
      table = materialTable(Object.assign({}, materials, highlights, frost));
      geometry.glass = fit.uniforms;
      boxes = [...Object.keys(PANES), ...Object.keys(LENSES)].map(k => [els[k], measure(els[k], art)])
        .concat(els.bubbles.map(el => [el, measure(el, art)]));
      return '';
    }
    for (const [el, box] of boxes) if (!el.isConnected || !near(measure(el, art), box)) return 'an element moved';
    return '';
  }
  function knobs() {
    const cs = getComputedStyle(root), n = k => numbers(cs.getPropertyValue(k));
    if ((n('--zb-scale') ?? 1) !== KNOBS.scale) return '--zb-scale';
    if ((n('--zb-refraction') ?? 1) !== KNOBS.refraction) return '--zb-refraction';
    const a = colour(cs.getPropertyValue('--zb-accent')), b = colour(KNOBS.accent);
    if (a.some((v, i) => Math.abs(v - b[i]) > 1e-3)) return '--zb-accent';
    if (colour(cs.getPropertyValue('--zb-tint'), [0, 0, 0, 0])[3] > 0) return '--zb-tint';
    return '';
  }
  // The renderer draws the artboard scaled to fit the canvas and centred.
  function placement() {
    const a = art.getBoundingClientRect(), v = root.getBoundingClientRect();
    const w = root.clientWidth, h = root.clientHeight, s = Math.min(w / W, h / H);
    if (Math.abs(a.width - W * s) > .5 || Math.abs(a.height - H * s) > .5) return 'artboard size';
    if (Math.abs(a.left - v.left - root.clientLeft - (w - W * s) / 2) > .5 ||
        Math.abs(a.top - v.top - root.clientTop - (h - H * s) / 2) > .5) return 'artboard position';
    return '';
  }
  // Live geometry: the selected navigation lens, the original avatars and the HTML sheets.
  function live() {
    const current = art.querySelector('nav [aria-current="page"]');
    geometry.selectedY = current ? SELECTED.y + measure(current, art)[1] - SELECTED.top : -1;
    const feed = art.querySelector('#feed');
    for (let i = 0; i < 3; i++) {
      const el = feed?.querySelector('[data-row="' + i + '"]');
      let y = -500;
      if (el) {
        const b = measure(el, art), c = (b[1] + b[3]) / 2;
        // Layout snaps the button to 1/64 px; keep the fitted centre while it is in place.
        y = Math.abs(c - AVATARS[i]) < 1 / 32 ? AVATARS[i] : c;
        if (!(y > 239 && y < 1033)) y = -500;
      }
      geometry.avatars[i] = y;
    }
    const boxes = [];
    if (feed) for (const node of feed.querySelectorAll('.zb-row--card,.zb-sheet')) {
      const published = node.classList.contains('zb-row--card');
      const y = 271 + node.offsetTop - feed.scrollTop;
      if (y > 1002) break;
      if (y + node.offsetHeight < 271) continue;
      boxes.push(published ? [404, y + 6, 1088, y + node.offsetHeight - 1, 19] : [416, y, 1076, y + node.offsetHeight, 16]);
      if (boxes.length >= 7) break;
    }
    const popup = root.querySelector('#popup');
    if (popup) {
      const a = art.getBoundingClientRect(), s = a.width / W, b = popup.getBoundingClientRect();
      boxes.push([(b.left - a.left) / s, (b.top - a.top) / s, (b.right - a.left) / s, (b.bottom - a.top) / s, 21 / s]);
    }
    geometry.sheetCount = boxes.length;
    geometry.hasMenu = !!popup;
    boxes.forEach((box, i) => {
      for (let k = 0; k < 4; k++) geometry.sheets[4 * i + k] = box[k];
      geometry.radii[i] = box[4];
    });
  }

  return {
    name: 'twitter',
    wallpaper,
    match({background}) {
      if (background && background !== wallpaper) return {ok: false, reason: 'background is not the scene wallpaper'};
      const reason = knobs() || placement() || registration();
      if (reason) return {ok: false, reason};
      live();
      return {ok: true, reason: ''};
    },
    create(rt) {
      const token = k => numbers(getComputedStyle(root).getPropertyValue(k));
      const frost = {};
      for (const [k, v] of Object.entries(FROST))
        Object.defineProperty(frost, k, {get: () => v * ((token('--zb-blur') ?? 10) / 10)});
      const material = {get ink() { return token('--zb-meadow-ink') ?? [.005, .125, .29]; }, frost};
      return createFitted(rt, S, table, wallpaper, geometry, {pass, material});
    }
  };
}
