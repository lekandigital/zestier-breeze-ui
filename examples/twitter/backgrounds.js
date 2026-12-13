// The UI owns only media created from files. A caller's element, playback
// state and URL always remain under the caller's control.
function media(source, url=null) {
  if (source===null) return null;
  const type=source?.localName;
  if (!['img','video','canvas'].includes(type)) {
    throw new TypeError('Expected an image, canvas, video element or null');
  }
  return {source,type,url,presented:0};
}

function available(item) {
  const el=item.source;
  if(item.type==='video') return el.readyState>=2 && el.videoWidth>0 && el.videoHeight>0;
  if(item.type==='img') return el.complete && el.naturalWidth>0;
  return el.width>0 && el.height>0;
}

function release(item) {
  if(!item?.url) return;
  const el=item.source;
  if(item.type==='video') el.pause();
  el.removeAttribute('src');
  if(item.type==='video') el.load();
  URL.revokeObjectURL(item.url);
}

export function installBackgrounds(paint, fail) {
  const file=document.querySelector('#file');
  const checker=media(new Image());
  checker.source.src='assets/checkerboard.png';

  // Allow two nominal 24 Hz periods before falling back to manual uploads
  // when a browser suspends presentation callbacks (e.g. a hidden video).
  const callbackTimeout=2000/24;
  let active=null, pending=null, preview=false;
  let frame=0, stopTracking=null, cancelPending=null;
  const shown=()=>preview ? checker : active;

  function schedule() {
    if(!frame) frame=requestAnimationFrame(redraw);
  }
  function redraw() {
    frame=0;
    const item=shown();
    if(item && !available(item)) return;
    try {
      if(!item) paint(null);
      else {
        const el=item.source;
        if(item.type==='video') paint(el,el.videoWidth,el.videoHeight);
        else if(item.type==='img') paint(el,el.naturalWidth,el.naturalHeight);
        else paint(el,el.width,el.height);
      }
    } catch(error) {
      if(error.name==='SecurityError'){
        console.warn('Aero requires an origin-clean media source.',error);
        set(null);
      }else fail(error);
    }
  }
  checker.source.addEventListener('load',()=>{ if(preview)schedule(); });

  function track() {
    stopTracking?.();
    stopTracking=null;
    const item=shown();
    if(item?.type!=='video') return;
    const video=item.source;
    const callbacks=typeof video.requestVideoFrameCallback==='function';
    let token, time=-1, stopped=false;
    function tick(now) {
      if(stopped)return;
      if(callbacks || video.currentTime!==time) {
        time=video.currentTime;
        item.presented=performance.now();
        // An embedding page can own the video. Its presentation callbacks
        // may arrive after this iframe's animation frame deadline. Upload
        // immediately in that case so a second frame cannot overtake it.
        if(now!==undefined && video.ownerDocument!==document){
          if(frame)cancelAnimationFrame(frame);
          redraw();
        }else schedule();
      }
      token=callbacks ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
    }
    tick();
    video.addEventListener('seeked',schedule);
    video.addEventListener('loadeddata',schedule);
    stopTracking=()=>{
      stopped=true;
      if(callbacks) video.cancelVideoFrameCallback(token);
      else cancelAnimationFrame(token);
      video.removeEventListener('seeked',schedule);
      video.removeEventListener('loadeddata',schedule);
    };
  }

  function discardPending() {
    cancelPending?.();
    cancelPending=null;
    release(pending);
    pending=null;
  }
  function select(next) {
    discardPending();
    preview=false;
    const previous=active;
    function commit(){
      cancelPending?.();
      cancelPending=null;
      pending=null;
      active=next;
      track();
      schedule();
      release(previous);
    }
    if(!next || available(next)) {
      commit();
      return;
    }
    // Keep displaying the current frame during decoding. Superseded load
    // events cannot replace a more recent choice, including an Escape reset.
    pending=next;
    const el=next.source;
    const event=next.type==='video'?'loadeddata':'load';
    const error=()=>{
      discardPending();
      console.warn('Could not decode background file.');
    };
    el.addEventListener(event,commit);
    el.addEventListener('error',error);
    cancelPending=()=>{
      el.removeEventListener(event,commit);
      el.removeEventListener('error',error);
    };
    track();
    schedule();
  }
  function set(source){
    if(source && pending?.source===source && !available(pending)) return;
    if(source && source===active?.source) {
      if(active.type==='img' && !available(active)){
        select(media(source));
        return;
      }
      discardPending();
      // External frame pumps may continue while the checker is displayed.
      // A playing video has its own presentation clock. A second clock
      // (an interval or the caller's RAF) can otherwise skip one decoded
      // frame and draw another twice. Paused/seeked sources still redraw.
      if(active.type==='video' && !source.paused && source.requestVideoFrameCallback
         && performance.now()-active.presented<callbackTimeout) return;
      if(!preview)schedule();
      return;
    }
    select(media(source));
  }
  function fromFile(blob) {
    if(!blob)return;
    const isVideo=blob.type.startsWith('video/') || (!blob.type && /\.(mp4|mov|webm|m4v|ogv)$/i.test(blob.name));
    if(!isVideo && blob.type && !blob.type.startsWith('image/'))return;
    const url=URL.createObjectURL(blob);
    const el=isVideo?document.createElement('video'):new Image();
    if(isVideo){
      el.loop=true;
      el.muted=true;
      el.playsInline=true;
      el.preload='auto';
    }
    el.src=url;
    select(media(el,url));
    if(isVideo)el.play().catch(error=>{
      if(pending?.source===el || active?.source===el) console.warn('Video playback failed',error);
    });
  }
  window.setAeroBackground=set;
  window.addEventListener('dragover',e=>{e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy';});
  window.addEventListener('drop',e=>{
    e.preventDefault();
    fromFile(e.dataTransfer?.files[0]);
  });
  file.addEventListener('change',()=>{
    fromFile(file.files[0]);
    file.value='';
  });
  function check(enabled){
    discardPending();
    preview=enabled;
    track();
    schedule();
  }
  window.addEventListener('pagehide',e=>{
    if(!e.persisted){
      stopTracking?.();
      discardPending();
      release(active);
    }
  });
  return {
    choose:()=>file.click(),
    checker:()=>check(true),
    toggle:()=>check(!preview),
    original:()=>set(null),
    refresh:schedule
  };
}
