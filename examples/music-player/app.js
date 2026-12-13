import {presetReady, engineEnabled} from '../../package/presets/index.js'
// Music player example · app logic. The glass is drawn by the dusk engine from the page's
// zb- elements; this file only keeps playback state and writes it to attributes.
import {playerScene} from '../../package/presets/dusk/scene.js'
;(async function start(){
  const $=id=>document.getElementById(id);
  const app=document.querySelector('.player'),artboard=app.querySelector('.artboard');
  const menu=$('background-menu'),seek=$('seek'),picker=$('file'),pane=$('lyrics-pane');
  const images={background:new Image()};
  images.background.src='assets/background.png';
  await Promise.all([images.background.decode(),app.querySelector('.zb-cover img').decode()]);

  // Fit the 1920 x 1080 reference into the window, letterboxed. Like the reference build, lay out
  // at twice the size (--zb-scale 2) and scale the artboard down: text baselines and hairlines then
  // snap to half CSS px, which is what the reference capture shows on a 2x screen.
  // ?layout=1 lays out natively at the window scale instead (sub-pixel snapping then differs from the reference).
  const LAYOUT=+new URLSearchParams(location.search).get("layout")||2;
  function resize(){
    const s=Math.min(innerWidth/1920,innerHeight/1080);
    app.style.setProperty('--zb-scale',LAYOUT);
    artboard.style.transform=`translate(${(innerWidth-1920*s)/2}px,${(innerHeight-1080*s)/2}px) scale(${s/LAYOUT})`;
  }
  addEventListener('resize',resize);
  resize();

  // ?scene=0 shows the page from the package alone: no wallpaper reconstruction, no fitted CSS.
  const scene=new URLSearchParams(location.search).get('scene')!=='0';
  if(!scene)document.getElementById('scene-fit').disabled=true;
  const glass=window.zb=ZestierBreeze.engines.dusk.mount(app,{engine:engineEnabled(),background:images.background,scene:scene?await playerScene(images.background):null});
  window.zbWallpaper=images.background;
  const tracks=window.TRACKS;
  const state={index:11,time:54,duration:166,playing:false,lyrics:true,repeat:false,shuffle:true,initial:true};
  const past=[],future=[];
  let bag=[],anchor=0,baseTime=54,drag=null,changed=true;
  const textUI=window.createText(app,{select,seek:seekTime});
  function resetBag(){
    bag=tracks.map((_,i)=>i).filter(i=>i!==state.index);
    for(let i=bag.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];
    }
  }
  resetBag();
  function setAnchor(t,now=performance.now()){
    anchor=now;state.time=baseTime=t;
    changed=true;
  }
  function switchTo(i,t=0,now=performance.now()){
    state.index=i;state.duration=tracks[i].duration;state.initial=false;state.playing=true;
    setAnchor(t,now);
  }
  function select(i){
    if(state.index!==i)past.push(state.index);
    future.length=0;
    switchTo(i);resetBag();
  }
  function navigate(dir,over=0,now=performance.now()){
    let i;
    if(dir<0 && state.shuffle){
      // Walk backward into the far end of the shuffled deck if playback
      // started here. Going forward retraces those tracks in order.
      future.push(state.index);
      if(past.length)i=past.pop();
      else{
        if(!bag.length)resetBag();
        i=bag.shift();
      }
    }else{
      if(state.shuffle){
        past.push(state.index);
        if(future.length)i=future.pop();
        else{if(!bag.length)resetBag();i=bag.pop()}
      } else {
        i=(state.index+dir+tracks.length)%tracks.length;
      }
    }
    switchTo(i,over,now);
  }
  function clock(now){
    if(!state.playing||drag!==null)return;
    state.time=baseTime+Math.max(0,now-anchor)*.001;
    while(state.time>=state.duration){
      if(state.repeat)setAnchor(state.time%state.duration,now);
      else navigate(1,state.time-state.duration,now);
    }
    changed=true;
  }
  function toggle(){
    const now=performance.now();
    clock(now);state.initial=false;state.playing=!state.playing;
    setAnchor(state.time,now);
  }
  function seekTime(t){
    state.initial=false;
    setAnchor(Math.max(0,Math.min(state.duration,t)));
  }
  // The reference shows track 12 at 54 s with the rail at 35.3 %.
  const pivot=54/166,measured=.35311;
  function mapFraction(f,a,b){
    return f<=a?f*b/a:b+(f-a)*(1-b)/(1-a);
  }
  function fraction(){
    const f=state.time/state.duration;
    return state.index===11?mapFraction(f,pivot,measured):f;
  }
  function seekAt(e){
    const rect=seek.getBoundingClientRect();
    const f=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
    seekTime(state.duration*(state.index===11?mapFraction(f,measured,pivot):f));
  }
  seek.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    seek.setPointerCapture(e.pointerId);drag=e.pointerId;seek.dataset.zbActive='true';seekAt(e);seek.focus({preventScroll:true});
  };
  seek.onpointermove=e=>{if(drag===e.pointerId)seekAt(e)};
  seek.onlostpointercapture=seek.onpointercancel=seek.onpointerup=e=>{
    if(drag!==e.pointerId)return;
    if(e.type==='pointerup')seekAt(e);
    drag=null;delete seek.dataset.zbActive;setAnchor(state.time);
  };
  seek.onkeydown=e=>{
    const step=e.shiftKey?10:5,t=state.time;
    const keys={Home:0,End:state.duration,ArrowRight:t+step,ArrowUp:t+step,ArrowLeft:t-step,ArrowDown:t-step,PageUp:t+15,PageDown:t-15};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();seekTime(keys[e.key])}
  };
  const actions={
    shuffle:()=>{state.shuffle=!state.shuffle;past.length=0;future.length=0;resetBag()},
    previous:()=>navigate(-1),play:toggle,next:()=>navigate(1),
    repeat:()=>state.repeat=!state.repeat,
    mic:()=>state.lyrics=!state.lyrics
  };
  const buttons=Array.from(app.querySelectorAll('[data-zb-icon]'));
  for(const b of buttons)b.onclick=()=>{actions[b.dataset.zbIcon]();changed=true};
  addEventListener('pointermove',()=>document.body.classList.add('moved'),{once:true});
  function timeLabel(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
  function attr(node,k,v){if(node.getAttribute(k)!==String(v))node.setAttribute(k,String(v))}
  const icon=name=>app.querySelector(`[data-zb-icon="${name}"]`);
  function render(){
    textUI.update(state);
    // Before the first interaction the reference shows the pause glyph.
    attr(icon('play'),'aria-pressed',state.initial||state.playing);
    attr(icon('play'),'aria-label',state.playing?'Pause':'Play');
    for(const [name,flag] of [['shuffle',state.shuffle],['repeat',state.repeat],['mic',state.lyrics]])attr(icon(name),'aria-pressed',flag);
    attr(seek,'aria-valuenow',state.time.toFixed(2));
    attr(seek,'aria-valuemax',state.duration);
    attr(seek,'aria-valuetext',timeLabel(state.time)+' of '+timeLabel(state.duration));
    const v=String(fraction());
    if(seek.style.getPropertyValue('--zb-value')!==v)seek.style.setProperty('--zb-value',v);
    changed=false;
  }

  // Backgrounds: the wallpaper, plain presets, or a file. Only object URLs and media
  // elements created by this page are disposed.
  let active=images.background,release=()=>{},sequence=0,activeName='original',noticeTimer;
  function notice(msg){
    const n=$('notice');n.textContent=msg;n.hidden=false;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.hidden=true,3000);
  }
  function waitMedia(el){
    if(el instanceof HTMLImageElement)return el.decode();
    if(el instanceof HTMLCanvasElement)return Promise.resolve();
    if(!(el instanceof HTMLVideoElement))throw new TypeError('Expected an image, canvas, or video element.');
    if(el.readyState>=2)return Promise.resolve();
    if(el.error)throw Error('Video could not load.');
    return new Promise((resolve,reject)=>{
      const finish=()=>{
        clearTimeout(timer);
        el.removeEventListener('loadeddata',finish);
        el.removeEventListener('error',finish);
        if(el.readyState>=2)resolve();else reject(Error('No video frame.'));
      };
      const timer=setTimeout(finish,15000);
      el.addEventListener('loadeddata',finish);el.addEventListener('error',finish);
    });
  }
  function fallBack(){
    if(active===images.background)return;
    notice('The background stopped updating.');
    replace(images.background,'original').catch(()=>{});
  }
  async function replace(el,name='',dispose=()=>{}){
    const request=++sequence;
    try{
      await Promise.all([waitMedia(el),name==='file'&&el instanceof HTMLVideoElement?el.play():undefined]);
      if(request!==sequence){dispose();return}
      await glass.setBackground(el);
    }catch(e){
      dispose();
      throw e;
    }
    if(active instanceof HTMLVideoElement)active.removeEventListener('error',fallBack);
    if(el!==active){release();release=dispose}
    active=el;activeName=name;
    if(active instanceof HTMLVideoElement)active.addEventListener('error',fallBack);
  }
  window.setAeroBackground=el=>replace(el);
  async function loadFile(file){
    if(!file)return;
    const url=URL.createObjectURL(file);
    const video=file.type.startsWith('video/')||/\.(mp4|webm|m4v|mov|ogv)$/i.test(file.name);
    const el=video?document.createElement('video'):new Image();
    const cleanup=()=>{
      if(video){el.pause();el.removeAttribute('src');el.load()}
      URL.revokeObjectURL(url);
    };
    if(video){el.muted=true;el.loop=true;el.playsInline=true}
    el.src=url;
    try{
      await replace(el,'file',cleanup);
    }catch{notice('Unable to open that file. Try another image or video.')}
  }
  addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'});
  addEventListener('drop',e=>{e.preventDefault();if(menu.open)menu.close();loadFile(e.dataTransfer.files[0])});
  picker.onchange=()=>{loadFile(picker.files[0]);picker.value=''};
  $('choose').onclick=()=>{menu.close();picker.click()};
  function preset(name){
    if(name==='original')return images.background;
    const c=document.createElement('canvas');c.width=1600;c.height=900;
    const ctx=c.getContext('2d');
    if(name==='color'){
      const g=ctx.createLinearGradient(0,0,1600,900);
      ['#ff2b3b','#ffde23','#07feed','#4b01e4'].forEach((s,i)=>g.addColorStop(i/3,s));ctx.fillStyle=g;
    }else ctx.fillStyle=name;
    ctx.fillRect(0,0,1600,900);
    const img=new Image();img.src=c.toDataURL();return img;
  }
  const choices=Array.from(menu.querySelectorAll('button'));
  menu.querySelector('.original').style.backgroundImage='url("'+images.background.src+'")';
  for(const b of choices.slice(0,-1))b.onclick=()=>{
    menu.close();replace(preset(b.dataset.bg),b.dataset.bg).catch(()=>notice('Background unavailable.'));
  };
  let restoreFocus;
  function openMenu(){
    restoreFocus=document.activeElement;
    for(const b of choices.slice(0,-1))b.setAttribute('aria-pressed',b.dataset.bg===activeName);
    menu.showModal();
    (choices.find(b=>b.dataset.bg===activeName)||choices[0]).focus();
  }
  menu.onclose=()=>{if(restoreFocus?.isConnected)restoreFocus.focus({preventScroll:true})};
  menu.onclick=e=>{
    const r=menu.getBoundingClientRect();
    if(e.target===menu&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))menu.close();
  };
  addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key.toLowerCase()==='b'&&!e.repeat){e.preventDefault();if(menu.open)menu.close();else openMenu();return}
    if(menu.open){
      const i=choices.indexOf(document.activeElement),n=choices.length;
      const next={ArrowDown:(i+1)%n,ArrowRight:(i+1)%n,ArrowUp:(i+n-1)%n,ArrowLeft:(i+n-1)%n,Home:0,End:n-1};
      if(Object.hasOwn(next,e.key)){e.preventDefault();choices[next[e.key]].focus()}
      return;
    }
    if((e.target===document.body||buttons.includes(e.target))&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();seekTime(state.time+(e.key==='ArrowLeft'?-5:5));return;
    }
    if(e.code==='Space'&&!e.repeat&&(e.target===document.body||e.target===seek)){e.preventDefault();toggle()}
  });
  function frame(now){
    clock(now);
    if(changed)render();
    requestAnimationFrame(frame);
  }
  render();
  await glass.ready;
  if(engineEnabled()&&glass.status!=='active')console.warn('Glass engine fell back to CSS: '+glass.reason);
  presetReady();
  requestAnimationFrame(frame);
})().catch(e=>{
  console.error(e);
  const note=document.getElementById('notice');note.textContent=e.message;note.hidden=false;
});
