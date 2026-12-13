import {bind} from './actions.js'
import {init, highlight, symbol} from './manual.js'
const $ = s => document.querySelector(s)
const form = $('#inspector'), fields = form.elements
const preview = $('#preview')
const backgrounds = {
  dusk:'../examples/music-player/assets/background.png',
  meadow:'../examples/twitter/scene/aero-bg.png',
  aqua:'../examples/spotify/scene/background.jpeg', grid:'grid.svg'
}
const ranges = [
  ['scale','Size',.72,1.1,.01], ['radius','Radius',0,74,1],
  ['blur','Blur',0,90,1], ['refraction','Refraction',0,6,.1]
]
$('#ranges').innerHTML = ranges.map(([name,label,min,max,step]) =>
  '<label>'+label+'<output></output><input class="zb-slider" type="range" name="'+name+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')

let current, selected = 'HTML', revision = 0, mountId = 0
const states = {}
function settings() {
  const root = current.root
  const defaults = getComputedStyle(root)
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.fillStyle = defaults.getPropertyValue('--zb-accent')
  ctx.fillRect(0,0,1,1)
  const rgb = ctx.getImageData(0,0,1,1).data
  return {
    scale:1, radius:parseFloat(defaults.getPropertyValue('--zb-radius')),
    blur:parseFloat(defaults.getPropertyValue('--zb-blur')),refraction:1,
    accent:'#'+Array.from(rgb.slice(0,3),n=>n.toString(16).padStart(2,'0')).join(''),
    tint:'transparent',background:'default',engine:true
  }
}
function restore() {
  for (const [key,val] of Object.entries(states[current.name])) {
    if (key === 'background') $('#background').value = val
    else if (key === 'engine') fields.engine.checked = val
    else fields[key].value = val
  }
  apply()
}
function apply() {
  if (!current) return
  const {root,name,defaults} = current
  const state = states[name]
  for (const [key] of ranges) {
    const input = fields[key], v = input.valueAsNumber
    state[key] = v
    input.style.setProperty('--zb-fill',(v-input.min)/(input.max-input.min)*100+'%')
    input.previousElementSibling.textContent = key==='scale'?Math.round(v*100)+'%':key==='refraction'?v.toFixed(1)+'×':v+'px'
  }
  state.accent = fields.accent.value
  state.tint = fields.tint.value
  state.engine = fields.engine.checked
  state.background = $('#background').value
  fields.accent.parentElement.style.setProperty('--swatch',state.accent)
  fields.accent.nextElementSibling.textContent = state.accent.toUpperCase()
  const w = root.clientWidth, h = root.clientHeight
  const base = name==='dusk'?Math.min(w/805,h/900):Math.min(w/(w<=550?510:745),h/(name==='meadow'?565:545))
  const scale = +(base*state.scale).toFixed(4)
  const css = {scale}
  for (const key of ['radius','blur','refraction','accent','tint']) {
    if (state[key] === defaults[key]) root.style.removeProperty('--zb-'+key)
    else if (key==='radius'||key==='blur')
      css[key] = name==='meadow'?state[key]+'px':'calc('+state[key]+' * var(--zb-u))'
    else css[key] = state[key]
  }
  for (const [k,v] of Object.entries(css)) root.style.setProperty('--zb-'+k,v)
  current.properties = css
  current.engine?.invalidate()
  source()
}
function source() {
  if (!current) return
  const {name,html,properties} = current
  const state = states[name]
  const url = backgrounds[state.background==='default'?name:state.background]
  const lines = [
    '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<link rel="stylesheet" href="../package/zestier-breeze.css">',
    '<link rel="stylesheet" href="../package/styles/'+name+'.css">','',
    '<div class="zb-app zb-stage" data-zb-style="'+name+'">',
    ...html.split('\n').map(s=>'  '+s),'</div>'
  ]
  const css = ['.zb-stage[data-zb-style="'+name+'"] {','  height: '+current.root.clientHeight+'px;',
    '  background-image: url("'+url+'");',
    ...Object.entries(properties).map(([k,v])=>'  --zb-'+k+': '+v+';'),'}']
  const js = ['const root = document.querySelector(\'.zb-stage[data-zb-style="'+name+'"]\')']
  if (name==='aqua') js.push("import {hydrate} from '../package/icons/icons.js'",'hydrate(root)')
  if (state.engine) js.push("import {mount} from '../package/engines/"+name+"/index.js'",
    'const background = new Image()', "background.src = '"+url+"'",'await background.decode()',
    'const glass = mount(root, {background})','await glass.ready')
  else js.push('// The CSS fallback works without a glass engine.')
  js.push('',"// Optional sample behavior, including local interactions.",
    "import {bind} from './actions.js'", "const dispose = bind(root, '"+name+"')")
  highlight($('#source code'),({HTML:lines,CSS:css,JavaScript:js})[selected].join('\n'))
}
async function renderGlass() {
  const id = ++mountId, demo = current
  const {root,name} = demo
  const state = states[name]
  const background = new Image()
  background.src = backgrounds[state.background==='default'?name:state.background]
  root.style.backgroundImage = 'url("'+background.src+'")'
  $('#status').textContent = ''
  if (!state.engine) {
    demo.engine?.destroy()
    demo.engine = null
    delete root.dataset.zbEngine
    return
  }
  const [module] = await Promise.all([import('../package/engines/'+name+'/index.js'),background.decode(),
    ...Array.from(root.querySelectorAll('img'),el=>el.decode().catch(()=>{}))])
  if (id!==mountId || demo!==current) return
  if (demo.engine) await demo.engine.setBackground(background)
  else {
    demo.engine = module.mount(root,{background})
    await demo.engine.ready
  }
  if (id===mountId && demo===current && demo.engine?.status!=='active') {
    $('#status').textContent='WebGL unavailable. Using CSS.'
    console.warn(demo.engine?.reason)
  }
}
async function show(name) {
  const id = ++revision
  const html = (await (await fetch('demos/'+name+'.html')).text()).trim()
  if (id!==revision) return
  current?.dispose()
  current?.engine?.destroy()
  const root = document.createElement('div')
  root.className='zb-app zb-stage'
  root.dataset.zbStyle = name
  root.innerHTML = html
  preview.replaceChildren(root)
  current = {name,root,html,dispose:bind(root,name)}
  current.defaults = settings()
  states[name] ||= {...current.defaults}
  document.querySelectorAll('[data-style]').forEach(el=>el.ariaPressed=String(el.dataset.style===name))
  restore()
  await renderGlass()
}
$('#styles').onclick = e => {
  const tab = e.target.closest('button')
  if (!tab) return
  if (location.hash==='#'+tab.dataset.style) return
  location.hash=tab.dataset.style
}
function route() {
  const hash = location.hash.slice(1)
  if (['dusk','meadow','aqua'].includes(hash)) {
    if (current?.name!==hash) show(hash)
    if (!document.querySelector('.expanded')) window.scrollTo(0,0)
  } else if (!current) show('dusk')
}
window.addEventListener('hashchange',route)
form.oninput = e => {
  apply()
  if (e.target===fields.engine) renderGlass()
}
form.onreset = e => {
  e.preventDefault()
  states[current.name] = {...current.defaults}
  restore()
  renderGlass()
}
$('#background').onchange = () => {apply();renderGlass()}
new ResizeObserver(apply).observe(preview)
function expand() {
  const active = $('.studio').classList.toggle('expanded')
  $('#expand').ariaLabel = $('#expand').title = active?'Exit expanded preview':'Expand preview'
  $('#expand').innerHTML = symbol(active?'close':'expand')
  for(const el of document.querySelectorAll('.top,#rail,#manual,#source,.bottom')) el.inert = active
}
$('#expand').onclick = expand
window.addEventListener('keydown',e=>{if(e.key==='Escape' && $('.expanded'))expand()})
for (const btn of document.querySelectorAll('[data-code]')) {
  btn.ariaPressed = String(btn.dataset.code===selected)
  btn.onclick = () => {
    selected = btn.dataset.code
    document.querySelectorAll('[data-code]').forEach(b=>b.ariaPressed=String(b===btn))
    $('#source pre').scrollTop = 0
    source()
  }
}
init()
route()
