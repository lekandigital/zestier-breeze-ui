import {presetReady, engineEnabled} from '../../package/presets/index.js'
// Spotify-style example: page markup, app behaviour and background picker.
// Sources: winners/spotify/src/page.js, app.js, background.js (glass.js is now package/engines/aqua).
import {mount} from '../../package/engines/aqua/index.js'
import {libraryScene} from '../../package/presets/aqua/scene.js'
import {icon, svg, line, paint, dot} from '../../package/icons/icons.js'
import {wordmark} from './logo.js'
import {zipStore} from './zip.js'
const art = name => new URL('content/' + name, import.meta.url).href
const wallpaper = new URL('scene/background.jpeg', import.meta.url).href
window.art = art; window.icon = icon
const img=(name,alt="")=>'<img src="'+art(name+'.png')+'" alt="'+alt+'" draggable="false">';
const button=(id,label,content=icon(id),attr='')=>'<button id="'+id+'" aria-label="'+label+'" '+attr+'>'+content+'</button>';

document.body.insertAdjacentHTML("afterbegin",`
<svg width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;pointer-events:none"><defs>
<linearGradient id="transport-light" x1="0" y1="0" x2="0" y2="1"><stop stop-color="white"/><stop offset=".43" stop-color="#fbfdff"/><stop offset=".7" stop-color="#d4e9f2"/><stop offset="1" stop-color="#e4f6ff"/></linearGradient>
<filter id="soft" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.05" result="diffused"/><feComposite in="SourceGraphic" in2="diffused" operator="arithmetic" k2=".70" k3=".30"/></filter>
</defs></svg>
<div class="zb-app" data-zb-style="aqua" id="app">
<div id="stage" class="zb-artboard">
 <div class="zb-window" aria-hidden="true"></div>
 <header>
  ${button('brand','Spotify Home',icon('spotify')+wordmark,'class="zb-brand"')}
  ${button('back','Go back',undefined,'class="zb-back zb-pill zb-pill--bright"')}${button('forward','Go forward',undefined,'class="zb-forward zb-pill"')}
  <label id="query" class="zb-search">${icon('search')}<input type="text" id="search" autocomplete="off" spellcheck="false" aria-label="Search" placeholder="What do you want to play?" class="zb-search__input"></label>
  ${button('upgrade','Upgrade',icon('sparkles')+'Upgrade','class="zb-upgrade zb-pill"')}
  ${button('bell','Notifications',undefined,'class="zb-bell zb-pill zb-pill--bright"')}
  ${button('profile','Profile',img('profile-photo')+'<span>oceanic</span>'+icon('down'),'class="zb-profile zb-pill"')}
  <div id="windows" class="zb-windows">${button('minimize','Minimize',undefined,'class="zb-minimize"')}${button('maximize','Maximize',undefined,'class="zb-maximize"')}${button('close','Close',undefined,'class="zb-close"')}</div>
 </header>
 <aside id="sidebar" class="zb-sidebar zb-panel zb-panel--frosted" aria-label="Sidebar">
  <nav>${button('home','Home',icon('home')+'Home','class="zb-home zb-nav-item active" aria-current="page"')}${button('searchNav','Search',icon('search')+'Search','class="zb-search-nav zb-nav-item"')}${button('library','Your Library',icon('library')+'Your Library','class="zb-nav-library zb-nav-item"')}</nav>
  <section id="playlistRegion" class="zb-playlist-region zb-well" aria-label="Playlists">
    <h2>Playlists</h2>${button('create','Create playlist',icon('plus'),'class="zb-create"')}${button('collapse','Collapse playlists',icon('chevron'),'class="zb-collapse"')}
    <div id="lists" class="zb-lists zb-list" tabindex="0" aria-label="Playlists" role="region"></div>
    <div class="zb-list-scroll scroll zb-scrollbar" id="listScroll"><i></i></div>
  </section>
 </aside>
 <main id="main" class="zb-main zb-panel">
  <section id="albumView" aria-label="A Girl Like Me" class="zb-album">
    ${button('cover','Album artwork',img('album-cover','A Girl Like Me'),'class="zb-cover"')}
    <div id="kind" class="zb-eyebrow">Album</div><h1 class="zb-title">A Girl Like Me</h1>
    ${button('artist','Rihanna',img('artist-photo')+'Rihanna','class="zb-artist"')}
    <div id="metadata" class="zb-meta">2006 • 12 songs, 45 min 47 sec</div>
    ${button('albumPlay','Play album',undefined,'class="zb-icon-button--primary"')}${button('albumSave','Add album',icon('plus'),'class="zb-album-save zb-icon-button--lens"')}
    ${button('download','Download album',undefined,'class="zb-download zb-icon-button--lens"')}${button('albumMore','Album options',icon('more'),'class="zb-album-more zb-icon-button--lens" aria-haspopup="menu"')}
    <div id="columns" aria-hidden="true" class="zb-column-labels"><span>#</span><span>Title</span><span>Plays</span>${icon('clock')}</div>
    <div class="zb-well zb-well--deep" id="tableWell" aria-hidden="true"></div>
    <div id="tracks" class="zb-tracks zb-list" tabindex="0" role="region" aria-label="Album tracks"></div>
    <div class="zb-track-scroll scroll zb-scrollbar" id="trackScroll"><i></i></div>
  </section>
  <section id="other" hidden class="zb-view"></section>
 </main>
 <footer aria-label="Playback">
  <div class="zb-bar" aria-hidden="true"></div>
  ${button('nowCover','Now playing',img('now-playing-cover'),'class="zb-thumbnail"')}${button('nowSong','Current song','We Ride','class="zb-now-song"')}${button('nowArtist','Current artist','Rihanna','class="zb-now-artist"')}
  ${button('save','Save track',undefined,'class="zb-save"')}${button('add','Add to playlist',icon('circledPlus'),'class="zb-add"')}
  ${button('shuffle','Shuffle',undefined,'class="zb-shuffle"')}${button('prev','Previous',undefined,'class="zb-prev"')}${button('play','Play',undefined,'class="zb-icon-button--disc"')}${button('next','Next',undefined,'class="zb-next"')}${button('repeat','Repeat',undefined,'class="zb-repeat"')}
  ${button('device','Connect to a device',undefined,'class="zb-device"')}${button('mute','Mute',undefined,'class="zb-mute"')}${button('full','Fullscreen',undefined,'class="zb-full"')}
  <span id="elapsed" class="zb-time--start">0:42</span><input id="seek" type="range" aria-label="Playback position" class="zb-seek"><span id="duration" class="zb-time--end">3:56</span>
  <input id="volume" type="range" aria-label="Volume" class="zb-volume">
 </footer>
</div>
</div>
<div id="bgMenu" role="dialog" aria-label="Background" hidden class="zb-bg-menu">
 <strong>Background</strong>
 <button id="chooseBg" class="zb-choose-bg">Choose image or video…</button><button id="resetBg" class="zb-reset-bg">Restore wallpaper</button>
 <input type="file" id="bgFile" accept="image/*,video/*" hidden class="zb-bg-file">
</div>
<div id="bgError" role="status" hidden class="zb-bg-error"></div>
`);
document.getElementById("cover").style.setProperty("--album", "url(" + art("album-cover.png") + ")");

// Glass engine (was glass.js)
{
  // ?scene=0 draws the package material alone (no fitted light, no registration offsets).
  const flags = new URLSearchParams(location.search)
  const scene = await libraryScene(wallpaper)
  const zb = mount(document.getElementById('app'), {engine:engineEnabled(), scene, sceneOff: flags.get('scene') === '0'})
  window.zb = zb
  window.useSource = (el, cleanup) => zb.setBackground(el, cleanup)
  window.setAeroBackground = el => zb.setBackground(el)
  window.syncGlass = () => zb.invalidate()
  const stage = document.getElementById('stage')
  const fitStage = () => {
    const w = Math.max(innerWidth, 1), h = Math.max(innerHeight, 1)
    const scale = Math.min(w / 2368, h / 1750) * (stage.classList.contains('maximized') ? .9 : 1)
    stage.style.transform = 'translate(' + ((w - 2368 * scale) / 2) + 'px,' + ((h - 1750 * scale) / 2) + 'px) scale(' + scale + ')'
  }
  addEventListener('resize', fitStage); fitStage()
}
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('stage');
  const designWidth = 2368, designHeight = 1750;
  const esc = value => String(value).replace(/[&<>"']/g, ch =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const time = s => Math.floor(s/60) + ':' + String(Math.floor(s)%60).padStart(2,'0');
  const count = n => n.toLocaleString('en-US');
  const active = (id, on) => $(id).classList.toggle('active', !!on);
  const pressed = (id, on) => $(id).setAttribute('aria-pressed', String(!!on));
  const label = (id, name) => $(id).setAttribute('aria-label', name);
  const glass = () => window.syncGlass?.();
  const albumName = 'A Girl Like Me';
  const album = [
    ['We Ride',236,21734620], ['Dem Haters',257,12664330],
    ['Final Goodbye',196,11725384], ['Break It Off',214,11254330],
    ['Crazy Little Thing Called Love',216,9345124], ['SOS',238,719603454],
    ["Kisses Don't Lie",232,19647033], ['Unfaithful',226,820510900],
    ["P.S. (I'm Still Not Over You)",251,12751419], ['A Girl Like Me',258,15491970],
    ['A Million Miles Away',251,19751110], ["If It's Lovin' That You Want, Pt. 2",172,6471298]
  ].map(([title,length,plays],id) => ({id,title,length,plays,artist:'Rihanna',cover:'album-cover.png'}));
  const albumIds = album.map(t => t.id);
  const names = ['Liked Songs','Discover Weekly','Chill Vibes','Workout','2000s Hits','Focus Flow','Summer Drive',
    'Sunset Radio','Dance Party','Late Night R&B','Road Trip','Pop Classics','Easy Listening','Ocean Air',
    'Morning Coffee','On Repeat','Hot Hits','Cloud Nine','After Hours','Poolside','Friday Feeling',
    'Shimmer','Rainy Days','In the Zone','Miami Nights','Acoustic Mix','Bright Side'];
  const lists = names.map((name,id) => ({
    name,id,owner:[2,3,6,8,10,13,15,18,23,26].includes(id)?'oceanic':'Spotify',
    cover:'playlist-'+names[id<7?id:1+id%6].toLowerCase().replaceAll(' ','-')+'.png',ids:[]
  }));
  // A deterministic local catalog keeps the whole Liked Songs count browsable offline.
  const titlesA = 'Only Summer Electric Endless Midnight Silver Dancing Quiet New Blue Green Pure Velvet Easy Sweet True Fading Lucky Soft Open Frozen Warm First Last Wild Northern Bright Slow Deep Golden Long Pink Crystal Lost Young Broken Distant'.split(' ');
  const titlesB = 'Love Skies Hours Days Heart Avenue Sun Memories Morning City Road Eyes Radio Nights Moon Fire Coast Stars Motion Dreams Light Story Rain Water Roses Waves Paradise Lights Run Song Shadows Lines Ocean Friends Skyline Season Echoes Magic'.split(' ');
  const singers = ['Maya Bloom','Shoreline','Nora Wilde','River & Sky','Evergreen','Jade Park','Lucy Gold','Electric Blue',
    'Nightbirds','Coastline Club','Avery King','Olivia Day','June Valley','Theo Jameson','Indigo Sun','Tess Lane'];
  const songs = album.slice();
  lists[0].ids.push(0);
  for (let i=0; i<1337; i++) {
    const k=i*199%(titlesA.length*titlesB.length);
    const id=songs.length;
    songs.push({id,title:titlesA[k%titlesA.length]+' '+titlesB[Math.floor(k/titlesA.length)],
      artist:singers[i*11%singers.length],length:155+(k*157)%153,cover:lists[1+i%6].cover});
    lists[0].ids.push(id);
  }
  const liked = new Set(lists[0].ids);
  for (const l of lists.slice(1)) {
    l.ids=[l.id%12,(l.id+4)%12,...Array.from({length:32},(_,i)=>12+(l.id*51+i*23)%1337)];
  }
  const state = {
    current:0, queue:albumIds.slice(), order:albumIds.slice(), playing:false, initial:true, elapsed:42, stamp:0,
    volume:73.4, muted:false, shuffle:false, repeat:0, savedAlbum:false, collapsed:false,
    device:'This computer', premium:false, read:false, user:'oceanic'
  };
  let view={type:'album'};
  const trail=[view];
  let historyIndex=0;
  const listRoot=$('lists'), trackRoot=$('tracks');
  function renderLists(){
    listRoot.innerHTML=lists.map(({name,id,cover,owner})=>{
      const subtitle = 'Playlist • ' + (id===0?count(liked.size)+' songs':owner==='oceanic'?state.user:owner);
      return '<button class="list zb-item zb-row" data-list="'+id+'" aria-label="'+esc(name)+'">'+
        '<img src="'+art(cover)+'" alt="" draggable="false"><span class="listTitle zb-item__title">'+esc(name)+'</span>'+
        '<span class="listMeta zb-item__meta">'+(id===0?icon('pin'):'')+esc(subtitle)+'</span></button>';
    }).join('');
    highlightList();
  }
  function highlightList(){
    listRoot.querySelectorAll('.list').forEach(el=>{
      const current=view.type==='list' && view.id===+el.dataset.list;
      el.classList.toggle('active',current);
      if(current)el.setAttribute('aria-current','page'); else el.removeAttribute('aria-current');
    });
  }
  function rowMarkup(id,index,secondary=false) {
    const {title,artist,length,cover,plays}=songs[id];
    return '<div class="'+(secondary?'resultRow':'track zb-track zb-row')+'" data-track="'+id+'" data-index="'+index+'">'+
      '<button class="rowPlay zb-row__play" aria-label="Play '+esc(title)+'"><span class="num zb-row__lead" aria-hidden="true">'+(index+1)+'</span>'+
      (secondary?'<img src="'+art(cover)+'" alt="">':'')+
      '<span class="trackTitle zb-row__title">'+esc(title)+'</span>'+(secondary?'':'<span class="plays zb-row__count">'+count(plays)+'</span>')+
      '<span class="time zb-row__trail">'+time(length)+'</span></button>'+
      '<button class="rowArtist zb-row__sub" aria-label="View artist '+esc(artist)+'">'+esc(artist)+'</button>'+
      '<button class="rowSave zb-row__save"></button><button class="rowMore zb-row__more" aria-label="More options for '+esc(title)+'" aria-haspopup="menu">'+icon('more')+'</button></div>';
  }
  function highlightRows(){
    stage.querySelectorAll('[data-track]').forEach(row=>{
      const id=+row.dataset.track, chosen=state.current===id, saved=liked.has(id);
      const play=row.querySelector('.rowPlay'), save=row.querySelector('.rowSave');
      row.classList.toggle('current',chosen);
      row.querySelector('.num').innerHTML=chosen?icon('equalizer'):String(1+Number(row.dataset.index));
      play.setAttribute('aria-label',(chosen && state.playing?'Pause ':'Play ')+songs[id].title);
      if(chosen) play.setAttribute('aria-current','true'); else play.removeAttribute('aria-current');
      save.classList.toggle('saved',saved);
      save.innerHTML=icon(saved?'check':'circledPlus');
      save.setAttribute('aria-pressed',String(saved));
      save.setAttribute('aria-label',(saved?'Remove ':'Save ')+songs[id].title+(saved?' from':' to')+' Liked Songs');
    });
  }
  function range(id,value,max,text,fraction=value/max){
    const r=$(id);
    r.min=0;r.max=max;r.step='any';r.value=value;
    r.style.setProperty('--fill',fraction*100+'%');
    r.setAttribute('aria-valuetext',text);
  }
  function refreshClock(){
    const s=songs[state.current];
    const elapsed=time(state.elapsed), duration=time(s.length);
    if($('elapsed').textContent!==elapsed) $('elapsed').textContent=elapsed;
    $('duration').textContent=duration;
    range('seek',state.elapsed,s.length,elapsed+' of '+duration,state.initial ? .1659 : state.elapsed/s.length);
    $('seek').style.setProperty('--adjust',state.initial?'-10.8px':'0px');
  }
  function refreshVolume(){
    const value=state.muted?0:state.volume;
    range('volume',value,100,Math.round(value)+'%');
    $('mute').innerHTML=icon(value?'volume':'mute');
    label('mute',value?'Mute':'Unmute');
    pressed('mute',!value);
  }
  function refreshPlayer(){
    const s=songs[state.current], saved=liked.has(s.id);
    $('nowSong').textContent=s.title;
    $('nowArtist').textContent=s.artist;
    label('nowArtist','View artist '+s.artist);
    label('nowSong','View song '+s.title);
    $('nowCover').querySelector('img').src=art(s.id<12?'now-playing-cover.png':s.cover);
    label('nowCover','View '+(s.id<12?albumName:s.title));
    $('save').innerHTML=icon(saved?'check':'circledPlus');
    $('save').classList.toggle('saved',saved);
    pressed('save',saved);
    label('save',saved?'Remove from Liked Songs':'Save to Liked Songs');
    document.body.classList.toggle('playing',state.playing);
    $('albumPlay').innerHTML=icon(state.playing?'pause':'play');
    $('play').innerHTML=icon(state.initial||state.playing?'pause':'play');
    for(const id of ['play','albumPlay']){
      label(id,(state.playing?'Pause':'Play')+(id==='play'?' '+s.title:' album'));
      pressed(id,state.playing);
    }
    active('albumSave',state.savedAlbum);
    pressed('albumSave',state.savedAlbum);
    label('albumSave',state.savedAlbum?'Remove album from Your Library':'Add album to Your Library');
    $('albumSave').innerHTML=icon(state.savedAlbum?'check':'plus');
    active('shuffle',state.shuffle);pressed('shuffle',state.shuffle);
    active('repeat',state.repeat);pressed('repeat',state.repeat);
    $('repeat').innerHTML=icon(state.repeat===2?'repeat1':'repeat');
    label('repeat','Repeat '+['off','all','one'][state.repeat]);
    refreshClock();highlightRows();glass();
  }

  renderLists();
  trackRoot.innerHTML=albumIds.map((id,i)=>rowMarkup(id,i)).join('');
  refreshVolume();refreshPlayer();


  const listen=(id,name,fn)=>$(id).addEventListener(name,fn);
  const click=(id,fn)=>listen(id,'click',fn);
  const getList=id=>lists.find(l=>l.id===id);
  const live=document.createElement('div');
  live.id='statusMessage';live.classList.add('zb-toast'); live.role='status'; live.setAttribute('aria-live','polite');
  stage.append(live);
  let statusTimer;
  function notice(text,visible=true){
    clearTimeout(statusTimer);
    live.textContent=text;
    live.classList.toggle('show',visible);
    statusTimer=setTimeout(()=>live.classList.remove('show'),2400);
  }

  function scrollControl(container,bar,inset,title){
    const thumb=bar.querySelector('i');
    bar.tabIndex=0;
    bar.setAttribute('role','scrollbar');
    bar.setAttribute('aria-label',title);
    bar.setAttribute('aria-controls',container.id);
    bar.setAttribute('aria-orientation','vertical');
    const limit=()=>Math.max(0,container.scrollHeight-container.clientHeight);
    const travel=()=>bar.clientHeight-thumb.offsetHeight-inset;
    const update=()=>{
      container.classList.toggle('atTop',container.scrollTop<1);
      const end=limit(), pct=end?container.scrollTop/end:0;
      thumb.style.top=(inset+pct*travel())+'px';
      bar.setAttribute('aria-valuenow',String(Math.round(pct*100)));
    };
    let grab=null;
    const drag=e=>{
      if(grab===null)return;
      const b=bar.getBoundingClientRect();
      const top=(e.clientY-b.top)*bar.clientHeight/b.height-grab;
      container.scrollTop=(top-inset)/Math.max(1,travel())*limit();
    };
    bar.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();
      const t=thumb.getBoundingClientRect();
      grab=e.clientY>=t.top&&e.clientY<=t.bottom?(e.clientY-t.top)*thumb.offsetHeight/t.height:thumb.offsetHeight/2;
      bar.setPointerCapture(e.pointerId);bar.classList.add('grabbing');drag(e);
    });
    bar.addEventListener('pointermove',drag);
    bar.addEventListener('lostpointercapture',()=>{grab=null;bar.classList.remove('grabbing');});
    bar.addEventListener('wheel',e=>{
      e.preventDefault();container.scrollTop+=e.deltaY*(e.deltaMode===1?40:e.deltaMode===2?container.clientHeight:1);
    },{passive:false});
    bar.addEventListener('keydown',e=>{
      const h=container.clientHeight;
      const deltas={ArrowUp:-60,ArrowDown:60,PageUp:-h,PageDown:h,Home:-limit(),End:limit()};
      if(e.key in deltas){e.preventDefault();container.scrollTop+=deltas[e.key];}
    });
    container.addEventListener('scroll',()=>{update();glass();},{passive:true});
    new ResizeObserver(update).observe(container);
    update();
    return update;
  }
  const updateLists=scrollControl(listRoot,$('listScroll'),27,'Playlists');
  const updateTracks=scrollControl(trackRoot,$('trackScroll'),34,'Album songs');
  $('collapse').setAttribute('aria-expanded','true');
  click('collapse',()=>{
    state.collapsed=!state.collapsed;
    $('collapse').setAttribute('aria-expanded',String(!state.collapsed));
    label('collapse',state.collapsed?'Expand playlists':'Collapse playlists');
    listRoot.hidden=$('listScroll').hidden=state.collapsed;
    $('playlistRegion').classList.toggle('collapsed',state.collapsed);$('playlistRegion').classList.toggle('zb-well--collapsed',state.collapsed);
    if(!state.collapsed)updateLists();
    glass();
  });

  // The clock only advances after the first transport action.
  function reorder(){
    state.replayNext=false;
    state.order=state.queue.slice();
    if(!state.shuffle)return;
    const i=state.order.indexOf(state.current);
    if(i!==-1)state.order.splice(i,1);
    for(let j=state.order.length-1;j>0;j--){
      const k=Math.floor(Math.random()*(j+1));
      [state.order[j],state.order[k]]=[state.order[k],state.order[j]];
    }
    state.order.unshift(state.current);
  }
  function revealCurrent(){
    const row=trackRoot.querySelector('.current');
    if(row&&!$('albumView').hidden){
      const rect=row.getBoundingClientRect(),box=trackRoot.getBoundingClientRect();
      if(rect.top<box.top || rect.bottom>box.bottom){
        const ratio=trackRoot.clientHeight/box.height;
        trackRoot.scrollTop+=((rect.top<box.top?rect.top-box.top:rect.bottom-box.bottom)*ratio);
      }
    }
  }
  function changedTrack(){
    refreshPlayer();revealCurrent();
    notice((state.playing?'Playing ':'Paused ')+songs[state.current].title+' by '+songs[state.current].artist,false);
  }
  function selectTrack(id,source){
    state.current=id;
    state.queue=source.slice();
    state.initial=false;state.playing=true;state.elapsed=0;state.stamp=performance.now();
    reorder();changedTrack();
  }
  function step(direction,automatic=false){
    const index=state.order.indexOf(state.current);
    const n=state.order.length;
    if(automatic && state.repeat===2)return;
    if(state.replayNext){
      state.replayNext=false;
      if(direction===1)return;
    }
    if(automatic && !state.repeat && index===n-1){
      state.playing=false;state.elapsed=songs[state.current].length;
      return;
    }
    state.current=state.order[(index+direction+n)%n];
  }
  function advance(){
    if(!state.playing)return;
    const now=performance.now();
    state.elapsed+=(now-state.stamp)/1000;
    state.stamp=now;
    if(state.elapsed>=songs[state.current].length){
      while(state.playing && state.elapsed>=songs[state.current].length){
        state.elapsed-=songs[state.current].length;
        step(1,true);
      }
      changedTrack();
    }else refreshClock();
  }
  setInterval(advance,100);
  function togglePlay(){
    advance();
    state.initial=false;state.playing=!state.playing;state.stamp=performance.now();
    if(state.playing && state.elapsed>=songs[state.current].length)state.elapsed=0;
    changedTrack();
  }
  click('albumPlay',togglePlay);
  click('play',togglePlay);
  for(const [id,direction] of [['prev',-1],['next',1]])click(id,()=>{
    step(direction);state.initial=false;state.playing=true;state.stamp=performance.now();state.elapsed=0;
    changedTrack();
  });
  click('shuffle',()=>{
    state.shuffle=!state.shuffle;
    reorder();refreshPlayer();notice('Shuffle '+(state.shuffle?'on':'off'));
  });
  click('repeat',()=>{
    state.repeat=(state.repeat+1)%3;
    refreshPlayer();notice(['Repeat off','Repeat all','Repeat one'][state.repeat]);
  });
  listen('seek','input',()=>{
    const wasInitial=state.initial;
    state.initial=false;state.elapsed=$('seek').valueAsNumber;state.stamp=performance.now();
    if(wasInitial)refreshPlayer();else refreshClock();
  });
  let audible=state.volume;
  listen('volume','input',()=>{
    state.volume=$('volume').valueAsNumber;
    state.muted=state.volume===0;
    if(!state.muted)audible=state.volume;
    refreshVolume();
  });
  click('mute',()=>{
    state.muted=!state.muted;
    if(!state.muted)state.volume=audible;
    refreshVolume();
  });
  function toggleSave(id){
    if(liked.has(id))liked.delete(id);
    else liked.add(id);
    if(liked.has(id))lists[0].ids.unshift(id);
    else lists[0].ids=lists[0].ids.filter(x=>x!==id);
    renderLists();refreshPlayer();
    if(view.type==='list'&&view.id===0 || view.type==='library')showView(true);
    notice(liked.has(id)?'Added to Liked Songs':'Removed from Liked Songs');
  }
  click('save',()=>toggleSave(state.current));
  click('albumSave',()=>{
    state.savedAlbum=!state.savedAlbum;refreshPlayer();
    notice(state.savedAlbum?'Album added to Your Library':'Album removed from Your Library');
  });
  async function downloadAlbum(){
    const entries=album.map((s,i)=>(i+1)+'. '+s.title+' — '+time(s.length));
    const bytes=new Uint8Array(await (await fetch(art('album-cover.png'))).arrayBuffer());
    const zip=zipStore({
      'A Girl Like Me.png':bytes,
      'Track list.txt':new TextEncoder().encode([albumName,'Rihanna • 2006','12 songs, 45 min 47 sec','',...entries].join('\r\n'))
    });
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([zip],{type:'application/zip'}));
    link.download='Rihanna - A Girl Like Me.zip';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    notice('Artwork and track list downloaded');
  }
  click('download',downloadAlbum);


  const other=$('other');
  let visibleSongs=[],shown=0;
  const card=(route,name,cover,detail='')=>
    '<button class="mediaCard" data-open="'+esc(route)+'"><img alt="" src="'+art(cover)+'"><span><strong>'+esc(name)+'</strong><small>'+esc(detail)+'</small></span></button>';
  const albumCard=()=>card('album',albumName,'album-cover.png','Album • Rihanna');
  const artistCard=name=>card('artist:'+name,name,name==='Rihanna'?'artist-photo.png':songs.find(s=>s.artist===name).cover,'Artist');
  const listCard=l=>card('list:'+l.id,l.name,l.cover,'Playlist • '+count(l.ids.length)+(l.ids.length===1?' song':' songs'));
  const cards=content=>content?'<div class="cardGrid">'+content+'</div>':'';
  function hero(type,title,cover,detail='',actions=''){
    return '<div class="viewHead">'+(cover?'<button class="heroArt" data-action="art" data-image="'+esc(cover)+'" aria-label="View artwork for '+esc(title)+'" aria-haspopup="dialog"><img src="'+art(cover)+'" alt=""></button>':'')+
      '<div><p>'+esc(type)+'</p><h1>'+esc(title)+'</h1>'+(detail?'<p>'+esc(detail)+'</p>':'')+
      (actions?'<div class="viewActions">'+actions+'</div>':'')+'</div></div>';
  }
  function songPage(size=40){
    const end=Math.min(shown+size,visibleSongs.length);
    const html=visibleSongs.slice(shown,end).map((id,i)=>rowMarkup(id,i+shown,true)).join('');
    shown=end;
    return html+(shown<visibleSongs.length?'<button id="loadMore" class="zb-load-more viewButton">Show more songs</button>':'');
  }
  function showView(preserve=false){
    const isAlbum=view.type==='album';
    const oldScroll=other.scrollTop;
    $('albumView').hidden=!isAlbum;
    other.hidden=isAlbum;
    const nav=view.type==='search'?'searchNav':['library','list','profile'].includes(view.type)?'library':'home';
    for(const id of ['home','searchNav','library']){
      active(id,id===nav);
      if(id===nav)$(id).setAttribute('aria-current','page');
      else $(id).removeAttribute('aria-current');
    }
    highlightList();
    $('search').value=view.type==='search'?view.query||'':'';
    const pageSize=preserve?shown:view.shown;
    visibleSongs=[];shown=0;
    let content='';
    const playAll='<button data-action="play-all" class="viewButton mainAction">Play</button>';
    if(view.type==='library'){
      content=hero('Saved music','Your Library','',count(lists.length)+' playlists'+(state.savedAlbum?' • 1 album':''),'<button data-action="new" class="viewButton mainAction">Create playlist</button>');
      content+=cards((state.savedAlbum?albumCard():'')+lists.map(listCard).join(''));
    }else if(view.type==='profile'){
      const own=lists.filter(l=>l.owner==='oceanic');
      content=hero('Profile',state.user,'profile-photo.png',count(own.length)+' playlists • '+(state.premium?'Premium':'Free'),'<button class="viewButton" data-action="edit">Edit profile</button>')+cards(own.map(listCard).join(''));
    }else if(view.type==='artist'){
      const isRihanna=view.name==='Rihanna';
      const byArtist=songs.filter(s=>s.artist===view.name);
      visibleSongs=byArtist.map(s=>s.id);
      content=hero('Artist',view.name,isRihanna?'artist-photo.png':byArtist[0].cover,visibleSongs.length+' songs',playAll)+(isRihanna?cards(albumCard()):'');
    }else if(view.type==='song'){
      const s=songs[view.id];
      visibleSongs=[s.id];
      content=hero('Song',s.title,s.cover,s.artist+' • '+time(s.length),playAll)+cards(artistCard(s.artist)+(s.id<12?albumCard():''));
    }else if(view.type==='list'){
      const l=getList(view.id);
      visibleSongs=l.ids;
      const owner=l.id===0||l.owner==='oceanic'?state.user:l.owner;
      const detail=owner+' • '+count(l.ids.length)+(l.ids.length===1?' song':' songs');
      content=hero('Playlist',l.name,l.cover,detail,(l.ids.length?playAll:'')+
        (l.custom?'<button class="viewButton" data-action="rename">Rename</button>':''));
      if(!l.ids.length)content+='<div class="emptyView"><h2>Make it yours</h2><p>Add songs from the player or a track’s options.</p><button data-open="album" class="viewButton mainAction">Browse A Girl Like Me</button></div>';
    }else if(view.type==='search'){
      const q=(view.query||'').trim().toLowerCase();
      if(q){
        const matches=str=>str.toLowerCase().includes(q);
        const results=[...(matches(albumName)||matches('Rihanna')?[albumCard()]:[]),
          ...['Rihanna',...singers].filter(matches).map(artistCard),...lists.filter(l=>matches(l.name)).map(listCard)];
        visibleSongs=songs.filter(s=>matches(s.title)||matches(s.artist)||s.id<12&&matches(albumName)).map(s=>s.id);
        content=hero('Search','Results for “'+view.query+'”','',count(visibleSongs.length)+(visibleSongs.length===1?' song':' songs'))+cards(results.join(''));
        if(!visibleSongs.length&&!results.length)content+='<div class="emptyView"><h2>No matches found</h2><p>Try another title, playlist, or artist.</p></div>';
      }else{
        content=hero('Browse music','Search','','Explore albums, artists and playlists')+cards(albumCard()+artistCard('Rihanna')+lists.slice(1,11).map(listCard).join(''));
      }
    }
    if(visibleSongs.length)content+='<div class="songResults">'+songPage(Math.max(40,pageSize||0))+'</div>';
    other.innerHTML=content;
    other.scrollTop=preserve?oldScroll:view.scroll||0;
    if(isAlbum)trackRoot.scrollTop=preserve?trackRoot.scrollTop:(view.scroll||0);
    highlightRows();updateTracks();
    $('back').setAttribute('aria-disabled',String(!historyIndex));
    $('forward').setAttribute('aria-disabled',String(historyIndex===trail.length-1));
    glass();
  }
  function remember(){
    view.shown=shown;
    view.scroll=(view.type==='album'?trackRoot:other).scrollTop;
  }
  function go(next){
    remember();
    if(view.type!==next.type||view.id!==next.id||view.query!==next.query||view.name!==next.name){
      trail.splice(historyIndex+1,Infinity,next);
      historyIndex++;view=next;
    }else view.scroll=0;
    showView();
  }
  function navigate(delta){
    const next=trail[historyIndex+delta];
    if(!next){notice(delta<0?'At the beginning of your history':'No more pages ahead');return;}
    remember();historyIndex+=delta;view=next;showView();
  }
  click('back',()=>navigate(-1));
  click('forward',()=>navigate(1));
  for(const id of ['home','brand'])click(id,()=>go({type:'album'}));
  click('library',()=>go({type:'library'}));
  click('searchNav',()=>{go({type:'search',query:''});$('search').focus();});
  click('artist',()=>go({type:'artist',name:'Rihanna'}));
  click('nowArtist',()=>go({type:'artist',name:songs[state.current].artist}));
  click('nowSong',()=>go({type:'song',id:state.current}));
  listen('lists','click',e=>{
    const item=e.target.closest('[data-list]');
    if(item)go({type:'list',id:+item.dataset.list});
  });
  listen('search','keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Enter'){
      e.preventDefault();
      go({type:'search',query:$('search').value.trim()});
    }else if(e.key==='Escape'){
      e.preventDefault();e.stopPropagation();
      $('search').value='';
      if(view.type==='search'&&view.query)go({type:'search',query:''});
    }
  });
  listen('other','click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.id==='loadMore'){
      const marker=shown;
      btn.insertAdjacentHTML('beforebegin',songPage());
      btn.remove();highlightRows();
      other.querySelector('[data-index="'+marker+'"] .rowPlay')?.focus({preventScroll:true});
    }else if(btn.dataset.open){
      const [type,arg]=btn.dataset.open.split(':');
      go(type==='list'?{type,id:+arg}:type==='artist'?{type,name:arg}:{type});
    }else if(btn.dataset.action){
      if(btn.dataset.action==='art')viewArt(btn,{title:other.querySelector('h1').textContent,cover:btn.dataset.image});
      else if(btn.dataset.action==='play-all')selectTrack(visibleSongs[0],visibleSongs);
      else if(btn.dataset.action==='edit')editProfile(btn);
      else if(btn.dataset.action==='new')createPlaylist(btn);
      else if(btn.dataset.action==='rename')renamePlaylist(btn,getList(view.id));
    }
  });
  for(const holder of [trackRoot,other])holder.addEventListener('click',e=>{
    const row=e.target.closest('[data-track]');
    if(!row)return;
    const id=+row.dataset.track,btn=e.target.closest('button');
    if(btn?.matches('.rowArtist'))go({type:'artist',name:songs[id].artist});
    else if(btn?.matches('.rowMore'))songMenu(btn,id);
    else if(btn?.matches('.rowSave'))toggleSave(id);
    else if(id===state.current)togglePlay();
    else selectTrack(id,holder===trackRoot?albumIds:visibleSongs);
  });


  // Popups live in design space, so pointer anchors track both fit and DPR changes.
  let popup=null,anchor=null,backdrop=null;
  const popChildren=()=>Array.from(popup.querySelectorAll('button,input'));
  function dismiss(restore=true){
    if(!popup)return;
    const source=anchor;
    source?.setAttribute('aria-expanded','false');
    if(backdrop) for(const el of stage.querySelectorAll(':scope > header,:scope > main,:scope > aside,:scope > footer'))el.inert=false;
    popup.remove();backdrop?.remove();
    popup=null;anchor=null;backdrop=null;
    if(restore && source?.isConnected)source.focus({preventScroll:true});
  }
  function openPopup(button,role,title,html,classes=''){
    if(anchor===button){dismiss();return false;}
    dismiss(false);
    anchor=button;
    anchor.setAttribute('aria-expanded','true');
    popup=document.createElement('div');
    popup.id='popup';popup.className=classes;popup.classList.add('zb-sheet');
    popup.setAttribute('role',role);
    popup.setAttribute('aria-label',title);
    if(role==='dialog'){
      backdrop=document.createElement('div');
      backdrop.id='popupShield';backdrop.classList.add('zb-scrim');
      stage.append(backdrop);
      popup.setAttribute('aria-modal','true');
      for(const el of stage.querySelectorAll(':scope > header,:scope > main,:scope > aside,:scope > footer'))el.inert=true;
    }
    popup.innerHTML=html;stage.append(popup);
    if(role==='menu'){
      const r=anchor.getBoundingClientRect(),b=stage.getBoundingClientRect();
      const scale=designWidth/b.width;
      const left=Math.min(designWidth-popup.offsetWidth-25,Math.max(25,(r.left-b.left)*scale));
      const below=(r.bottom-b.top)*scale+12;
      const top=below+popup.offsetHeight<designHeight-10?below:Math.max(22,(r.top-b.top)*scale-popup.offsetHeight-12);
      popup.style.left=left+'px';popup.style.top=top+'px';
    }
    const first=popup.querySelector('input')||popChildren()[0];
    first.focus({preventScroll:true});
    if(first.matches('input'))first.select();
    return true;
  }
  document.addEventListener('pointerdown',e=>{
    if(popup&&!popup.contains(e.target)&&!anchor.contains(e.target))dismiss(!!backdrop);
  },true);
  document.addEventListener('focusin',e=>{
    if(popup&&!backdrop&&!popup.contains(e.target)&&!anchor.contains(e.target))dismiss(false);
  });
  document.addEventListener('keydown',e=>{
    if(!popup || !$('bgMenu').hidden)return;
    if(e.key==='Escape'){
      e.preventDefault();e.stopPropagation();dismiss();return;
    }
    const items=popChildren(),i=items.indexOf(document.activeElement);
    if(e.key==='Tab'){
      if(!backdrop){dismiss();return;}
      if(e.shiftKey&&i===0 || !e.shiftKey&&i===items.length-1){
        e.preventDefault();items[e.shiftKey?items.length-1:0].focus();
      }
    }
    if(backdrop)return;
    const next={ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length,Home:0,End:items.length-1};
    if(e.key in next){e.preventDefault();items[next[e.key]].focus();}
  });
  for (const el of [trackRoot,listRoot,other])el.addEventListener('scroll',()=>{
    if(anchor&&!backdrop&&el.contains(anchor))dismiss(false);
  });
  function menu(button,title,items){
    const html='<strong class="popTitle">'+esc(title)+'</strong>'+items.map(([name,action,radio],i)=>
      '<button data-choice="'+i+'" role="'+(radio===undefined?'menuitem':'menuitemradio" aria-checked="'+radio)+'">'+esc(name)+'</button>').join('');
    if(!openPopup(button,'menu',title,html))return;
    popup.addEventListener('click',e=>{
      const choice=e.target.closest('[data-choice]');
      if(!choice)return;
      const action=items[+choice.dataset.choice][1];
      dismiss();action();
    });
  }
  function dialog(button,title,body,primary,action,classes=''){
    const html='<form><h2>'+esc(title)+'</h2>'+body+'<div class="popActions">'+
      '<button type="button" data-cancel>Cancel</button><button class="mainAction" type="submit">'+esc(primary)+'</button></div></form>';
    if(!openPopup(button,'dialog',title,html,classes))return;
    popup.querySelector('[data-cancel]').onclick=()=>dismiss();
    popup.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const field=popup.querySelector('input');
      if(field && !field.value.trim()){field.focus();return;}
      dismiss();action(field?.value.trim());
    };
  }
  const nameField=(id,text,value='')=>'<label for="'+id+'">'+text+'</label><input id="'+id+'" value="'+esc(value)+'" type="text" maxlength="48" required autocomplete="off">';
  function createPlaylist(btn,ids=[]){
    dialog(btn,'Create playlist',nameField('playlistName','Playlist name','My Playlist '+(1+lists.filter(l=>l.custom).length)),'Create',name=>{
      const id=lists.length;
      lists.splice(1,0,{id,name,ids:ids.slice(),cover:'playlist-chill-vibes.png',owner:'oceanic',custom:true});
      if(state.collapsed)$('collapse').click();
      renderLists();listRoot.scrollTop=0;updateLists();
      go({type:'list',id});notice('Created '+name);
    });
  }
  function renamePlaylist(btn,l){
    dialog(btn,'Rename playlist',nameField('playlistName','Playlist name',l.name),'Save',name=>{
      l.name=name;renderLists();showView(true);notice('Playlist renamed');
    });
  }
  function editProfile(btn){
    dialog(btn,'Edit profile',nameField('displayName','Display name',state.user),'Save',name=>{
      state.user=name.slice(0,24);
      $('profile').querySelector('span').textContent=state.user;
      label('profile','Profile for '+state.user);
      renderLists();showView(true);notice('Profile updated');
    });
    $('displayName').maxLength=24;
  }
  function addToPlaylist(btn,ids){
    menu(btn,'Add to playlist',[
      ['New playlist',()=>createPlaylist(btn,ids)],
      ...lists.filter(l=>l.owner==='oceanic').map(l=>[l.name,()=>{
        const fresh=ids.filter(id=>!l.ids.includes(id));
        l.ids.push(...fresh);
        if(view.type==='list'&&l.id===view.id || view.type==='library')showView(true);
        notice(fresh.length?'Added to '+l.name:'Already in '+l.name);
      }])
    ]);
  }
  function viewArt(btn,s){
    const name=s.id<12?albumName:s.title;
    const html='<img src="'+art(s.cover)+'" alt="'+esc(name)+'"><button aria-label="Close artwork" data-cancel>×</button>';
    if(openPopup(btn,'dialog',name,html,'lightbox'))popup.querySelector('button').onclick=()=>dismiss();
  }
  function songMenu(btn,id){
    const s=songs[id];
    const items=[
      ['Add to playlist',()=>addToPlaylist(btn,[id])],
      ['Go to artist',()=>go({type:'artist',name:s.artist})],
      [id<12?'Go to album':'View song',()=>go(id<12?{type:'album'}:{type:'song',id})],
      ['Play next',()=>{
        state.replayNext=id===state.current;
        if(!state.replayNext){
          state.order=state.order.filter(x=>x!==id);
          state.order.splice(state.order.indexOf(state.current)+1,0,id);
          if(!state.queue.includes(id))state.queue.push(id);
        }
        notice('Up next • '+s.title);
      }]
    ];
    if(view.type==='list'&&getList(view.id).owner==='oceanic')items.push(['Remove from playlist',()=>{
      const l=getList(view.id);
      l.ids=l.ids.filter(x=>x!==id);showView(true);notice('Removed from '+l.name);
    }]);
    menu(btn,s.title,items);
  }
  click('cover',()=>viewArt($('cover'),songs[0]));
  click('nowCover',()=>viewArt($('nowCover'),songs[state.current]));
  click('create',()=>createPlaylist($('create')));
  click('add',()=>addToPlaylist($('add'),[state.current]));
  click('albumMore',()=>menu($('albumMore'),albumName,[
    ['Add to playlist',()=>addToPlaylist($('albumMore'),albumIds)],
    ['Go to artist',()=>go({type:'artist',name:'Rihanna'})],
    ['Download album',downloadAlbum]
  ]));
  click('device',()=>menu($('device'),'Connect to a device',[
    'This computer','Living room','Studio headphones'
  ].map((name,i)=>[name,()=>{
    state.device=name;
    active('device',i!==0);
    label('device','Connect to a device • '+name);
    notice('Playing on '+name);
  },state.device===name])));
  click('profile',()=>menu($('profile'),state.user,[
    ['Profile',()=>go({type:'profile'})],
    ['Edit profile',()=>editProfile($('profile'))],
    ['Your Library',()=>go({type:'library'})]
  ]));
  click('bell',()=>menu($('bell'),state.read?'Notifications • All read':'Notifications',[
    ['Discover Weekly is ready',()=>go({type:'list',id:1})],
    ['Updated • Chill Vibes',()=>go({type:'list',id:2})],
    [state.read?'Mark all unread':'Mark all read',()=>{
      state.read=!state.read;
      label('bell',state.read?'Notifications, all read':'Notifications, two unread');
      notice(state.read?'All notifications read':'Notifications marked unread');
    }]
  ]));
  click('upgrade',()=>dialog($('upgrade'),state.premium?'Your Premium preview':'Explore Premium',
    '<p>'+(state.premium?'Your local Premium preview is active.':'Preview the Premium profile and badge in this player. No billing or account required.')+'</p>',
    state.premium?'End preview':'Try Premium',()=>{
      state.premium=!state.premium;
      $('upgrade').innerHTML=icon('sparkles')+(state.premium?'Premium':'Upgrade');
      label('upgrade',state.premium?'Manage Premium preview':'Upgrade');
      if(view.type==='profile')showView(true);
      notice(state.premium?'Premium preview active':'Preview ended');
    }));


  const restore=document.createElement('button');
  restore.id='restore';restore.classList.add('zb-restore');restore.hidden=true;document.body.append(restore);
  let previousButton, resume=false;
  function hideWindow(kind,source){
    dismiss(false);
    previousButton=source;
    resume=kind==='closed'&&state.playing;
    if(resume)togglePlay();
    stage.classList.add(kind);
    stage.inert=true;restore.hidden=false;
    restore.innerHTML=icon('spotify')+(kind==='closed'?'Reopen Spotify':'Restore Spotify');
    restore.focus({preventScroll:true});
    glass();
  }
  click('minimize',()=>hideWindow('minimized',$('minimize')));
  click('close',()=>hideWindow('closed',$('close')));
  click('restore',()=>{
    stage.classList.remove('minimized','closed');
    restore.hidden=true;stage.inert=false;
    previousButton?.focus({preventScroll:true});
    if(resume)togglePlay();
    glass();
  });
  label('maximize','Restore window');
  click('maximize',()=>{
    const max=stage.classList.toggle('maximized');
    label('maximize',max?'Maximize':'Restore window');
    pressed('maximize',max);
    window.dispatchEvent(new Event('resize'));glass();
    notice(max?'Window restored':'Window maximized');
  });
  function syncFullscreen(){
    const enabled=!!document.fullscreenElement||stage.classList.contains('theater');
    label('full',enabled?'Exit fullscreen':'Fullscreen');
    pressed('full',enabled);
    active('full',enabled);
    glass();
  }
  document.addEventListener('fullscreenchange',syncFullscreen);
  click('full',async()=>{
    try{
      if(stage.classList.contains('theater'))stage.classList.remove('theater');
      else if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{
      stage.classList.toggle('theater');
      notice('Theater view • Escape to exit');
    }
    syncFullscreen();
  });
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.isComposing||!$('bgMenu').hidden||popup)return;
    if(e.key==='Escape'&&stage.classList.contains('theater')){
      stage.classList.remove('theater');syncFullscreen();
    }else if(e.code==='Space' && e.target===document.body && restore.hidden){
      e.preventDefault();togglePlay();
    }
  });
  for(const id of ['add','device','profile','bell','albumMore']){
    $(id).setAttribute('aria-haspopup','menu');
    $(id).setAttribute('aria-expanded','false');
  }
  for(const id of ['cover','nowCover','upgrade','create'])$(id).setAttribute('aria-haspopup','dialog');
  $('home').setAttribute('aria-current','page');
  $('back').setAttribute('aria-disabled','true');
  $('forward').setAttribute('aria-disabled','true');
  $('other').setAttribute('aria-label','Music browser');
  $('other').tabIndex=0;
  syncFullscreen();

})();

(() => {
 const $=s=>document.getElementById(s),menu=$('bgMenu'),file=$('bgFile');
 let prev,alertTimeout;
 const original=window.zbWallpaper=new Image();original.src=wallpaper;
 let initializing=true;
 async function start(){
   if(!initializing)return;
   try{
    await Promise.all([window.setAeroBackground(original),...Array.from(document.images,im=>im.decode()),document.fonts.ready,document.fonts.load("750 123px Inter"),document.fonts.load("550 28px Albert"),document.fonts.load("675 29px Figtree"),document.fonts.load('700 125px "Aero Title"')]);
    document.body.classList.add('ready');initializing=false;window.syncGlass();presetReady();
   }catch(e){
    if(!window.zb.canvas.getContext('webgl2')?.isContextLost())throw e;
   }
 }
 window.zb.canvas.addEventListener('webglcontextrestored',()=>{if(initializing)start().catch(showError)});
 function hide(){
  if(menu.hidden)return;
  menu.hidden=true;
  if(prev&&prev.isConnected)prev.focus({preventScroll:true})
 }
 function showError(err){
  $('bgError').textContent='Could not load that background. Try a different image or video.';
  $('bgError').hidden=false;clearTimeout(alertTimeout);alertTimeout=setTimeout(()=>$('bgError').hidden=true,3800);
 }
 async function fromFile(f){
  if(!f)return;
  hide();
  const url=URL.createObjectURL(f);
  let el,isMovie=f.type.startsWith('video/')||/\.(mp4|mov|mkv|webm|ogv|avi|m4v)$/i.test(f.name);
  if(isMovie){
    el=document.createElement('video');el.muted=true;el.playsInline=true;el.loop=true;el.autoplay=true;
  }else el=new Image();
  el.src=url;
  if(isMovie)el.play().catch(()=>{});
  try{ await window.useSource(el,()=>{if(isMovie){el.pause();el.removeAttribute('src');el.load()}URL.revokeObjectURL(url)}) }
  catch(e){showError(e)}
 }
 $('chooseBg').onclick=()=>file.click();
 $('resetBg').onclick=()=>{hide();window.setAeroBackground(original).catch(showError)};
 file.onchange=()=>{fromFile(file.files[0]);file.value=''};
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))hide()},true);
 document.addEventListener('keydown',e=>{
   if(!menu.hidden&&e.key==='Escape'){hide();e.preventDefault();e.stopImmediatePropagation();return}
   if(e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target.isContentEditable||e.target.closest('input:not([type=range]),textarea,select,[contenteditable=true]'))return;
   if(e.key.toLowerCase()==='b'){
     e.preventDefault();
     if(!menu.hidden)hide();
     else{prev=document.activeElement;menu.hidden=false;$('chooseBg').focus({preventScroll:true})}
   }
 },true);
 document.addEventListener('focusin',e=>{if(!menu.hidden&&!menu.contains(e.target)){menu.hidden=true}});
 addEventListener('dragover',e=>{e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy'});
 addEventListener('drop',e=>{e.preventDefault();fromFile(e.dataTransfer.files[0])});
 start().catch(e=>{console.error(e);showError(e)});
})();
