import {mountPreset,presets} from '../../package/presets/index.js'
import {symbol} from '../manual.js'

const $ = selector => document.querySelector(selector)
const stage = $('#stage'), split = $('#split'), live = $('#live')
const pages = {dusk:'music-player', meadow:'twitter', aqua:'spotify'}
let demo
document.documentElement.dataset.theme = localStorage.getItem('zb-docs-theme') ||
  (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
$('#reset i').innerHTML = symbol('reset')

function position(value, interact=false) {
  split.value = value
  const mode = interact ? 'live' : value === 100 ? 'art' : 'split'
  stage.dataset.mode = mode
  stage.toggleAttribute('data-edge',value===0 || value===100)
  stage.style.setProperty('--split',value+'%')
  live.inert = mode !== 'live'
  split.setAttribute('aria-valuetext',value+'% inspiration, '+(100-value)+'% live demo')
  for (const button of document.querySelectorAll('[data-position]')) {
    button.ariaPressed = String(+button.dataset.position === (mode==='split'?50:value))
  }
  const guide = mode==='live' ? 'Interact with the demo' : mode==='art' ? 'Original artwork' : 'Drag to compare'
  $('#guide').textContent = guide
  $('main').dataset.help = mode==='split' ? 'Drag the divider to compare both versions.' : guide
}
split.oninput = () => position(split.valueAsNumber)
for (const button of document.querySelectorAll('[data-position]')) {
  button.onclick = () => position(+button.dataset.position, button.dataset.position==='0')
}
for (const button of document.querySelectorAll('[data-style]')) {
  button.onclick = () => { location.hash = button.dataset.style }
}
// Apply exactly the same scale and fractional translation to both layers.
function align() {
  if (!demo) return
  const {width,height,transform} = demo.frame.style
  Object.assign($('#art').style,{width,height,transform})
}
new ResizeObserver(()=>requestAnimationFrame(align)).observe(live)
async function show() {
  const key = location.hash.slice(1)
  const name = Object.hasOwn(pages,key) ? key : 'dusk'
  const {width,height,title} = presets[name], page = pages[name]
  const src = '../../examples/'+page+'/'
  const original = 'originals/'+page+'-original.'+(name==='aqua'?'jpeg':'png')
  demo?.destroy()
  document.title = title+' comparison · Zestier Breeze UI'
  document.querySelectorAll('[data-style]').forEach(b=>b.ariaPressed=String(b.dataset.style===name))
  $('#example').href = src
  $('#original').href = original
  $('#playground').href = '../#'+name
  $('.workspace').style.setProperty('--aspect',width/height)
  stage.setAttribute('aria-busy','true')
  $('#loading').textContent = 'Loading '+title+'…'
  $('#note').textContent = ''
  live.dataset.zbPreset = name
  position(50)
  $('#art').src = original
  $('#art').alt = title+' inspiration'
  const current = demo = mountPreset(live,{src})
  align()
  try {
    const [engine] = await Promise.all([current.ready,$('#art').decode()])
    if (current!==demo) return
    if (engine.status!=='active') $('#note').textContent='WebGL unavailable. The demo is using CSS.'
    current.frame.contentWindow.addEventListener('keydown',escape)
    stage.setAttribute('aria-busy','false')
  } catch(error) {
    if (current!==demo) return
    $('#loading').textContent = 'Comparison unavailable. Try Reset.'
    console.warn(error)
  }
}
function expand(active) {
  document.body.classList.toggle('focus',active)
  $('#focus').innerHTML = symbol(active?'close':'expand')
  $('#focus').ariaLabel = $('#focus').title = active?'Exit expanded view':'Expand comparison'
}
function escape(event) {
  if (event.key === 'Escape') expand(false)
}
$('#focus').onclick = () => expand(!document.body.classList.contains('focus'))
$('#reset').onclick = show
window.addEventListener('keydown',escape)
window.addEventListener('hashchange',show)
expand(false)
show()
