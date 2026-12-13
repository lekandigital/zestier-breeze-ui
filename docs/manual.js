const paths = {
  menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M19 5 5 19',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  moon:'M20.8 14A9 9 0 0 1 10 3a9 9 0 1 0 10.8 11Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  tune:'M3 6h3m4 0h11M6 4h4v4H6zM3 17h11m4 0h3M14 15h4v4h-4z',
  reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',down:'M5 9l7 7 7-7',
  image:'M3 4h18v16H3zM3 17l5-5 4 4 5-6 4 4M10 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  copy:'M8 8h13v13H8zM16 5V3H3v13h2',check:'M4 12l5 5 11-11',
  book:'M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14',
  layers:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
  tokens:'M3 4h18v6H3zM3 14h8v6H3zM15 14h6v6h-6z',
  text:'M3 19 9 4l6 15m-10-5h8m4-5h5m-2 0v10',
  box:'M3 4h18v16H3zM3 10h18M10 10v10',
  cursor:'M4 3l6 18 3-8 8-3Z',
  list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
  player:'M4 5v14l11-7zM19 5v14',
  code:'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',
  files:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h6'
}
export function symbol(key) {
  if(key==='github')return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .8a11.5 11.5 0 0 0-3.63 22.4c.58.1.79-.25.79-.56v-2.2c-3.21.7-3.89-1.35-3.89-1.35-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.56-.29-5.26-1.28-5.26-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.6.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.41-5.28 5.7.42.36.78 1.06.78 2.14v3.19c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .8Z"/></svg>'
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
}
const $ = s => document.querySelector(s)
export function highlight(el,src) {
  el.replaceChildren()
  for (const part of src.split(/("[^"\n]*"|'[^'\n]*'|<\/?[\w-]+|--zb-[\w-]+|\b(?:import|from|await|const)\b)/g)) {
    if (/^["']|^<|^--zb-|^(import|from|await|const)$/.test(part)) {
      const node = document.createElement(/^["']/.test(part)?'em':'b')
      node.textContent = part
      el.append(node)
    } else el.append(part)
  }
}
const table = (headers, rows) => '<div class="spec"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const tag = text => '<code>'+text+'</code>'
const snippets = []
function sample(title,code) {
  snippets.push(code)
  return '<div class="codebox"><div class="toolbar"><strong style="margin-right:auto">'+title+'</strong><button class="tool copy"><i data-i="copy"></i><span>Copy code</span></button></div><pre tabindex="0"><code data-snippet="'+(snippets.length-1)+'"></code></pre></div>'
}
const sections = []
function section(group,id,title,icon,body='') { sections.push({group,id,title,icon,body}) }
section('Getting started','playground','Style playground','tune')
section('Getting started','quickstart','Quick start','book',
  '<p>Copy the <a href="https://github.com/lekandigital/zestier-breeze-ui/tree/main/package">package folder</a> into your site. Keep its directory structure so font, icon and shader paths resolve. Load the core first, then the styles you need.</p>'+
  sample('Basic setup',`<link rel="stylesheet" href="/package/zestier-breeze.css">
<link rel="stylesheet" href="/package/styles/meadow.css">

<main class="zb-app zb-stage" data-zb-style="meadow"
      style="min-height: 24rem; background: linear-gradient(140deg, #269deb, #c7f197)">
  <section class="zb-panel zb-stack" style="padding: 2rem">
    <h2 class="zb-heading">Field notes</h2>
    <button class="zb-button zb-button--primary" style="padding: .6em 1.5em">
      New post
    </button>
  </section>
</main>`)+
  '<h3>Embed the full example</h3><p>Serve <code>examples/</code> and <code>package/</code> from the same origin as your page. Copy the playground HTML and CSS, then add its JavaScript in a module script after the markup. Paths are relative to <code>docs/</code>. The preset loads the same interactive page at its original dimensions and scales it to fit.</p>')
section('Getting started','examples','Examples','box',
  '<p>The playground and full examples share the same pages, stylesheets and WebGL programs. Reset restores the original scene. Meadow’s reference intentionally leaves the feed text blank.</p>'+
  table(['Style','Playground','Full example'],[['dusk','Dusk','Music player','music-player'],['meadow','Meadow','Social feed','twitter'],['aqua','Aqua','Music library','spotify']].map(([key,label,name,path])=>['<i class="dot '+key+'"></i>'+label,'<a href="#'+key+'">'+name+'</a>','<a target="_blank" rel="noopener" href="../examples/'+path+'/">Open '+label+' ↗</a>'])))
section('Foundations','tokens','Design tokens','tokens',
  '<p>Set these properties on the element with <code>data-zb-style</code>. The table shows defaults at scale 1. Size zooms the complete example. The JavaScript tab includes any overrides. Custom settings can switch the renderer to a shader that adapts to your changes.</p>'+
  table(['Property','Dusk','Meadow','Aqua','Effect'],[
    ['scale','1','1','1','Component size'],['radius','39px','22px','22px','Pane corners'],['blur','41px','10px','8px','Frost strength'],['refraction','1','1','1','Edge distortion in WebGL'],['accent','#31e2f1','#0876de','color(srgb .354 .845 .12)','Selected controls'],['tint','transparent','transparent','transparent','Glass overlay']
  ].map(([key,...cells])=>[tag('--zb-'+key),...cells]))+
  '<p class="references">Material values and sources &nbsp; <a href="tokens/dusk.md">Dusk</a> · <a href="tokens/meadow.md">Meadow</a> · <a href="tokens/aqua.md">Aqua</a></p>'+sample('Scoped overrides',`[data-zb-style="meadow"] {
  --zb-radius: 16px;
  --zb-tint: rgb(110 190 255 / .2);
  --zb-accent: #125abc;
}`))
section('Foundations','type','Typography','text','<p>Each style scopes its typography to the application root. Use title, meta and row classes together to preserve the intended hierarchy.</p>'+table(['Style','Family','Type specimen'],[['Dusk','GlassRound','<span style="font:720 23px GlassRound">Evening peaks</span>'],['Meadow','System UI','<span style="font:620 22px system-ui">Field notes</span>'],['Aqua','Figtree and Inter','<span style="font:740 24px Figtree">Summer drive</span>']]))
function components(id,title,icon,desc,rows,code) {
  const [style,art] = {
    surfaces:['aqua','spotify/scene/background.jpeg'],
    controls:['meadow','twitter/scene/aero-bg.png'],
    navigation:['meadow','twitter/scene/aero-bg.png'],
    media:['dusk','music-player/assets/background.png']
  }[id]
  const markup = '<div class="zb-app zb-stage" data-zb-style="'+style+'"\n     style="min-height: 200px; background-image: url(../examples/'+art+')">\n'+code.split('\n').map(line=>'  '+line).join('\n')+'\n</div>'
  section('Components',id,title,icon,'<p>'+desc+'</p><p>CSS fallback · <a href="#'+style+'">See the live '+style[0].toUpperCase()+style.slice(1)+' example ↗</a></p><div class="specimen">'+markup+'</div>'+table(['Class','Style','Usage'],rows.map(([cls,...rest])=>[tag('.zb-'+cls),...rest]))+sample('HTML · CSS fallback',markup))
}
components('surfaces','Surfaces','layers','Choose a pane for the main area, then nest wells or cards to separate content.',[
  ['panel','All','Main glass surface'],['panel--rear','Dusk','Second pane behind the player'],['panel--clear','Meadow','More background transmission'],['panel--frosted','Aqua','Stronger blur on sidebars'],['card','Meadow','Inset content surface'],['well','All','Recessed list or control area'],['bar','Aqua','Bottom playback surface']
],`<section class="zb-panel zb-panel--frosted zb-stack" style="padding: 1.2em; width: min(80%, 22em)">
  <strong>Your library</strong>
  <div class="zb-well" style="padding: 1em">Recently played</div>
</section>`)
components('controls','Buttons & inputs','cursor','Use native buttons and inputs. Give icon-only buttons a label and toggle buttons an aria-pressed state.',[
  ['button--primary','Meadow','Primary action with zb-button'],['field','Meadow','Text entry'],['search','Meadow, Aqua','Search capsule'],['icon-button--primary','Aqua','Accent lens'],['icon-button--lens','Dusk, Aqua','Circular glass control']
],`<div class="zb-feed">
  <form class="zb-card zb-cluster">
    <input class="zb-field zb-field--bare" aria-label="Message" placeholder="Share something…" required>
    <button class="zb-button zb-button--primary">Post</button>
  </form>
</div>`)
components('navigation','Navigation & lists','list','Use aria-current="page" for the active destination and aria-current="true" for the current track.',[
  ['sidebar','Meadow, Aqua','Collapses in stages 550px wide or narrower'],['nav-item','Meadow, Aqua','Navigation action'],['list','All','Group of rows'],['row','All','Single post or track'],['row__title','Dusk, Aqua','Track label']
],`<div class="zb-feed">
  <nav class="zb-panel zb-cluster" style="padding: .6em" aria-label="Library">
    <button class="zb-nav-item" aria-current="page">Home</button>
    <button class="zb-nav-item">Saved</button>
  </nav>
</div>`)
components('media','Media','player','A player combines artwork, track information and transport controls. Change --zb-value from 0 to 1 as playback advances.',[
  ['cover','All','Artwork or framed image'],['progress','Dusk','Seek rail'],['transport','Dusk','Five playback buttons in a fixed sequence'],['lyrics','Dusk','Scrollable cues'],['cue','Dusk','Line in the lyrics panel']
],`<div class="zb-panel zb-cluster" style="font-size: 16px; padding: 1.35em; gap: 1.2em">
  <div class="zb-cover" style="width: 5em; height: 5em">
    <img src="../examples/music-player/assets/album-cover.png" alt="Choke Enough">
  </div>
  <div>
    <strong class="zb-title" style="font-size: 18px">harvest sky</strong>
    <div class="zb-progress" style="--zb-value: .36" aria-hidden="true"></div>
  </div>
</div>`)
section('Resources','engine','Glass engine','code','<p>The playground uses <a href="../package/presets/index.js">mountPreset</a> for the original layouts and optical effects. For your own layout, mount the matching WebGL 2 module after the background loads. Use the same image in CSS to keep it visible when the engine is off. Switch to Optical grid in the playground to inspect refraction.</p>'+
 sample('JavaScript module',`import {mount} from '/package/engines/meadow/index.js'
const root = document.querySelector('[data-zb-style="meadow"]')
const background = new Image()
background.src = '/images/landscape.jpg'
await background.decode()
root.style.backgroundImage = 'url("' + background.src + '")'
const glass = mount(root, {background})
await glass.ready`)+
 '<h3>Instance API</h3>'+table(['Member','Purpose'],[['status, reason','Check active or css and the fallback reason.'],['setBackground(source)','Swap in an image, canvas or video.'],['invalidate()','Request another frame after a token or layout change.'],['destroy()','Release resources before removing a demo.']].map(([key,v])=>[tag(key),v])))
section('Resources','files','Files & licenses','files','<p>The <a href="../LICENSE">MIT license</a> covers the toolkit code. Each bundled font has its own <a href="https://github.com/lekandigital/zestier-breeze-ui/tree/main/package/fonts">license file</a>. Example artwork and media are separate from the package.</p>'+
 table(['Stylesheet','Load with'],['zestier-breeze','styles/dusk','styles/meadow','styles/aqua','styles/workbench','styles/aqua-desktop'].map((file,i)=>['<a href="../package/'+file+'.css">'+file+'.css</a>',['Every style','Core stylesheet','Core stylesheet','Core stylesheet','Neutral tabs, sidebar navigation, sliders and switches','Full-window Aqua example with aqua.css'][i]])))
export function init() {
  $('#manual').innerHTML=sections.slice(1).map(s=>'<section id="'+s.id+'"><h2>'+s.title+'</h2>'+s.body+'</section>').join('')
  document.querySelectorAll('[data-snippet]').forEach(el=>highlight(el,snippets[el.dataset.snippet]))
  $('#controls form').onsubmit = e => {
    e.preventDefault()
    const field = e.target.querySelector('input')
    field.value = ''
    field.placeholder = 'Posted locally'
  }
  $('#navigation .specimen nav').onclick = e => {
    const btn = e.target.closest('button')
    if (!btn) return
    e.currentTarget.querySelector('[aria-current]').removeAttribute('aria-current')
    btn.ariaCurrent = 'page'
  }
  const link = s=>'<a class="zb-nav-item" href="#'+s.id+'"><i data-i="'+s.icon+'">'+symbol(s.icon)+'</i>'+s.title+'</a>'
  $('#rail nav').innerHTML=sections.map((s,i)=>(sections[i-1]?.group===s.group?'':'<h2>'+s.group+'</h2>')+link(s)).join('')
  document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=symbol(el.dataset.i))
  const theme = mode=>{
    document.documentElement.dataset.theme = mode
    $('#theme').innerHTML = symbol(mode==='light'?'moon':'sun')
  }
  theme(localStorage.getItem('zb-docs-theme') || (matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'))
  $('#theme').onclick=()=>{
    const mode=document.documentElement.dataset.theme==='dark'?'light':'dark'
    localStorage.setItem('zb-docs-theme',mode)
    theme(mode)
  }
  const toggle = open=>{
    $('#rail').classList.toggle('open',open)
    $('#menu').ariaExpanded=String(open)
  }
  $('#menu').onclick=()=>toggle(!$('#rail').classList.contains('open'))
  document.addEventListener('click',e=>{if(!e.target.closest('#menu'))toggle(false)})
  const dialog=$('#search'), query=$('#search input')
  const search=()=>{
    const q=query.value.trim().toLowerCase()
    const matches = sections.filter(s=>[s.title,s.group,$('#'+s.id).textContent].join(' ').toLowerCase().includes(q))
    dialog.querySelector('nav').innerHTML=matches.map(link).join('')||'<p>No matching sections.</p>'
  }
  $('#find').onclick=()=>{query.value='';search();dialog.showModal();query.focus()}
  query.oninput=search
  query.onkeydown=e=>{if(e.key==='Enter')dialog.querySelector('a')?.click()}
  dialog.onclick=e=>{if(e.target===dialog||e.target.closest('button,a'))dialog.close()}
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')toggle(false)
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#find').click()}
  })
  for(const button of document.querySelectorAll('.copy'))button.onclick=async()=>{
    const code=button.closest('.codebox').querySelector('code')
    try{await navigator.clipboard.writeText(code.textContent)}
    catch{window.getSelection().selectAllChildren(code);return}
    button.innerHTML=symbol('check')+'<span>Copied</span>'
    setTimeout(()=>{button.innerHTML='<i data-i="copy">'+symbol('copy')+'</i><span>Copy code</span>'},1400)
  }
  const update=()=>{
    const id=sections.filter(s=>$('#'+s.id).getBoundingClientRect().top<130).at(-1)?.id||'playground'
    for(const a of document.querySelectorAll('#rail a,.top nav a')){
      const selected=a.closest('.top')?(id==='examples'?'examples':'playground'):id
      if(a.hash==='#'+selected)a.ariaCurrent='page'
      else a.removeAttribute('aria-current')
    }
  }
  addEventListener('scroll',update,{passive:true})
  update()
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
