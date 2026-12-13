// Zestier Breeze · meadow glass engine. MIT, Copyright (c) 2026 lekandigital
//
//   <script src="…/engines/meadow/meadow.js"></script>  → ZestierBreeze.engines.meadow.mount
//   import {mount} from '…/engines/meadow/meadow.mjs'
//   const zb = mount(root, {background, scene})   // background: img | video | canvas | null
//   await zb.ready; zb.setBackground(source); zb.invalidate(); zb.destroy()
//   zb.status: 'active' | 'css' ; zb.reason ; zb.scene: 'none' | 'on' | 'off' ; zb.sceneReason
//
// The engine finds the glass elements by class inside root, reads their boxes, used corner
// radii and --zb-* tokens (per element), and draws the glass on a canvas behind the DOM:
// the background, then one pass per glass level (panels, cards, controls, accents), each
// sampling the composite below it and a frosted copy of it. Text, icons and controls stay DOM.
// A scene (an example's fitted background and records) may take over the drawing while its
// own match() says the page is the one it was fitted to; otherwise the general material runs.
// The engine's programs are keyed 'zb-meadow/…' in the shared runtime; a scene must use other keys.
const ROW = 12;          // texels per element record, see glass.glsl
const CAPACITY = 192;    // elements per frame
// selector, kind (glass.glsl element()), level (pass)
const KINDS = [
  ['.zb-panel', 0, 0],
  ['.zb-card--raised', 2, 2],
  ['.zb-card', 1, 1],
  ['.zb-well', 3, 3],
  ['.zb-button--glass.zb-button--primary, .zb-nav-item[aria-current="page"]', 5, 2],
  ['.zb-search, .zb-pill, .zb-icon-button--glass, .zb-avatar:not(.zb-avatar--initial), .zb-badge, .zb-button--glass', 4, 2],
  ['.zb-bubble', 6, 3],
  ['.zb-sparkle', 7, 3],
  ['.zb-sheet', 8, 3]
];
const SELECTOR = KINDS.map(k => k[0]).join(',');

const MEDIA = `precision highp float;
uniform sampler2D uMedia;uniform vec2 uSize,uCrop;uniform float uHas;uniform vec3 uFill;out vec4 frag;
void main(){vec2 uv=gl_FragCoord.xy/uSize;vec3 c=uFill;
 if(uHas>.5){vec4 t=texture(uMedia,(uv-.5)*uCrop+.5);c=mix(uFill,t.rgb,t.a);}
 frag=vec4(c,1.);}`;
// Separable Gaussian, two taps per texture read (linear filtering).
const BLUR = `precision highp float;
uniform sampler2D uSrc;uniform vec2 uSize,uStep;uniform float uSigma;out vec4 frag;
void main(){vec2 uv=gl_FragCoord.xy/uSize;vec3 s=texture(uSrc,uv).rgb;float w=1.;
 int n=int(min(ceil(3.*uSigma),96.));float k=-.5/(uSigma*uSigma);
 for(int i=1;i<=96;i+=2){if(i>n)break;
  float a=exp(k*float(i*i)),b=exp(k*float((i+1)*(i+1))),o=float(i)+b/(a+b);
  s+=(a+b)*(texture(uSrc,uv+uStep*o).rgb+texture(uSrc,uv-uStep*o).rgb);w+=2.*(a+b);}
 frag=vec4(s/w,1.);}`;
// Fine film grain over the finished glass (the winner's live accents pass).
const OUTPUT = `precision highp float;
uniform sampler2D uSrc;uniform vec2 uSize,uView;uniform float uGrain;out vec4 frag;
float noise2(vec2 p){vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z)-.5;}
float grainAt(vec2 p){return noise2(p)*1.34+noise2(floor(p*.5))*.82+noise2(floor(p*.25))*.54;}
float fog(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(noise2(i),noise2(i+vec2(1.,0.)),f.x),mix(noise2(i+vec2(0.,1.)),noise2(i+vec2(1.,1.)),f.x),f.y);}
float vapor(vec2 p){return 1.48*fog(p/19.)+.92*fog(p/9.4)+.68*fog(p/4.2)+.23*fog(p/2.6);}
void main(){vec2 uv=gl_FragCoord.xy/uSize;vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)*uView/uSize;
 vec3 c=texture(uSrc,uv).rgb;if(uGrain>0.)c+=uGrain*(1.03*grainAt(p)+.89*vapor(p))/255.;frag=vec4(c,1.);}`;

const num = (cs, name, fallback) => {
  const v = numbers(cs.getPropertyValue(name));
  return v === null ? fallback : v;
};
const list = (cs, name, n, fallback) => {
  let v = numbers(cs.getPropertyValue(name));
  if (v === null) return fallback;
  if (!Array.isArray(v)) v = [v];
  return Array.from({length: n}, (_, i) => v[i] ?? fallback[i] ?? 0);
};
// A colour token: a CSS colour, or three numbers in display RGB 0..1.
const rgb = (cs, name, fallback) => {
  const text = cs.getPropertyValue(name).trim();
  if (!text) return fallback;
  const v = numbers(text);
  if (Array.isArray(v) && v.length >= 3) return v.slice(0, 3);
  return colour(text, [...fallback, 1]).slice(0, 3);
};
// Used corner radii (TL, TR, BL, BR) in CSS px of the element's own layout, after clamping.
function cornerRadii(el, cs) {
  const w = el.offsetWidth, h = el.offsetHeight;
  const r = ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map(k => parseFloat(cs['border' + k + 'Radius']) || 0);
  const f = Math.min(1, w / (r[0] + r[1] || 1), w / (r[2] + r[3] || 1), h / (r[0] + r[2] || 1), h / (r[1] + r[3] || 1));
  return r.map(v => v * f);
}

function mount(root, {engine = true, background = null, scene = null} = {}) {
  const api = {status: 'starting', reason: '', scene: scene ? 'off' : 'none', sceneReason: '', frames: 0, gpu: ''};
  const canvas = document.createElement('canvas');
  canvas.className = 'zb-engine';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block',
    zIndex: '-1', pointerEvents: 'none'});
  if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
  root.prepend(canvas);

  function fallback(reason) {
    api.status = 'css';
    api.reason = reason;
    root.dataset.zbEngine = 'css';
    canvas.remove();
    api.ready = Promise.resolve(api);
    api.setBackground = () => {};
    api.invalidate = api.destroy = () => {};
    return api;
  }
  if (!engine) return fallback('Disabled');
  let rt;
  try { rt = createRuntime(canvas); } catch (error) { return fallback(error.message); }
  api.gpu = rt.gpu;

  const base = rt.target(), ping = rt.target(), pong = rt.target(), frost = rt.target(), half = rt.target();
  const table = rt.table(new Float32Array(CAPACITY * ROW * 4 + 18 * 8 * 4));
  let glass = null, bevelRows = [], fitted = null, path = '';
  let source = background, media = null, mediaSource = null, upload = false;
  let raf = 0, destroyed = false, sizeDirty = true, lastSize = '';

  function setBackground(next) {
    if (next !== source) { source = next; mediaSource = null; }
    upload = true;
    invalidate();
  }
  function invalidate() {
    if (!raf && !destroyed) raf = requestAnimationFrame(paint);
  }
  function available(el) {
    if (!el) return false;
    if (el.localName === 'video') return el.readyState >= 2 && el.videoWidth > 0;
    if (el.localName === 'img') return el.complete && el.naturalWidth > 0;
    return el.width > 0 && el.height > 0;
  }
  function mediaSize(el) {
    return el.localName === 'video' ? [el.videoWidth, el.videoHeight] :
      el.localName === 'img' ? [el.naturalWidth, el.naturalHeight] : [el.width, el.height];
  }
  // Video frames: redraw on every presented frame while the video is the background.
  let videoTicket = 0, videoEl = null;
  function trackVideo() {
    if (videoEl && videoEl !== source) {
      if (videoEl.cancelVideoFrameCallback) videoEl.cancelVideoFrameCallback(videoTicket);
      videoEl = null;
    }
    if (videoEl || source?.localName !== 'video') return;
    videoEl = source;
    const tick = () => {
      if (videoEl !== source || destroyed) return;
      upload = true;
      invalidate();
      videoTicket = videoEl.requestVideoFrameCallback ? videoEl.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
    };
    tick();
  }

  // Element records, in pass order.
  function measure(view) {
    const out = [];
    const origin = root.getBoundingClientRect();
    const ox = origin.left + root.clientLeft, oy = origin.top + root.clientTop;
    for (const el of root.querySelectorAll(SELECTOR)) {
      const r = el.getBoundingClientRect();
      if (r.width < .5 || r.height < .5) continue;
      if (r.right < ox || r.bottom < oy || r.left > ox + view[0] || r.top > oy + view[1]) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[hidden]')) continue;
      const [, kind, level] = KINDS.find(([s]) => el.matches(s));
      const zoom = el.offsetWidth ? r.width / el.offsetWidth : 1;
      const scale = num(cs, '--zb-scale', 1);
      const u = zoom * scale;
      const px = v => v / (scale || 1);   // a token length (px at this scale) in element units
      const blur = num(cs, '--zb-blur', 10) / 10;
      const tint = colour(cs.getPropertyValue('--zb-tint'), [0, 0, 0, 0]);
      const accent = colour(cs.getPropertyValue('--zb-accent'), [8 / 255, 118 / 255, 222 / 255, 1]);
      const sheen = list(cs, '--zb-meadow-glass-sheen', 5, [0, .5, 0, 1, 1]);
      out.push({level, sigma: num(cs, '--zb-meadow-glass-frost', 0) * blur * zoom, values: [
        r.left - ox, r.top - oy, r.right - ox, r.bottom - oy,
        ...cornerRadii(el, cs).map(v => v * zoom),
        kind, u, num(cs, '--zb-refraction', 1), num(cs, '--zb-meadow-glass-bevel', 0),
        px(num(cs, '--zb-meadow-glass-depth', 6)), num(cs, '--zb-meadow-glass-haze', .9), num(cs, '--zb-meadow-glass-milk', .2), px(num(cs, '--zb-meadow-glass-rim', 5)),
        ...rgb(cs, '--zb-meadow-glass-light', [.8, .9, 1]), num(cs, '--zb-meadow-glass-milk', .2),
        tint[0], tint[1], tint[2], tint[3],
        accent[0], accent[1], accent[2], 0,
        ...rgb(cs, '--zb-meadow-ink', [.005, .125, .29]), 0,
        ...rgb(cs, '--zb-meadow-glass-shadow', [.08, .47, .8]), 0,
        sheen[0], sheen[1], sheen[2], sheen[3],
        sheen[4], 0, 0, 0
      ]});
    }
    out.sort((a, b) => a.level - b.level);   // stable: DOM order within a level
    return out.slice(0, CAPACITY);
  }

  function sizeCanvas(w, h, dpr) {
    const limit = rt.maxTexture, ratio = Math.min(dpr, limit / w, limit / h);
    const cw = Math.max(1, Math.round(w * ratio)), ch = Math.max(1, Math.round(h * ratio));
    rt.setSize(cw, ch);
    for (const t of [base, ping, pong, frost, half]) t.setSize(cw, ch);
    return [cw, ch];
  }
  function blur(src, sigma, size) {
    rt.draw(half, 'zb-meadow/blur', BLUR, {uSrc: src, uSize: size, uStep: [1 / size[0], 0], uSigma: sigma});
    rt.draw(frost, 'zb-meadow/blur', BLUR, {uSrc: half, uSize: size, uStep: [0, 1 / size[1]], uSigma: sigma});
  }
  function paintGeneric(view, dpr) {
    const size = sizeCanvas(view[0], view[1], dpr), scale = size[0] / view[0];
    const els = measure(view);
    const values = new Float32Array(table.width * table.height * 4);
    els.forEach((e, i) => values.set(e.values, i * ROW * 4));
    const bevel = els.length * ROW;
    values.set(bevelRows, bevel * 4);
    table.update(values);
    // Background, cover-fitted to the canvas.
    const cs = getComputedStyle(root);
    const fill = rgb(cs, '--zb-meadow-backdrop', [7 / 255, 57 / 255, 101 / 255]);
    let has = 0, crop = [1, 1];
    if (available(source)) {
      if (mediaSource !== source) { media?.dispose(); media = rt.media(source); mediaSource = source; upload = false; }
      else if (upload) media.upload();
      upload = false;
      const [mw, mh] = mediaSize(source), aspect = (size[0] / size[1]) / (mw / mh);
      crop = [Math.min(1, aspect), Math.min(1, 1 / aspect)];
      has = 1;
    }
    rt.draw(base, 'zb-meadow/media', MEDIA, {uMedia: has ? media : null, uSize: size, uCrop: crop, uHas: has, uFill: fill});
    let cur = base, next = ping;
    for (let i = 0; i < els.length;) {
      let j = i + 1;
      while (j < els.length && els[j].level === els[i].level && Math.abs(els[j].sigma - els[i].sigma) < 1e-3) j++;
      const sigma = els[i].sigma * scale;
      if (sigma > .05) blur(cur, sigma, size);
      rt.draw(next, 'zb-meadow/glass', () => glass, {uSrc: cur, uSoft: sigma > .05 ? frost : cur, uParams: table,
        uSize: size, uView: view, uFirst: i, uLast: j, uBevel: bevel});
      cur = next;
      next = cur === ping ? pong : ping;
      i = j;
    }
    rt.draw(null, 'zb-meadow/output', OUTPUT, {uSrc: cur, uSize: size, uView: view, uGrain: num(cs, '--zb-meadow-grain', 1)});
  }

  function paint() {
    raf = 0;
    if (destroyed || api.status === 'css' || !glass) return;
    const view = [root.clientWidth || 1, root.clientHeight || 1], dpr = window.devicePixelRatio || 1;
    const key = view.join('x') + '@' + dpr;
    if (key !== lastSize) { lastSize = key; sizeDirty = true; }
    trackVideo();
    let use = false;
    if (scene) {
      const m = scene.match({root, background: source});
      api.scene = m.ok ? 'on' : 'off';
      api.sceneReason = m.reason || '';
      use = m.ok;
      if (root.dataset.zbScene !== api.scene) root.dataset.zbScene = api.scene;   // [data-zb-scene="on"] .zb-scene-drawn
    }
    try {
      if (use) {
        fitted ??= scene.create(rt);
        if (sizeDirty || path !== 'scene' || fitted.dirty) fitted.fit(view[0], view[1], dpr);
        fitted.paint(null);
        path = 'scene';
      } else {
        paintGeneric(view, dpr);
        path = 'general';
      }
    } catch (error) {
      console.error(error);
      fallback('Rendering failed: ' + error.message);
      return;
    }
    sizeDirty = false;
    api.frames++;
  }

  const resize = new ResizeObserver(() => { sizeDirty = true; invalidate(); });
  resize.observe(root);
  const mutations = new MutationObserver(invalidate);
  mutations.observe(root, {subtree: true, childList: true, attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'aria-current', 'aria-selected', 'aria-expanded', 'aria-pressed', 'data-zb-style', 'open']});
  const onScroll = () => invalidate();
  root.addEventListener('scroll', onScroll, {capture: true, passive: true});
  window.addEventListener('resize', onScroll);
  let density = null;
  function watchDensity() {
    density = matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    density.addEventListener('change', () => { sizeDirty = true; watchDensity(); invalidate(); }, {once: true});
  }
  watchDensity();
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    fallback('WebGL context lost');
  });

  api.setBackground = setBackground;
  api.invalidate = invalidate;
  api.destroy = () => {
    destroyed = true;
    cancelAnimationFrame(raf);
    resize.disconnect();
    mutations.disconnect();
    root.removeEventListener('scroll', onScroll, {capture: true});
    window.removeEventListener('resize', onScroll);
    rt.dispose();
    canvas.remove();
    delete root.dataset.zbEngine;
    delete root.dataset.zbScene;
  };
  glass = SHADERS.glass;
  bevelRows = BEVEL.flat();
  api.status = 'active';
  root.dataset.zbEngine = 'active';
  api.ready = new Promise(resolve => requestAnimationFrame(() => { paint(); resolve(api); }));
  return api;
}
