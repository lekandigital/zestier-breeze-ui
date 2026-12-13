import {mountPreset, defaults, presets} from '../package/presets/index.js'
import {init, highlight, symbol} from './manual.js'
const $ = s => document.querySelector(s)
const form = $('#inspector'), fields = form.elements
const preview = $('#preview')
const background = $('#background')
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

const paths = {dusk:'music-player',meadow:'twitter',aqua:'spotify'}
let current, selected = 'HTML'
const states = {}
// One background picker spans all tabs. Use the preset's original image
// object for its own wallpaper so its fitted WebGL program stays active.
function wallpaper() {
  return background.value===current.name ? undefined : backgrounds[background.value]
}
function options() {
  const {name} = current
  const state = states[name], initial = defaults(name)
  const changes = Object.fromEntries(Object.keys(initial).filter(k=>state[k]!==initial[k]).map(k=>[k,state[k]]))
  if (wallpaper()) changes.background = wallpaper()
  return changes
}
function restore() {
  for (const [key,val] of Object.entries(states[current.name])) {
    if (key === 'engine') fields.engine.checked = val
    else fields[key].value = val
  }
  apply()
}
function apply() {
  if (!current) return
  const {name} = current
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
  const label = background.selectedOptions[0].text
  $('#wall span').textContent = background.value==='default' ? 'Background' : label
  $('#wall').title = label+' · Shared across styles'
  fields.accent.parentElement.style.setProperty('--swatch',state.accent)
  fields.accent.nextElementSibling.textContent = state.accent.toUpperCase()
  if (current.embed) {
    current.embed.update({...state, background:wallpaper()}).catch(report)
  }
  source()
}
function source() {
  const {name,src} = current
  const {width,height} = presets[name]
  const html = '<div id="demo" data-zb-preset="'+name+'"></div>'
  const css = '#demo { width: 100%; aspect-ratio: '+width+' / '+height+'; }'
  const js = [
    "import {mountPreset} from '../package/presets/index.js'",
    "const demo = mountPreset(document.querySelector('#demo'), "+JSON.stringify({src,...options()},null,2)+")",
    "await demo.ready"
  ].join('\n')
  highlight($('#source code'),({HTML:html,CSS:css,JavaScript:js})[selected])
}
function report(error) {
  $('#status').textContent = 'Could not load the preview. Try Reset.'
  console.warn(error)
}
function escape(e) { if(e.key==='Escape' && $('.expanded'))expand() }
function show(name, reset=false) {
  current?.embed.destroy()
  const src = '../examples/'+paths[name]+'/'
  const demo = current = {name,src}
  if (reset) background.value = 'default'
  if (reset || !states[name]) states[name] = defaults(name)
  document.querySelectorAll('[data-style]').forEach(el=>el.ariaPressed=String(el.dataset.style===name))
  $('#open').href=src
  $('#compare').href='compare/#'+name
  $('#preset-files').href='../package/presets/'+name+'/layout.css'
  $('#files').href='https://github.com/lekandigital/zestier-breeze-ui/tree/main/examples/'+paths[name]
  $('#status').textContent=''
  preview.dataset.zbPreset=name
  preview.setAttribute('aria-busy','true')
  restore()
  demo.embed = mountPreset(preview, {src,...options()})
  demo.embed.ready.then(engine=>{
    if (demo!==current) return
    preview.setAttribute('aria-busy','false')
    demo.embed.frame.contentWindow.addEventListener('keydown',escape)
    if (states[name].engine && engine.status!=='active') $('#status').textContent='WebGL unavailable. Using CSS.'
  }).catch(report)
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
  if (e.target===fields.engine) {
    states[current.name].engine = fields.engine.checked
    show(current.name)
  } else apply()
}
form.onreset = e => {e.preventDefault();show(current.name,true)}
background.onchange = apply
function expand() {
  const active = $('.studio').classList.toggle('expanded')
  $('#expand').ariaLabel = $('#expand').title = active?'Exit expanded preview':'Expand preview'
  $('#expand').innerHTML = symbol(active?'close':'expand')
  for(const el of document.querySelectorAll('.top,#rail,#manual,#source,.bottom')) el.inert = active
}
$('#expand').onclick = expand
window.addEventListener('keydown',escape)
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
