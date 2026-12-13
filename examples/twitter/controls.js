// Positions are in design pixels. Each HTML button owns the corresponding
// symbol from the transparent atlas exported from our editable icons.svg.
export const art=document.querySelector('#art');
export const feed=document.querySelector('#feed');

export function element(parent,tag,classes='',text='') {
  const node=document.createElement(tag);
  if(classes)node.className=classes;
  if(text)node.textContent=text;
  parent.append(node);
  return node;
}

function place(node,x,y,width,height) {
  Object.assign(node.style,{position:'absolute',left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
}
// A symbol from the page's icon atlas (content: 1535 x 1024 at 1x and 2x), shown through
// an image box of the symbol's size.
export function glyph(parent,[gx,gy,w,h],x=gx,y=gy) {
  const icon=element(parent,'img','zb-icon');
  icon.alt='';
  icon.setAttribute('aria-hidden','true');
  icon.srcset='assets/icons.png 1x, assets/icons@2x.png 2x';
  place(icon,x,y,w,h);
  Object.assign(icon.style,{objectFit:'none',objectPosition:-gx+'px '+-gy+'px'});
  return icon;
}
export function button(parent,label,x,y,w,h,sprite,classes='zb-icon-button') {
  const node=element(parent,'button',classes);
  node.type='button';
  node.setAttribute('aria-label',label);
  place(node,x,y,w,h);
  if(sprite)glyph(node,sprite,sprite[0]-x,sprite[1]-y);
  return node;
}

export function action(parent,label,onClick,style='zb-button') {
  const node=element(parent,'button',style,label);
  node.type='button';
  node.onclick=onClick;
  return node;
}

let popup=null,noticeTimer;
export function notice(text) {
  const box=document.querySelector('#notice');
  clearTimeout(noticeTimer);
  box.textContent=text;
  noticeTimer=setTimeout(()=>box.textContent='',2100);
}
export function position() {
  if(!popup)return;
  const {anchor,dialog}=popup;
  if(!anchor.isConnected)return close(false);
  const r=anchor.getBoundingClientRect();
  const w=dialog.offsetWidth,h=dialog.offsetHeight;
  const x=r.left+r.width/2-w/2;
  const y=r.bottom+8+h>innerHeight-8 && r.top>innerHeight-r.bottom ? r.top-h-8:r.bottom+8;
  dialog.style.left=Math.max(8,Math.min(innerWidth-w-8,x))+'px';
  dialog.style.top=Math.max(8,Math.min(innerHeight-h-8,y))+'px';
}
export function close(restore=true) {
  if(!popup)return false;
  const {anchor,dialog,observer}=popup;
  popup=null;
  observer.disconnect();
  anchor.setAttribute('aria-expanded','false');
  anchor.removeAttribute('aria-controls');
  dialog.remove();
  if(restore && anchor.isConnected)anchor.focus({preventScroll:true});
  return true;
}

export function open(anchor,title,fill) {
  if(anchor===popup?.anchor){close();return;}
  close(false);
  const dialog=element(document.querySelector('main'),'section','zb-sheet popover');
  dialog.id='popup';
  dialog.setAttribute('role','dialog');
  dialog.setAttribute('aria-labelledby','popup-title');
  const header=element(dialog,'header');
  element(header,'h2','zb-title',title).id='popup-title';
  action(header,'×',()=>close(),'zb-close').setAttribute('aria-label','Close');
  const body=element(dialog,'div','popover-body');
  anchor.setAttribute('aria-expanded','true');
  anchor.setAttribute('aria-controls','popup');
  const observer=new ResizeObserver(position);
  popup={anchor,dialog,observer};
  fill(body,close);
  position();
  observer.observe(dialog);
  const field=body.querySelector('textarea,input:not([type=hidden]),select');
  const first=field || body.querySelector('button') || header.querySelector('button');
  first.focus({preventScroll:true});
  if(field)field.scrollIntoView({block:'nearest'});
}

export function menu(anchor,title,options) {
  open(anchor,title,body=>{
    for(const [label,run] of options)action(body,label,e=>{close(e.detail===0);run();});
  });
}
export function shortcutKeys(background,clearSearch,collapseTopics) {
  window.addEventListener('resize',position);
  feed.addEventListener('scroll',()=>{
    if(popup && feed.contains(popup.anchor))close(false);
  });
  window.addEventListener('pointerdown',e=>{
    if(popup && !popup.dialog.contains(e.target) && !popup.anchor.contains(e.target))close(false);
  },true);
  window.addEventListener('keydown',e=>{
    if(e.isComposing || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey)return;
    const field=e.target.matches('input,textarea,select') || e.target.isContentEditable;
    if(popup && (e.key==='Tab'||(!field && ['ArrowDown','ArrowUp'].includes(e.key)))) {
      const items=[...popup.dialog.querySelectorAll('button,input,textarea,select,a[href]')]
        .filter(el=>!el.disabled && el.getClientRects().length);
      const step=(e.key==='ArrowUp'||e.shiftKey)?-1:1;
      const next=items.indexOf(document.activeElement)+step;
      // Let the browser tab through the segments of native dates and times.
      if(e.key!=='Tab' || next<0 || next>=items.length){
        e.preventDefault();
        items[(next+items.length)%items.length]?.focus();
      }
    }
    if(e.repeat)return;
    if(e.key==='Escape') {
      e.preventDefault();
      if(close() || collapseTopics())return;
      if(field && e.target.value && !e.target.closest('#search')) {
        e.target.value='';
        e.target.dispatchEvent(new Event('input',{bubbles:true}));
      } else if(!clearSearch()) {
        if(field)e.target.blur();
        background.original();
      }
    } else if(!field && e.key.toLowerCase()==='b') {
      background.toggle();
    }
  });
}
