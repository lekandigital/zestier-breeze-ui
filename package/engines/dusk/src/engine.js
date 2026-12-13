// Zestier Breeze · dusk glass engine.
// Derived from the GPT-6.3 Astra music player (winners/music-player, src/renderer.js), which scored
// 1.25 on the box. The maths is unchanged; geometry now comes from zb- elements and values from tokens.
//
//   import {mount} from './dusk.js'
//   const zb = mount(document.querySelector('.zb-app'), {background: img})
//   await zb.ready
//
// Elements it draws (inside the root):
//   .zb-panel             front glass pane (first one)          optional .zb-well inside = recessed list area
//   .zb-panel--rear       rear glass pane, seen through the front pane's edge; optional .zb-well inside
//   .zb-cover             album sleeve; its <img> is the artwork
//   .zb-progress          playback rail; set --zb-value (0..1) on it
//   .zb-transport         capsule of [data-zb-icon] buttons: shuffle previous play next repeat
//   .zb-icon-button--lens round lens button, [data-zb-icon="mic"]
// Pressed state comes from aria-pressed. A hidden rear pane is not drawn.


const ICONS = ['shuffle', 'previous', 'play', 'next', 'repeat', 'mic']
// Glyph centres relative to the transport centre, in design units (2 per CSS px at --zb-scale 1),
// measured by the winner. The microphone glyph sits slightly off its lens centre.
const GLYPH_OFFSETS = [-386.5, -214.5, -.5, 206.5, 386.5]
const MIC_GLYPH = [-.4, .4]
const DEFAULT_ACCENT = '#31e2f1'   // the default --zb-accent; other accents turn the cyan glass by their hue difference

function num(style, name, fallback) {
  const v = parseFloat(style.getPropertyValue(name))
  return Number.isFinite(v) ? v : fallback
}
function list(style, name, fallback) {
  const v = style.getPropertyValue(name).trim()
  if (!v) return fallback
  const out = v.split(/[\s,]+/).map(parseFloat)
  return out.every(Number.isFinite) ? out : fallback
}
function colour(style, name) {
  const v = style.getPropertyValue(name).trim()
  if (!v) return null
  const ctx = colour.ctx ||= document.createElement('canvas').getContext('2d', {willReadFrequently: true})
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = '#0000'
  ctx.fillStyle = v
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255, a / 255]
}
function hue([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  if (!d) return 0
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return (h * 60 + 360) % 360
}
function radii(style) {
  return ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius']
    .map(k => parseFloat(style.getPropertyValue(k)) || 0)
}
function visible(el) {
  return !!el && (el.checkVisibility ? el.checkVisibility({visibilityProperty: true}) : el.offsetParent !== null)
}
function loadImage(src) {
  const img = new Image()
  img.decoding = 'async'
  img.src = src
  return img.decode().then(() => img)
}
function size(img) {
  return img instanceof HTMLVideoElement ? [img.videoWidth, img.videoHeight]
    : img instanceof HTMLImageElement ? [img.naturalWidth, img.naturalHeight] : [img.width, img.height]
}

function mount(root, {engine = true, background = null, scene = null, glyphs = GLYPHS} = {}) {
  const canvas = document.createElement('canvas')
  canvas.className = 'zb-engine'
  canvas.setAttribute('aria-hidden', 'true')
  if (getComputedStyle(root).position === 'static') root.style.position = 'relative'
  root.prepend(canvas)
  const api = {status: 'starting', reason: '', frames: 0}
  const gl = engine && canvas.getContext('webgl2', {alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'})
  if (!gl) return fallback('WebGL 2 is not available.')

  let glyphImg = null
  const glyphLoad = loadImage(glyphs).then(img => { glyphImg = img; if (api.status === 'active' && !lost) { upload(glyph, img); ctrlKey = ''; schedule() } },
    () => { api.reason = 'Glyph atlas unavailable.' })
  let targets = {}, passes, source, sourceTex, art, artImg, glyph, fp16, sourceWidth, sourceHeight
  let lastTurn = 0, lost = false, geomKey = '', ctrlKey = '', blurDirty = true, refresh = false, raf = 0, destroyed = false
  let hover = 0, down = 0, railHover = false, video = null, frameTicket = 0, videoFrame = false
  const sceneGlsl = scene?.glsl || null

  function fallback(reason) {
    api.status = 'css'; api.reason = reason
    root.dataset.zbEngine = 'css'
    canvas.remove()
    api.ready = Promise.resolve(api)
    api.setBackground = async () => {}
    api.invalidate = api.destroy = () => {}
    return api
  }
  function shader(type, code) {
    const obj = gl.createShader(type)
    gl.shaderSource(obj, code); gl.compileShader(obj)
    if (!gl.getShaderParameter(obj, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj))
    return obj
  }
  function makePass(registered, ...names) {
    const prg = gl.createProgram()
    const vs = shader(gl.VERTEX_SHADER, SHADERS.vertex)
    const parts = registered ? ['base',...names].map(n => scene.shaders[n]) : ['base', 'backdrop', ...names].map(n => n === 'backdrop' && sceneGlsl ? sceneGlsl : SHADERS[n])
    const fs = shader(gl.FRAGMENT_SHADER, parts.join('\n'))
    gl.attachShader(prg, vs); gl.attachShader(prg, fs); gl.linkProgram(prg)
    gl.deleteShader(vs); gl.deleteShader(fs)
    if (!gl.getProgramParameter(prg, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prg))
    const loc = {}
    for (let i = 0; i < gl.getProgramParameter(prg, gl.ACTIVE_UNIFORMS); i++) {
      const {name} = gl.getActiveUniform(prg, i)
      loc[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prg, name)
    }
    return function pass(output, uniforms, textures) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, output?.fb || null)
      gl.viewport(0, 0, output?.w || canvas.width, output?.h || canvas.height)
      gl.useProgram(prg)
      for (const [key, val] of Object.entries(uniforms)) {
        if (!loc[key]) continue
        if (typeof val === 'number') gl.uniform1f(loc[key], val)
        else if (val.length > 4) gl.uniform2fv(loc[key], val)   // vec2 arrays
        else gl['uniform' + val.length + 'fv'](loc[key], val)
      }
      let i = 0
      for (const [key, t] of Object.entries(textures)) {
        if (!loc[key]) continue
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t)
        gl.uniform1i(loc[key], i++)
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
  function texture(mirror = false) {
    const t = gl.createTexture(), T = gl.TEXTURE_2D
    gl.bindTexture(T, t)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, k, mirror ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE)
    return t
  }
  function upload(t, img) {
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
  }
  function install(img) {
    const [w, h] = size(img), max = gl.getParameter(gl.MAX_TEXTURE_SIZE)
    if (!w || !h) throw Error('Media has no frame.')
    if (w > max || h > max) throw Error('The dimensions exceed the GPU texture limit.')
    if (lost) throw Error('GPU unavailable.')
    const t = texture()
    try {
      upload(t, img)
      const error = gl.getError()
      if (error !== gl.NO_ERROR) throw Error('Texture upload failed: ' + error)
    } catch (e) { gl.deleteTexture(t); throw e }
    if (sourceTex) gl.deleteTexture(sourceTex)
    sourceTex = t; source = img; sourceWidth = w; sourceHeight = h
    blurDirty = true
  }
  function target(name, w, h, mirror) {
    const old = targets[name]
    if (old && old.w === w && old.h === h) return old
    if (old) { gl.deleteTexture(old.tex); gl.deleteFramebuffer(old.fb) }
    const tex = texture(mirror), fb = gl.createFramebuffer(), T = gl.TEXTURE_2D
    gl.texImage2D(T, 0, fp16 ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, fp16 ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, tex, 0)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete blur buffer')
    blurDirty = true
    return targets[name] = {tex, fb, w, h}
  }
  function filter(a, b, rect, sigma, rear, uniforms, inputs) {
    const dx = rect[2] / a.w, dy = rect[3] / a.h
    passes.reduce(a, {...uniforms, uFootprint: Math.max(dx, dy), uRegion: rect, uSampleSize: [dx, dy], uRear: rear}, inputs)
    passes.blur(b, {uSigma: sigma / dx, uStep: [1 / a.w, 0]}, {uInput: a.tex})
    passes.blur(a, {uSigma: sigma / dy, uStep: [0, 1 / a.h]}, {uInput: b.tex})
  }

  // Everything the shaders need, read from the page.
  function read() {
    const rs = getComputedStyle(root)
    const R = root.getBoundingClientRect()
    const panels = [...root.querySelectorAll('.zb-panel')].filter(visible)
    // Scale and zoom come from the glass itself, so a transformed artboard inside the root works.
    const ref = panels[0] || [...root.querySelectorAll('.zb-cover,.zb-transport,.zb-progress')].find(visible) || root
    const refStyle = ref === root ? rs : getComputedStyle(ref)
    const k = num(refStyle, '--zb-scale', 1) || 1
    const zoom = ref.getBoundingClientRect().width / (parseFloat(refStyle.width) || ref.offsetWidth || 1) || 1
    const U = 2 / (k * zoom)                  // design units per CSS px of the window
    const dpr = window.devicePixelRatio || 1
    const box = el => { const r = el.getBoundingClientRect(); return [(r.left - R.left) * U, (r.top - R.top) * U, (r.right - R.left) * U, (r.bottom - R.top) * U] }
    // Length tokens already include --zb-scale; design units do not (one unit is k/2 CSS px).
    const len = (style, name, fallback) => num(style, name, fallback * k) * 2 / k
    const px = v => v * 2 / k
    const front = panels.find(p => !p.classList.contains('zb-panel--rear'))
    const rear = panels.find(p => p.classList.contains('zb-panel--rear'))
    const frontStyle = front ? getComputedStyle(front) : refStyle
    const u = {}
    u.uFootprint = U / dpr
    u.uExtent = [R.width * U, R.height * U]
    u.size = [R.width, R.height]
    u.pnLip = len(frontStyle, '--zb-dusk-lip', 1.9375)
    u.uBend = num(rs, '--zb-refraction', 1)
    u.uFrontT = num(frontStyle, '--zb-dusk-transmission', .702)
    u.uTint = list(rs, '--zb-dusk-finish', [.38, .03, -.13])
    u.uTintColor = colour(rs, '--zb-tint') || [0, 0, 0, 0]
    u.uShadow = [num(frontStyle, '--zb-dusk-shadow-strength', .57), len(frontStyle, '--zb-dusk-shadow-blur', 22.3),
      len(frontStyle, '--zb-dusk-shadow-drop', 5.25), num(frontStyle, '--zb-dusk-contact-strength', .16)]
    u.uContact = [len(frontStyle, '--zb-dusk-contact-blur', 3.45), len(frontStyle, '--zb-dusk-contact-drop', 6.3)]
    u.uOverlapMirror = num(rs, '--zb-dusk-overlap-mirror', 1)
    u.sigmaFront = len(frontStyle, '--zb-blur', 41)
    const zero = [-1e5, -1e5, -1e5 + 1, -1e5 + 1]
    u.pnBody = front ? box(front) : zero
    u.uBodyR = front ? len(frontStyle, '--zb-radius', 39) : 1
    const listWell = front?.querySelector('.zb-well')
    u.pnList = visible(listWell) ? box(listWell) : zero
    u.uListR = visible(listWell) ? px(radii(getComputedStyle(listWell))[0]) : 1
    u.uHasWing = rear ? 1 : 0
    if (rear) {
      const st = getComputedStyle(rear)
      u.pnWing = box(rear)
      u.uWingR = len(st, '--zb-radius', 39)
      u.uRearT = num(st, '--zb-dusk-rear-transmission', .778)
      u.uRearHaze = num(st, '--zb-dusk-rear-haze', .57)
      u.uRearSoft = num(st, '--zb-dusk-rear-soften', .133)
      u.sigmaRear = len(st, '--zb-blur', 41) * num(st, '--zb-dusk-rear-blur', 87 / 82)
      const pad = len(st, '--zb-dusk-rear-reach', 10)
      u.uWingRect = [u.pnWing[0] - pad, u.pnWing[1], u.pnWing[2] - u.pnWing[0] + pad, u.pnWing[3] - u.pnWing[1]]
      const well = rear.querySelector('.zb-well')
      u.pnLyrics = visible(well) ? box(well) : zero
      u.uLyricsR = visible(well) ? radii(getComputedStyle(well)).map(px) : [1, 1, 1, 1]
    } else {
      u.pnWing = zero; u.uWingR = 1; u.uRearT = u.uRearHaze = u.uRearSoft = 0; u.uWingRect = [0, 0, 1, 1]
      u.pnLyrics = zero; u.uLyricsR = [1, 1, 1, 1]; u.sigmaRear = 0
    }
    const sleeve = [...root.querySelectorAll('.zb-cover')].find(visible)
    const img = sleeve?.querySelector('img')
    u.uHasSleeve = sleeve && img?.complete && img.naturalWidth ? 1 : 0
    if (u.uHasSleeve) {
      u.pnSleeve = box(sleeve)
      u.uSleeveR = len(getComputedStyle(sleeve), '--zb-radius', 39)
      const a = box(img)
      u.uArt = [a[0], a[1], a[2] - a[0], a[3] - a[1]]
      u.artImg = img
    } else { u.pnSleeve = zero; u.uSleeveR = 1; u.uArt = [0, 0, 1, 1] }
    // Bounds of everything the panes and their shadows can touch.
    const shapes = [front && u.pnBody, rear && u.pnWing].filter(Boolean)
    u.uGlassBounds = shapes.length ? [
      Math.min(...shapes.map(s => s[0])) - 335, Math.min(...shapes.map(s => s[1])) - 301,
      Math.max(...shapes.map(s => s[2])) + 195.5, Math.max(...shapes.map(s => s[3])) + 261.25] : [0, 0, 0, 0]
    // Rail
    const rail = [...root.querySelectorAll('.zb-progress')].find(visible)
    if (rail) {
      const b = box(rail), st = getComputedStyle(rail)
      u.uRailBox = [b[0], .5 * (b[1] + b[3]), b[2] - b[0]]
      u.uRailR = [len(st, '--zb-dusk-rail-radius', 3.9), len(st, '--zb-dusk-rail-grow', .725)]
      u.railValue = Math.max(0, Math.min(1, num(st, '--zb-value', 0)))
      u.railActive = railHover || rail.dataset.zbActive === 'true' ? 1 : 0
    } else { u.uRailBox = [0, 0, 0]; u.uRailR = [0, 0]; u.railValue = 0; u.railActive = 0 }
    // Transport and lens
    const transport = [...root.querySelectorAll('.zb-transport')].find(visible)
    const lens = [...root.querySelectorAll('.zb-icon-button--lens')].find(visible)
    const pressed = name => {
      const b = root.querySelector(`[data-zb-icon="${name}"]`)
      return b && b.getAttribute('aria-pressed') === 'true' ? 1 : 0
    }
    if (transport) {
      const b = box(transport), st = getComputedStyle(transport)
      u.ctCenter = [.5 * (b[0] + b[2]), .5 * (b[1] + b[3])]
      u.ctOuter = [.5 * (b[2] - b[0]), .5 * (b[3] - b[1])]
      u.ctMiddle = list(st, '--zb-dusk-transport-middle', [156 * k, 39 * k]).map(px)
      u.ctRadii = list(st, '--zb-dusk-transport-radii', [23.325 * k, 23.44 * k]).map(px)
      u.discR = len(st, '--zb-dusk-transport-disc', 62.4)
    } else { u.ctCenter = [-1e5, -1e5]; u.ctOuter = [1, 1]; u.ctMiddle = [1, 1]; u.ctRadii = [1, 1]; u.discR = 1 }
    if (lens) {
      const b = box(lens)
      u.ctMic = [.5 * (b[0] + b[2]), .5 * (b[1] + b[3])]
      u.micR = .5 * (b[2] - b[0])
      u.ctHasMic = 1
    } else { u.ctMic = [-1e5, -1e5]; u.micR = 1; u.ctHasMic = 0 }
    u.ctSizes = [u.discR, u.micR]
    const g = []
    // Glyphs keep their measured places as the transport and lens change size.
    for (const off of GLYPH_OFFSETS) g.push(u.ctCenter[0] + off * u.ctOuter[0] / 479.68, u.ctCenter[1])
    g.push(u.ctMic[0] + MIC_GLYPH[0] * u.micR / 93.6, u.ctMic[1] + MIC_GLYPH[1] * u.micR / 93.6)
    u.ctGlyphCenters = g
    u.uControl = [pressed('play'), pressed('shuffle'), pressed('repeat'), lens ? pressed('mic') : 1]
    const accent = colour(rs, '--zb-accent')
    const turn = accent && accent[3] > 0 ? ((hue(accent) - hue(colour({getPropertyValue: () => DEFAULT_ACCENT}, '')) + 540) % 360) - 180 : 0
    u.uAccentTurn = Math.abs(turn) < .5 ? 0 : turn
    u.dpr = dpr
    return u
  }

  let specialized, general
  function programs(registered) {
    const pass = (...names) => makePass(registered, ...names)
    return {reduce:pass('panels','reduce'),blur:pass('blur'),surface:pass('panels','surface'),screen:pass('controls','screen')}
  }
  function prepare() {
    gl.disable(gl.DITHER)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    fp16 = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float')
    specialized = null; general = programs(false); passes = general
    art = texture(); artImg = null
    glyph = texture()
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    if (glyphImg) upload(glyph, glyphImg)
    targets = {}
    install(source || background || blank())
  }
  function blank() {
    const c = document.createElement('canvas'); c.width = c.height = 2
    const x = c.getContext('2d'); x.fillStyle = '#0b1b22'; x.fillRect(0, 0, 2, 2)
    return c
  }

  function draw() {
    raf = 0
    if (lost || destroyed) return
    const u = read()
    const dpr = u.dpr, w = Math.round(u.size[0] * dpr), h = Math.round(u.size[1] * dpr)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; blurDirty = true }
    if (u.uAccentTurn !== lastTurn) {
      lastTurn = u.uAccentTurn
      if (lastTurn) { root.style.setProperty('--zb-dusk-accent-turn', lastTurn + 'deg'); root.dataset.zbAccentTurn = '' }
      else { root.style.removeProperty('--zb-dusk-accent-turn'); delete root.dataset.zbAccentTurn }
    }
    if (u.artImg && u.artImg !== artImg) { upload(art, u.artImg); artImg = u.artImg; blurDirty = true }
    if (refresh && source) {
      const [sw, sh] = size(source)
      if (sw && sh) { if (sw !== sourceWidth || sh !== sourceHeight) install(source); else upload(sourceTex, source); blurDirty = true }
      refresh = false
    }
    const registered = !!(scene?.shaders && scene.matches(u))
    passes = registered ? (specialized ??= programs(true)) : general
    api.scene = registered
    if (registered) {
      u.uWingRect = [2280,445.75,994.5,1310.5]
      if (Math.abs(u.sigmaRear-87)<.001) u.sigmaRear=87
    }
    const gk = JSON.stringify([registered, u.uExtent, u.pnBody, u.pnWing, u.pnList, u.pnLyrics, u.pnSleeve, u.uArt, u.uBodyR, u.uWingR, u.uListR, u.uLyricsR, u.uSleeveR,
      u.pnLip, u.uBend, u.uFrontT, u.uRearT, u.uRearHaze, u.uRearSoft, u.uShadow, u.uContact, u.uTint, u.uTintColor, u.sigmaFront, u.sigmaRear, u.uHasWing, u.uHasSleeve, u.uOverlapMirror])
    const ck = JSON.stringify([u.uControl, u.railValue, u.railActive, hover, down, u.ctCenter, u.ctOuter, u.ctMic, u.uRailBox, u.uAccentTurn])
    const viewDirty = gk !== geomKey
    if (viewDirty) blurDirty = true
    if (!blurDirty && ck === ctrlKey) return
    geomKey = gk; ctrlKey = ck
    const s = Math.max(u.uExtent[0] / sourceWidth, u.uExtent[1] / sourceHeight)
    const uni = {...u, uCover: [s * sourceWidth, s * sourceHeight], uOriginal: +(!!scene && source === scene.background),
      uRail: [u.railValue, u.railActive], uHover: [hover, down]}
    const wingRect = u.uWingRect, region = registered ? [1920-u.uExtent[0]/2,1080-u.uExtent[1]/2,...u.uExtent] : [0,0,...u.uExtent]
    const a = target('wingA', Math.ceil(wingRect[2] / 8), Math.ceil(wingRect[3] / 8), true)
    const b = target('wingB', Math.ceil(wingRect[2] / 8), Math.ceil(wingRect[3] / 8), true)
    const c = target('mainA', Math.ceil(region[2] / 8), Math.ceil(region[3] / 8), false)
    const d = target('mainB', Math.ceil(region[2] / 8), Math.ceil(region[3] / 8), false)
    const surface = target('surface', w, h, false)
    const tex = {uSource: sourceTex, uWing: a.tex, uMain: c.tex, uAlbum: art, uGlyph: glyph}
    if (blurDirty) {
      if (u.uHasWing) filter(a, b, wingRect, u.sigmaRear, 0, uni, {...tex, uWing: sourceTex, uMain: sourceTex})
      filter(c, d, region, u.sigmaFront, 1, uni, {...tex, uMain: sourceTex})
      passes.surface(surface, uni, tex)
    }
    passes.screen(null, uni, {...tex, uSurface: surface.tex})
    blurDirty = false
    api.frames++
  }
  function schedule() { if (!raf && !destroyed) raf = requestAnimationFrame(draw) }

  // Watch everything that can change the picture.
  const mo = new MutationObserver(schedule)
  mo.observe(root, {attributes: true, childList: true, subtree: true, characterData: false})
  const ro = new ResizeObserver(schedule)
  ro.observe(root)
  addEventListener('resize', schedule)
  root.addEventListener('scroll', schedule, true)
  const iconIndex = el => { const b = el.closest?.('[data-zb-icon]'); return b && root.contains(b) ? ICONS.indexOf(b.dataset.zbIcon) + 1 : 0 }
  root.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') { const i = iconIndex(e.target); if (i !== hover) { hover = i; schedule() } }
    const r = e.target.closest?.('.zb-progress'); if (!!r !== railHover) { railHover = !!r; schedule() } })
  root.addEventListener('pointerleave', () => { hover = 0; railHover = false; schedule() })
  root.addEventListener('pointerdown', e => { if (e.button === 0) { down = iconIndex(e.target); schedule() } })
  root.addEventListener('keydown', e => { if (['Enter', ' '].includes(e.key)) { const i = iconIndex(e.target); if (i) { down = i; schedule() } } })
  for (const kind of ['pointerup', 'pointercancel', 'blur', 'keyup']) addEventListener(kind, () => { if (down) { down = 0; schedule() } })
  document.fonts?.ready.then(schedule)
  function watchVideo() {
    if (video?.requestVideoFrameCallback) frameTicket = video.requestVideoFrameCallback(() => { refresh = true; schedule(); watchVideo() })
    else if (video) { const tick = () => { if (video) { refresh = true; schedule(); requestAnimationFrame(tick) } }; requestAnimationFrame(tick) }
  }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true })
  canvas.addEventListener('webglcontextrestored', () => { lost = false; sourceTex = null; prepare(); geomKey = ''; schedule() })

  try {
    prepare()
  } catch (e) { return fallback(e.message) }
  root.dataset.zbEngine = 'active'
  api.status = 'active'
  api.renderer = (() => { try { return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) } catch { return '' } })()
  api.setBackground = async el => {
    if (video && frameTicket) video.cancelVideoFrameCallback?.(frameTicket)
    video = el instanceof HTMLVideoElement ? el : null
    install(el || background || blank())
    if (video) watchVideo()
    if (el instanceof HTMLCanvasElement) refresh = true
    schedule()
  }
  api.invalidate = (media = false) => { if (media) refresh = true; schedule() }
  api.destroy = () => {
    destroyed = true; mo.disconnect(); ro.disconnect(); cancelAnimationFrame(raf)
    removeEventListener('resize', schedule)
    canvas.remove(); delete root.dataset.zbEngine
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  api.ready = Promise.all([document.fonts?.ready, glyphLoad]).then(() => new Promise(r => requestAnimationFrame(() => { draw(); r(api) })))
  schedule()
  return api
}
