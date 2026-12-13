// Presets keep the app's native coordinate system, including its text metrics.
// Only the outer frame scales. Pages and their artwork are supplied by the host.
export const presets = {
  dusk:   {title:'Dusk', width:1920, height:1080, radius:39, blur:41, accent:'#31e2f1'},
  meadow: {title:'Meadow', width:1535, height:1024, radius:22, blur:10, accent:'#0876de'},
  aqua:   {title:'Aqua', width:1184, height:875, radius:22, blur:8, accent:'#5ad71f'}
}
export function defaults(name) {
  const {radius, blur, accent} = presets[name]
  return {scale:1, radius, blur, accent, refraction:1, tint:'transparent', engine:true}
}

export const engineEnabled = () => new URLSearchParams(location.search).get('engine') !== 'off'
function cssWallpaper(root, image) {
  const backdrop = root.querySelector('.zb-backdrop')
  if (backdrop) backdrop.src = image.src
  else root.style.background = 'center / cover url("' + image.src + '")'
}
export function presetReady() {
  const root = document.querySelector('.zb-app[data-zb-style]')
  if (window.zb.status === 'css') cssWallpaper(root, window.zbWallpaper)
  document.documentElement.dataset.ready = 'true'
  window.frameElement?.dispatchEvent(new Event('zb-ready'))
}

export function mountPreset(host, {src, ...options}) {
  const name = host.dataset.zbPreset
  const {width, height, title} = presets[name]
  const initial = defaults(name)
  const settings = {...initial, ...options}
  const url = new URL(src, document.baseURI)
  if (url.origin !== location.origin) throw Error('Presets require a same-origin page.')
  if (!settings.engine) url.searchParams.set('engine','off')
  const frame = document.createElement('iframe')
  frame.title = title
  frame.src = url.href
  Object.assign(frame.style, {display:'block', position:'absolute', border:'0', left:'0', top:'0',
    width:width+'px', height:height+'px', maxWidth:'none', transformOrigin:'0 0', colorScheme:'light'})
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative'
  host.style.overflow = 'hidden'
  host.style.aspectRatio = width+' / '+height
  function resize() {
    const w = host.clientWidth, h = host.clientHeight
    const s = Math.min(w/width,h/height)*settings.scale
    frame.style.transform = 'translate('+(w-width*s)/2+'px,'+(h-height*s)/2+'px) scale('+s+')'
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  let win, root, stopped = false, wallpaper, revision = 0
  async function update(changes) {
    Object.assign(settings, changes)
    resize()
    if (!root || stopped) return
    for (const key of ['radius','blur','accent','refraction','tint']) {
      const value = settings[key]
      const token = '--zb-'+key
      if (value === initial[key]) root.style.removeProperty(token)
      else if (key==='radius' || key==='blur')
        root.style.setProperty(token, name==='meadow' ? value+'px' : 'calc('+value+' * var(--zb-u))')
      else root.style.setProperty(token, value)
    }
    win.zb.invalidate()
    if (settings.background === wallpaper) return
    const id = ++revision
    wallpaper = settings.background
    let image = win.zbWallpaper
    if (wallpaper) {
      image = new win.Image()
      image.src = new URL(wallpaper, document.baseURI).href
      await image.decode()
    }
    if (stopped || id !== revision) return
    if (win.zb.status === 'css') cssWallpaper(root, image)
    else await win.zb.setBackground(image)
  }
  let timer
  const ready = new Promise((resolve, reject) => {
    timer = setTimeout(()=>reject(Error(title+' did not start')),45000)
    frame.addEventListener('zb-ready', () => {
      clearTimeout(timer)
      win = frame.contentWindow
      root = win.document.querySelector('.zb-app[data-zb-style="'+name+'"]')
      if (!root) return reject(Error('Unexpected preset page'))
      update({}).then(()=>resolve(win.zb),reject)
    }, {once:true})
  })
  host.replaceChildren(frame)
  resize()
  return {frame, ready, update, destroy() {
    stopped = true
    clearTimeout(timer)
    observer.disconnect()
    frame.remove()
  }}
}
