// Zestier Breeze · aqua glass engine.
// Derived from the GPT-6.3 Astra Spotify-style page (winners/spotify, src/glass.js + optics.glsl +
// player.glsl), which scored 4.6762 on the box. The maths is the winner's; geometry now comes from
// zb- elements and the values from --zb-aqua-* tokens.
//
//   import {mount} from './engines/aqua/index.js'
//   const zb = mount(document.querySelector('.zb-app'), {background: img, scene})
//   await zb.ready
//   zb.setBackground(source); zb.invalidate(); zb.destroy(); zb.status; zb.reason
//
// Elements it draws (inside the root, visible ones only):
//   .zb-window                         window frame rim
//   .zb-pill, .zb-search               glass capsules (z-index, then document order)
//   .zb-nav-item[aria-current=page]    selected capsule
//   .zb-panel (.zb-panel--frosted)     large panes
//   .zb-well (.zb-well--deep)          recessed areas
//   .zb-row[aria-current=true]         selected row, clipped to its scroller (.zb-list)
//   .zb-scrollbar                      scroll track
//   .zb-cover                          framed artwork
//   .zb-icon-button--lens / --primary  round lenses (clear / accent)
//   .zb-bar                            bottom bar (first one)
//   .zb-icon-button--disc              ivory disc (first one)
// Scene (optional, from examples/<page>/scene/): {glsl, wallpaper, fit, registration}. It is only used
// while the background is the scene's wallpaper and every fitted box and the DPR match.
import CORE from './aqua.glsl.js'

const VS = '#version 300 es\nprecision highp float;in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}'
const HOOKS = {
  scnFrame: 'vec3 scnFrame(vec2 p,vec3 c){return c;}',
  scnPanelBlur: 'float scnPanelBlur(int i,vec2 p){return 0.;}',
  scnPanelSide: 'float scnPanelSide(int i,vec2 p){return 0.;}',
  scnPanelLight: 'vec3 scnPanelLight(int i,vec2 p,vec3 light,float y){return light;}',
  scnPanelReflect: 'vec3 scnPanelReflect(int i,vec2 p,vec3 light,float y){return light;}',
  scnPanelRimSide: 'float scnPanelRimSide(int i,vec2 p){return 0.;}',
  scnPanelEdge: 'vec3 scnPanelEdge(int i,vec2 p,vec3 light,float d){return light;}',
  scnPanelLowerRim: 'float scnPanelLowerRim(int i,vec2 p){return 0.;}',
  scnPanelBottom: 'vec3 scnPanelBottom(int i,vec2 p,vec3 light,float d,float y){return light;}',
  scnPanelShoulder: 'vec3 scnPanelShoulder(int i,vec2 p,vec3 light,vec2 n,float d){return light;}',
  scnPillSheen: 'float scnPillSheen(int i,vec2 p){return 0.;}',
  scnPillBody: 'vec3 scnPillBody(int i,vec2 p,vec3 body,float v){return body;}',
  scnPillTopline: 'float scnPillTopline(int i,vec2 p,float v){return 0.;}',
  scnPillTone: 'vec3 scnPillTone(int i,vec2 p,vec3 body){return body;}',
  scnPillAfter: 'vec3 scnPillAfter(int i,vec2 p,vec3 body,float v,float d){return body;}',
  scnWell: 'vec3 scnWell(int i,vec2 p,vec3 b){return b;}',
  scnRowDiffuse: 'vec3 scnRowDiffuse(vec2 p,vec3 b,vec2 n,float d){return b;}',
  scnRowTint: 'vec3 scnRowTint(vec2 p,vec3 b){return b;}',
  scnCoverGlint: 'float scnCoverGlint(vec2 p){return 0.;}',
  scnCoverSpark: 'float scnCoverSpark(vec2 p){return 0.;}',
  scnBarProfile: 'vec2 scnBarProfile(vec2 q,vec2 d){return d;}',
  scnBarCast: 'vec3 scnBarCast(vec2 q,vec3 c){return c;}',
  scnBarReveal: 'float scnBarReveal(vec2 q){return 0.;}',
  scnBarDepth: 'vec3 scnBarDepth(vec2 q,vec3 c){return c;}',
  scnBarLight: 'vec3 scnBarLight(vec2 q,vec3 c){return c;}',
  scnCrownTint: 'vec3 scnCrownTint(vec2 q,vec3 tint,vec2 d,float outer){return tint;}',
  scnCrownRes: 'vec3 scnCrownRes(vec2 q,vec3 res,vec2 d){return res;}',
  scnSoleTint: 'vec3 scnSoleTint(vec2 q,vec3 tint,vec2 d,float edge){return tint;}',
  scnSoleRes: 'vec3 scnSoleRes(vec2 q,vec3 res,vec2 d){return res;}',
  scnShell: 'vec3 scnShell(vec2 q,vec3 shell,vec2 d){return shell;}',
  scnBarGlass: 'vec3 scnBarGlass(vec2 q,vec3 c){return c;}',
  scnBarOver: 'vec3 scnBarOver(vec2 q,vec3 c){return c;}',
  scnBarAfter: 'vec3 scnBarAfter(vec2 q,vec3 c){return c;}',
  scnNoise: 'float scnNoise(vec2 p){return 0.;}',
}
const LIMITS = {pill: 10, panel: 3, well: 3, scroll: 3, lens: 6}

// ---- token reading ---------------------------------------------------------------------------
function list(cs, name, fallback) {
  const v = cs.getPropertyValue(name).trim()
  if (!v) return fallback
  const out = v.replace(/calc\(|\)/g, ' ').split(/[\s,]+/).filter(Boolean).map(parseFloat)
  return out.length && out.every(Number.isFinite) ? out : fallback
}
const num = (cs, name, fallback) => list(cs, name, [fallback])[0]
let ctx2d
function colour(cs, name, fallback) {
  const v = cs.getPropertyValue(name).trim()
  if (!v) return fallback
  let m = v.match(/^color\(srgb\s+([-\d.e]+)\s+([-\d.e]+)\s+([-\d.e]+)(?:\s*\/\s*([-\d.e]+%?))?\s*\)$/)
  if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]]
  m = v.match(/^rgba?\(\s*([-\d.e]+)[\s,]+([-\d.e]+)[\s,]+([-\d.e]+)(?:[\s,/]+([-\d.e]+%?))?\s*\)$/)
  if (m) return [m[1] / 255, m[2] / 255, m[3] / 255, m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]]
  if (v === 'transparent') return [0, 0, 0, 0]
  ctx2d ||= document.createElement('canvas').getContext('2d', {willReadFrequently: true})
  ctx2d.clearRect(0, 0, 1, 1); ctx2d.fillStyle = '#0000'; ctx2d.fillStyle = v; ctx2d.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx2d.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255, a / 255]
}
function visible(el) {
  return !!el && el.isConnected && (el.checkVisibility ? el.checkVisibility({visibilityProperty: true}) : el.offsetParent !== null)
}
function sizeOf(el) {
  return el instanceof HTMLVideoElement ? [el.videoWidth, el.videoHeight]
    : el instanceof HTMLImageElement ? [el.naturalWidth, el.naturalHeight] : [el.width, el.height]
}

export function mount(root, options = {}) {
  const {background = null} = options
  let scene = options.scene || null
  const canvas = document.createElement('canvas')
  canvas.className = 'zb-engine'
  canvas.setAttribute('aria-hidden', 'true')
  if (getComputedStyle(root).position === 'static') root.style.position = 'relative'
  root.prepend(canvas)
  const attrs = {alpha: false, antialias: false, depth: true, stencil: false, premultipliedAlpha: true,
    preserveDrawingBuffer: true, powerPreference: 'high-performance'}
  const gl = options.engine !== false && canvas.getContext('webgl2', attrs)
  const zb = {status: 'css', reason: '', canvas, scene: false}
  if (!gl) return fallback('WebGL 2 is not available.')
  function fallback(reason) {
    zb.status = 'css'; zb.reason = reason; root.dataset.zbEngine = 'css'; canvas.remove()
    Object.assign(zb, {ready: Promise.resolve(zb), setBackground: async () => false, invalidate() {}, destroy() {}})
    return zb
  }

  const programs = {}            // 'core' | 'scene' -> {prog, loc}
  let vao = null, lost = false, stream = null, raf = 0, rev = 0, dirty = true, destroyed = false
  let U = 1, dpr = 1, useScene = false

  function shaderSource(withScene) {
    const sceneSrc = withScene && scene?.glsl ? scene.glsl : ''
    const missing = Object.entries(HOOKS).filter(([name]) => !new RegExp('\\b(?:vec2|vec3|float)\\s+' + name + '\\s*\\(').test(sceneSrc))
    return '#version 300 es\n' + CORE + '\n' + sceneSrc + '\n' + missing.map(([, src]) => src).join('\n')
  }
  function compile(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
  function program(name) {
    if (programs[name]) return programs[name]
    const vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, name === 'registered' ? '#version 300 es\n'+scene.fragment : shaderSource(name === 'scene'))
    const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs)
    gl.bindAttribLocation(prog, 0, 'position'); gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) {
      const log = gl.getProgramInfoLog(prog) + gl.getShaderInfoLog(vs) + gl.getShaderInfoLog(fs)
      throw new Error('aqua: glass shader failed to link: ' + log)
    }
    const loc = {}
    for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const {name: u} = gl.getActiveUniform(prog, i)
      loc[u.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, u)
    }
    return programs[name] = {prog, loc}
  }
  function init() {
    for (const k in programs) delete programs[k]
    program('core')
    // the same two triangles as THREE.PlaneGeometry(2,2)
    vao = gl.createVertexArray(); gl.bindVertexArray(vao)
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 1, 0, 1, 1, 0, -1, -1, 0, 1, -1, 0]), gl.STATIC_DRAW)
    const ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 2, 1, 2, 3, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE)
  }

  // ---- textures (same upload as the winner's three.js setup) ------------------------------------
  function makeTexture(el) {
    const video = el instanceof HTMLVideoElement
    return {tex: gl.createTexture(), w: 0, h: 0, storage: !video, el}
  }
  function upload(t) {
    const [w, h] = sizeOf(t.el)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    if (t.storage) {
      if (t.w !== w || t.h !== h) gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.el)
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, t.el)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(gl.TEXTURE_2D)
    t.w = w; t.h = h
  }
  function freeTexture(t) { if (t?.tex && !gl.isContextLost()) gl.deleteTexture(t.tex) }

  // ---- reading the page ------------------------------------------------------------------------
  const rootStyle = () => getComputedStyle(root)
  const all = sel => [...root.querySelectorAll(sel)].filter(visible)
  function measure() {
    // Scale and zoom come from the drawn elements, so a transformed artboard inside the root works.
    const ref = all('.zb-panel,.zb-bar,.zb-pill,.zb-window')[0]
    const R = root.getBoundingClientRect()
    let k = 1, zoom = 1
    if (ref) {
      const cs = getComputedStyle(ref)
      k = parseFloat(cs.getPropertyValue('--zb-scale')) || 1
      zoom = ref.getBoundingClientRect().width / (parseFloat(cs.width) || ref.offsetWidth || 1) || 1
    }
    U = 2 / (k * zoom)                 // design units per CSS px of the window
    dpr = window.devicePixelRatio || 1
    return {R, k}
  }
  function boxOf(el, R) {
    const r = el.getBoundingClientRect()
    return [(r.left - R.left) * U, (r.top - R.top) * U, r.width * U, r.height * U]
  }
  function radiusOf(el, cs, box, k) {
    const v = cs.borderTopLeftRadius
    const r = v.endsWith('%') ? parseFloat(v) / 100 * Math.min(box[2], box[3]) : parseFloat(v) * 2 / k
    return Math.min(r || 0, box[2] / 2, box[3] / 2)
  }
  // Registration offsets from the scene: [dx, dy, dw, dh, radius?] in design units, by selector.
  function register(el, box, r) {
    if (!useScene || !scene?.registration) return [box, r]
    for (const [sel, d] of Object.entries(scene.registration)) if (el.matches(sel)) {
      box = [box[0] + d[0], box[1] + d[1], box[2] + d[2], box[3] + d[3]]
      if (d[4] !== undefined) r = d[4]
      break
    }
    return [box, r]
  }
  function zSorted(els) {
    return els.map((el, i) => ({el, i, z: parseInt(getComputedStyle(el).zIndex) || 0}))
      .sort((a, b) => a.z - b.z || a.i - b.i).map(o => o.el)
  }
  function surface(el, R, k) {
    const cs = getComputedStyle(el)
    const raw = boxOf(el, R)
    const [box, r] = register(el, raw, radiusOf(el, cs, raw, k))
    return {el, cs, box, r}
  }

  // Everything the shader needs, read from the page and its tokens.
  function read() {
    const {R, k} = measure()
    const rs = rootStyle()
    const u = {}
    const W = Math.max(1, Math.round(R.width * dpr)), H = Math.max(1, Math.round(R.height * dpr))
    if (canvas.width !== W) canvas.width = W
    if (canvas.height !== H) canvas.height = H
    u.view = [W, H]; u.px = U / dpr; u.center = [R.width / 2 * U, R.height / 2 * U]
    const blur = num(rs, '--zb-blur', 8 * k) * 2 / k
    u.blurK = blur / 16
    u.refrK = num(rs, '--zb-refraction', 1)
    u.zbTint = colour(rs, '--zb-tint', [0, 0, 0, 0])
    u.accent = colour(rs, '--zb-accent', [.354, .845, .12]).slice(0, 3)
    u.shadowTone = colour(rs, '--zb-aqua-shadow', [.06, .22, .32]).slice(0, 3)
    u.adaptTone = colour(rs, '--zb-aqua-adaptive-shade', [.05, .189, .275]).slice(0, 3)
    u.glossTone = colour(rs, '--zb-aqua-gloss', [.97, 1, 1]).slice(0, 3)
    let any = false

    // window frame
    const frame = all('.zb-window').slice(0, 1).map(el => surface(el, R, k))[0]
    u.frOn = !!frame
    if (frame) {
      any = true; u.frBox = frame.box; u.frR = frame.r
      u.frK = [num(frame.cs, '--zb-aqua-window-rim', .58), num(frame.cs, '--zb-aqua-window-haze', .081),
        num(frame.cs, '--zb-aqua-window-line', .06), num(frame.cs, '--zb-aqua-window-fade', 5)]
    }

    // capsules: free-standing ones first, then those inside panes
    const pills = zSorted(all('.zb-pill,.zb-search,.zb-nav-item[aria-current=page]')).map(el => ({...surface(el, R, k), layer: el.closest('.zb-panel') ? 1 : 0}))
    pills.splice(LIMITS.pill)
    u.piN = pills.length; u.piBox = []; u.piR = []; u.piLayer = []; u.piK = []
    for (const p of pills) {
      any = true
      const c = p.cs, t = colour(c, '--zb-aqua-pill-tint', [.055, .67, .99])
      const sh = list(c, '--zb-aqua-pill-sheen', [.222, .075, .39, .20, 1.08, .30, .045, 12, 0, 0, .86, .17])
      const lift = list(c, '--zb-aqua-pill-lift', [0, 0, 0]), ramp = list(c, '--zb-aqua-pill-ramp', [0, 0, 0])
      u.piBox.push(...p.box); u.piR.push(p.r); u.piLayer.push(p.layer)
      u.piK.push(num(c, '--zb-aqua-pill-shadow', .089), num(c, '--zb-aqua-pill-blur', 5), num(c, '--zb-aqua-pill-tint-amount', .299), num(c, '--zb-aqua-pill-rim', .067),
        t[0], t[1], t[2], num(c, '--zb-aqua-pill-sheen-lift', 0),
        sh[0], sh[1], sh[2], sh[3], sh[4], sh[5], sh[6], sh[7], sh[8], sh[9], sh[10], sh[11],
        lift[0], lift[1], lift[2], num(c, '--zb-aqua-pill-topline', 0),
        ramp[0], ramp[1], ramp[2], num(c, '--zb-aqua-pill-glow', 0))
    }

    // panes
    const panels = all('.zb-panel').map(el => surface(el, R, k)).slice(0, LIMITS.panel)
    u.paN = panels.length; u.paBox = []; u.paR = []; u.paK = []
    for (const p of panels) {
      any = true
      const c = p.cs, L = (n, f) => list(c, n, f)
      const frost = L('--zb-aqua-panel-frost', [0, 0]), ta = L('--zb-aqua-panel-tint-amount', [.012, .04])
      const tint = colour(c, '--zb-aqua-panel-tint', [.1, .67, .95])
      const eg = L('--zb-aqua-panel-edge-gloss', [.029, 7]), warm = L('--zb-aqua-panel-warm', [0, 0, 0])
      const sideLight = L('--zb-aqua-panel-side-light', [.012, .038, .06]), inner = L('--zb-aqua-panel-inner-line', [.19, 0])
      const sideRim = L('--zb-aqua-panel-side-rim', [.19, 2.8, 1.37])
      u.paBox.push(...p.box); u.paR.push(p.r)
      u.paK.push(frost[0], frost[1], ta[0], ta[1],
        tint[0], tint[1], tint[2], num(c, '--zb-aqua-panel-side-gloss', .036),
        eg[0], eg[1], num(c, '--zb-aqua-panel-top-gloss', .31), num(c, '--zb-aqua-panel-top-dim', .74),
        warm[0], warm[1], warm[2], num(c, '--zb-aqua-panel-side-gain', .22),
        sideLight[0], sideLight[1], sideLight[2], num(c, '--zb-aqua-panel-rim', .462),
        inner[0], inner[1], num(c, '--zb-aqua-panel-lower-rim', 0), sideRim[0],
        sideRim[1], sideRim[2], num(c, '--zb-aqua-panel-south-gloss', .145), num(c, '--zb-aqua-panel-south-shade', .082),
        ...L('--zb-aqua-panel-side-light-low', [0, 0, 0]), 0,
        ...L('--zb-aqua-panel-base-line', [0, 0, 0]), 0,
        ...L('--zb-aqua-panel-base-band', [0, 0, 0]), 0,
        ...L('--zb-aqua-panel-south-light', [-.018, .042, .057]), 0)
    }

    // wells
    const wells = all('.zb-well').map(el => ({...surface(el, R, k), deep: el.classList.contains('zb-well--deep')})).slice(0, LIMITS.well)
    u.weN = wells.length; u.weBox = []; u.weR = []; u.weDeep = []; u.weK = []
    for (const w of wells) {
      any = true
      const c = w.cs, ta = list(c, '--zb-aqua-well-tint-amount', [.063, .143]), t = colour(c, '--zb-aqua-well-tint', [.12, .51, .57])
      u.weBox.push(...w.box); u.weR.push(w.r); u.weDeep.push(w.deep ? 1 : 0)
      u.weK.push(num(c, '--zb-aqua-well-clear', w.deep ? .062 : .26), ta[0], ta[1], num(c, '--zb-aqua-well-shade', .039), t[0], t[1], t[2], 0)
    }

    // selected row, clipped to its list
    const rowEl = all('.zb-list>.zb-row:is([aria-current=true],[aria-current=page],:has(>[aria-current=true]))')[0]
    const row = rowEl && {...surface(rowEl, R, k), clip: boxOf(rowEl.closest('.zb-list') || rowEl.parentElement, R)}
    u.roOn = !!row
    if (row) {
      any = true
      u.roBox = row.box; u.roR = row.r; u.roClip = row.clip
      u.roK = [num(row.cs, '--zb-aqua-row-clear', .252), num(row.cs, '--zb-aqua-row-tint-amount', .219), 0, 0]
      u.roTint = colour(row.cs, '--zb-aqua-row-tint', [.008, .29, .587]).slice(0, 3)
    }

    // scroll tracks
    const scrolls = all('.zb-scrollbar').map(el => surface(el, R, k)).slice(0, LIMITS.scroll)
    u.scN = scrolls.length; u.scBox = scrolls.flatMap(s => s.box); u.scR = scrolls.map(s => s.r)
    any ||= scrolls.length > 0

    // cover
    // The glass frame reaches past the artwork by --zb-aqua-cover-bezel (top right bottom left).
    const cover = all('.zb-cover').slice(0, 1).map(el => {
      const cs = getComputedStyle(el), raw = boxOf(el, R), b = list(cs, '--zb-aqua-cover-bezel', [8.4, 9.5, 10.1, 11.7])
      const frame = [raw[0] - b[3], raw[1] - b[0], raw[2] + b[1] + b[3], raw[3] + b[0] + b[2]]
      const [box, r] = register(el, frame, num(cs, '--zb-aqua-cover-radius', 13 * k) * 2 / k)
      return {el, cs, box, r}
    })[0]
    u.coOn = !!cover
    if (cover) {
      any = true
      const c = cover.cs
      u.coBox = cover.box; u.coR = cover.r
      u.coK = [num(c, '--zb-aqua-cover-shadow', .149), num(c, '--zb-aqua-cover-tint-amount', .25), num(c, '--zb-aqua-cover-rim-tint-amount', .68), num(c, '--zb-aqua-cover-refraction', 10)]
      u.coTint = colour(c, '--zb-aqua-cover-tint', [.12, .31, .42]).slice(0, 3)
      u.coTop = colour(c, '--zb-aqua-cover-rim-tint', [.039, .4, .683]).slice(0, 3)
    }

    // lenses
    const lenses = all('.zb-icon-button--lens,.zb-icon-button--primary').map(el => {
        const s = surface(el, R, k)
        return {cs: s.cs, green: el.classList.contains('zb-icon-button--primary'),
          box: [s.box[0] + s.box[2] / 2, s.box[1] + s.box[3] / 2, s.box[2] / 2, s.box[3] / 2]}
      }).slice(0, LIMITS.lens)
    u.leN = lenses.length; u.leBox = []; u.leK = []
    for (const l of lenses) {
      any = true
      const t = colour(l.cs, '--zb-aqua-lens-tint', [.11, .51, .75])
      u.leBox.push(...l.box)
      u.leK.push(l.green ? 1 : 0, num(l.cs, '--zb-aqua-lens-shadow', l.green ? .227 : .087), num(l.cs, '--zb-aqua-lens-tint-amount', .35), 0, t[0], t[1], t[2], 0)
    }

    // bottom bar
    const bar = all('.zb-bar').slice(0, 1).map(el => surface(el, R, k))[0]
    u.baOn = !!bar
    if (bar) {
      any = true
      const c = bar.cs, L = (n, f) => list(c, n, f)
      u.baBox = bar.box; u.baR = bar.r
      u.baIn = L('--zb-aqua-bar-inset', [4.89, 10.03, 8.89, 7.79])
      u.baRi = num(c, '--zb-aqua-bar-inner-radius', 36.73)
      u.baK = [...L('--zb-aqua-bar-shadow', [.154, .552]), 0, 0]
      u.baCast = L('--zb-aqua-bar-band', [.186, .071, .033])
      const tr = L('--zb-aqua-bar-transmission', [.183, .209, .159, .125, .123, .148])
      const sc = L('--zb-aqua-bar-crosstalk', [.047, 0, .036, .003, 0, .071])
      u.baTrTop = tr.slice(0, 3); u.baTrBottom = tr.slice(3, 6); u.baScTop = sc.slice(0, 3); u.baScBottom = sc.slice(3, 6)
      u.baGlint = L('--zb-aqua-bar-glint', [18, 20, 14])
      u.baDepth = [...L('--zb-aqua-bar-depth-tint', [6, 83, 86, -21, -30, -27, 14, 8.5, 25]),
        ...L('--zb-aqua-bar-depth-sky', [74, 69, 63, 14, 5, 29, -22, -8, -30]),
        ...L('--zb-aqua-bar-depth-shade', [-13, -21, -13, 29, 39, 23, -11, -8, 4]),
        ...L('--zb-aqua-bar-depth-bounce', [2, 28, 52, 6, 20, 19, 34, 33, 34])]
      u.baCrown = L('--zb-aqua-bar-crown', [34, 126, 115, 69, 139, 153, 26, 120, 175])
      u.baSole = L('--zb-aqua-bar-sole', [5, 85, 107, 9, 86, 123])
      u.baShell = L('--zb-aqua-bar-shell', [8, 104, 112, 10, 92, 141])
    }

    // ivory disc
    const disc = all('.zb-icon-button--disc').slice(0, 1).map(el => {
      const s = surface(el, R, k)
      return {box: [s.box[0] + s.box[2] / 2, s.box[1] + s.box[3] / 2, s.box[2] / 2, 0]}
    })[0]
    u.diOn = !!disc
    if (disc) { any = true; u.diBox = disc.box }

    u.shown = any
    return u
  }

  // ---- scene switching ---------------------------------------------------------------------------
  function sceneFits() {
    if (!scene || !stream || options.sceneOff) return false
    if (scene.isWallpaper && !scene.isWallpaper(stream.el)) return false
    const fit = scene.fit
    if (!fit) return true
    if (fit.dpr && Math.abs(dpr - fit.dpr) > 1e-6) return false
    const {R} = measure()
    for (const [sel, ref] of Object.entries(fit.boxes || {})) {
      const el = root.querySelector(sel)
      if (!el) return false
      if (!visible(el)) continue
      const b = boxOf(el, R)
      if (b.some((v, i) => Math.abs(v - ref[i]) > (fit.tolerance ?? .5))) return false
    }
    return true
  }

  // ---- drawing -----------------------------------------------------------------------------------
  let u = null
  function setFit(w, h) {
    const zoom = Math.max(u.view[0] / w, u.view[1] / h) * u.px
    u.fit = [w * zoom, h * zoom]; u.frame = [w, h]
  }
  function sync() {
    if (destroyed) return
    useScene = sceneFits()
    zb.scene = useScene
    u = read()
    zb.registered = !!(useScene && scene.fragment && u.refrK===1 && !u.zbTint[3] &&
      Math.abs(u.blurK-1)<.001 && Math.abs(num(rootStyle(),'--zb-radius',0)-44)<.01 &&
      u.accent.every((v,i)=>Math.abs(v-[.354,.845,.12][i])<.001))
    if (root.hasAttribute('data-zb-registered') !== zb.registered) {
      root.toggleAttribute('data-zb-registered',zb.registered)
      if (!zb.registered) u=read()
    }
    if (zb.registered) Object.assign(u,scene.uniforms(root,u))
    if (stream) setFit(stream.w, stream.h)
    dirty = true; schedule()
  }
  function schedule() { if (!raf && stream && !lost && !destroyed) raf = requestAnimationFrame(draw) }
  function setUniform(loc, name, v) {
    const l = loc[name]
    if (!l || v === undefined) return
    if (typeof v === 'boolean') gl.uniform1i(l, v ? 1 : 0)
    else if (typeof v === 'number') {
      if (/N$/.test(name)) gl.uniform1i(l, v); else gl.uniform1f(l, v)
    } else if (!v.length) return
    else if (/^(piBox|paBox|weBox|scBox|leBox|piK|paK|weK|leK)$/.test(name)) gl.uniform4fv(l, v)
    else if (/^(piR|paR|weR|scR|piLayer|weDeep)$/.test(name)) gl.uniform1fv(l, v)
    else if (/^(baDepth|baCrown|baSole|baShell)$/.test(name)) gl.uniform3fv(l, v)
    else gl['uniform' + v.length + 'fv'](l, v)
  }
  function render() {
    const {prog, loc} = program(zb.registered ? 'registered' : useScene ? 'scene' : 'core')
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.useProgram(prog); gl.bindVertexArray(vao)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, stream.texture.tex)
    gl.uniform1i(loc.imageTex, 0)
    gl.uniform1i(loc.adaptive, stream.adaptive ? 1 : 0)
    for (const [name, v] of Object.entries(u)) setUniform(loc, name, v)
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0)
  }
  function draw() {
    raf = 0
    if (!stream || lost || gl.isContextLost() || destroyed) return
    const {el} = stream
    if (devicePixelRatio !== dpr) sync()
    const canvasFeed = el instanceof HTMLCanvasElement
    const movie = el instanceof HTMLVideoElement
    if (canvasFeed || (movie && el.readyState >= 2 && (!el.requestVideoFrameCallback || stream.pending))) {
      const [w, h] = sizeOf(el)
      if (w > 0 && h > 0) {
        if (stream.w !== w || stream.h !== h) {
          stream.w = w; stream.h = h; setFit(w, h)
          freeTexture(stream.texture); stream.texture = makeTexture(el)
        }
        upload(stream.texture); stream.pending = false; dirty = true
      }
    }
    if (dirty) { render(); dirty = false; zb.frames = (zb.frames || 0) + 1 }
    if (canvasFeed || movie && !el.requestVideoFrameCallback) schedule()
  }
  function dispose(old) {
    if (!old) return
    freeTexture(old.texture)
    if (old.onSeek) old.el.removeEventListener('seeked', old.onSeek)
    if (old.el.cancelVideoFrameCallback && old.cb !== undefined) old.el.cancelVideoFrameCallback(old.cb)
    if (old.cleanup) old.cleanup()
  }
  function videoFrame(s) {
    if (!s.el.requestVideoFrameCallback) return
    s.cb = s.el.requestVideoFrameCallback(() => { if (s !== stream) return; s.pending = true; schedule(); videoFrame(s) })
  }
  function waitForVideo(el, signal) {
    if (el.readyState >= 2 && el.videoWidth) return Promise.resolve()
    if (el.error) return Promise.reject(new Error('Video unavailable'))
    return new Promise((resolve, reject) => {
      el.addEventListener('loadeddata', resolve, {once: true, signal})
      el.addEventListener('error', () => reject(new Error('Video unavailable')), {once: true, signal})
      signal.addEventListener('abort', () => reject(new Error('Replaced')), {once: true})
    })
  }
  let restored = null
  const whenRestored = () => restored ??= new Promise(r => canvas.addEventListener('webglcontextrestored', () => { restored = null; r() }, {once: true}))
  let pending
  // Readability mode (darker glass over bright pictures): on for any background the page does not
  // mark as its own (options.adaptive(el) decides; default: not the scene's wallpaper).
  const adaptiveFor = el => options.adaptive ? !!options.adaptive(el) : !(scene?.isWallpaper?.(el))
  async function setBackground(el, cleanup) {
    const token = ++rev
    let tex
    pending?.abort(); pending = new AbortController()
    try {
      if (el instanceof HTMLImageElement) { if (!el.complete || !el.naturalWidth) await el.decode() }
      else if (el instanceof HTMLVideoElement) await waitForVideo(el, pending.signal)
      else if (!(el instanceof HTMLCanvasElement)) throw new TypeError('Supply an image, a canvas or a video')
      const [w, h] = sizeOf(el)
      if (w < 1 || h < 1) throw new Error('Empty source')
      if (token !== rev) { cleanup?.(); return false }
      const probe = document.createElement('canvas'); probe.width = probe.height = 1
      const pctx = probe.getContext('2d'); pctx.drawImage(el, 0, 0, 1, 1); pctx.getImageData(0, 0, 1, 1)
      let src = el
      if (el instanceof HTMLImageElement && (el.width !== w || el.height !== h)) {
        src = document.createElement('canvas'); src.width = w; src.height = h
        src.getContext('2d').drawImage(el, 0, 0, w, h)
      }
      if (lost || gl.isContextLost()) await whenRestored()
      if (token !== rev) { cleanup?.(); return false }
      tex = makeTexture(src); upload(tex)
      if (gl.getError() !== gl.NO_ERROR && !gl.isContextLost()) throw new Error('Unable to upload background')
      const old = stream
      stream = {el, texture: tex, cleanup, w, h, src, adaptive: adaptiveFor(el)}
      root.toggleAttribute('data-zb-adaptive', stream.adaptive)
      if (el instanceof HTMLVideoElement) {
        const media = stream
        media.onSeek = () => { if (media === stream) { media.pending = true; schedule() } }
        el.addEventListener('seeked', media.onSeek); videoFrame(media)
      }
      sync()
      if (raf) { cancelAnimationFrame(raf); raf = 0 }
      draw()
      if (gl.getError() !== gl.NO_ERROR && !gl.isContextLost()) {
        dispose(stream); tex = null; cleanup = null; stream = old
        if (old) sync()
        throw new Error('WebGL drawing error')
      }
      dispose(old)
      return true
    } catch (e) {
      freeTexture(tex); cleanup?.()
      if (token !== rev) return false
      throw e
    }
  }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; if (raf) cancelAnimationFrame(raf); raf = 0 })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false; init()
    if (stream) { const t = makeTexture(stream.src); upload(t); stream.texture = t }
    dirty = true; schedule()
  })
  try { init() } catch (e) { return fallback(e.message) }
  const onResize = () => sync()
  addEventListener('resize', onResize)
  const ro = new ResizeObserver(onResize); ro.observe(root)
  const mo = new MutationObserver(onResize)
  mo.observe(root, {subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-current', 'style', 'data-zb-style']})
  root.addEventListener('scroll', onResize, {capture: true, passive: true})
  function watchDpr() { if (destroyed) return; if (dpr !== devicePixelRatio) sync(); requestAnimationFrame(watchDpr) }
  watchDpr()
  root.dataset.zbEngine = 'active'
  Object.assign(zb, {status: 'active', setBackground, invalidate: sync,
    setScene(s) { scene = s; delete programs.scene; delete programs.registered; sync() },
    destroy() {
      destroyed = true; dispose(stream); stream = null; ro.disconnect(); mo.disconnect()
      removeEventListener('resize', onResize); root.removeEventListener('scroll', onResize, true)
      canvas.remove(); delete root.dataset.zbRegistered; delete root.dataset.zbEngine
    }})
  zb.ready = background ? setBackground(background).then(() => zb) : Promise.resolve(zb)
  return zb
}

// Classic-script access, the same shape as the other engines: ZestierBreeze.engines.aqua.mount(root, {background})
if (typeof window !== 'undefined') ((window.ZestierBreeze ||= {}).engines ||= {}).aqua = {mount}
