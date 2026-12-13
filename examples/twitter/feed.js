import {element,button,glyph,action,menu,open,close,notice,feed,position} from './controls.js';

// Offsets preserve the four non-uniform rows, including the empty tail.
const rows=[
  {y:271,h:138,avatar:323.94,more:306,actions:380,rule:408},
  {y:409,h:169,avatar:457.52,more:438,actions:551,rule:577},
  {y:578,h:213,avatar:627.38,more:608,actions:764,rule:790},
  {y:791,h:211,more:819}
];
function entry(fields) {
  return {liked:false,reposted:false,saved:false,replies:[],...fields};
}
const actions=['Reply','Repost','Like','View activity','Share'];
const positions=[506,636,765,899,1042];

function content(parent,post) {
  const byline=element(parent,'div','zb-title','You');
  element(byline,'span','zb-meta','  ·  '+[post.audience,post.location].filter(Boolean).join('  ·  '));
  if(post.text)element(parent,'p','zb-text',post.text);
  if(post.media) {
    const video=post.media.type==='video';
    const media=element(parent,video?'video':'img','zb-cover');
    media.src=post.media.url;
    if(video){media.controls=true;media.playsInline=true;media.setAttribute('aria-label','Post video');}
    else media.alt='Attached image';
  }
  if(post.poll) {
    const poll=post.poll;
    const choices=poll.options.map((choice,i)=>action(parent,choice,()=>{
      if(poll.selected!=null)poll.votes[poll.selected]--;
      poll.selected=poll.selected===i?null:i;
      if(poll.selected!=null)poll.votes[i]++;
      reflect();
    },'zb-option'));
    function reflect(){
      choices.forEach((node,i)=>{
        node.setAttribute('aria-pressed',poll.selected===i);
        node.textContent=poll.options[i]+(poll.selected!=null?'  ·  '+poll.votes[i]:'');
      });
    }
    reflect();
  }
}

function share(anchor,post) {
  open(anchor,'Share post',body=>{
    const field=element(body,'textarea','zb-field');
    field.setAttribute('aria-label','Share text');
    field.readOnly=true;
    field.value=post.text||post.poll?.options.join(' / ')||'Aero post '+post.id;
    field.rows=2;
    action(body,'Copy text',async()=>{
      try { await navigator.clipboard.writeText(field.value); close(); notice('Copied to clipboard'); }
      catch { field.focus(); field.select(); notice('Press Ctrl or ⌘ and C to copy'); }
    },'zb-button zb-button--primary');
  });
}

function reply(anchor,post,onReply) {
  open(anchor,'Replies',body=>{
    for(const message of post.replies)element(body,'p','',message);
    const form=element(body,'form');
    const field=element(form,'textarea','zb-field');
    field.required=true;
    field.setAttribute('aria-label','Write a reply');
    const submit=element(form,'button','zb-button zb-button--primary','Reply');
    field.onkeydown=e=>{
      if((e.ctrlKey||e.metaKey) && e.key==='Enter')submit.click();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const text=field.value.trim();
      if(!text)return field.focus();
      post.replies.push(text);
      onReply();
      close();
      notice('Reply added');
    };
  });
}

export function initFeed({profile,activity,refresh}) {
  const posts=rows.map((_,i)=>entry({id:i+1,original:i}));
  let number=posts.length;
  // Rows can change height when attachments load; the engine redraws on resize.
  const resize=new ResizeObserver(()=>window.zb?.invalidate());
  function reset(){
    resize.disconnect();
    feed.replaceChildren();
    feed.scrollTop=0;
  }
  function add(data,insert){
    posts.unshift(entry({id:++number,...data}));
    activity('Posted',posts[0]);
    if(insert){
      feed.querySelector('.feed-panel')?.remove();
      const row=render(posts[0]);
      feed.prepend(row);
      resize.observe(row);
      if(feed.scrollTop>0)feed.scrollTop+=row.offsetHeight;
      position();
    }
  }
  function render(post) {
    const template=rows[post.original];
    const row=element(feed,'article','zb-row'+(template?'':' zb-row--card'));
    row.setAttribute('aria-label','Post '+post.id);
    const dotsY=template?template.more-template.y:31;
    if(template){
      row.style.height=template.h+'px';
      if(template.rule)glyph(row,[400,template.rule-2,686,6],3,template.rule-template.y-2);
    }else content(row,post);
    if(!template || template.avatar){
      const center=template?template.avatar-template.y:52;
      const avatar=button(row,'View profile',24,center-31,62,62);
      avatar.className='zb-avatar'+(template?'':' zb-avatar--initial');
      if(template)avatar.dataset.row=post.original;
      if(!template)avatar.textContent='Y';
      avatar.onclick=()=>profile(avatar,post);
    }
    const dots=button(row,'Post options',636,dotsY-19,42,38);
    glyph(dots,[1037,(template?.more||306)-10,34,20],4,9);
    dots.classList.toggle('zb-icon-button--marked',post.saved);
    dots.onclick=()=>menu(dots,'Post options',[
      [post.saved?'Remove bookmark':'Bookmark',()=>{
        post.saved=!post.saved;
        dots.classList.toggle('zb-icon-button--marked',post.saved);
        notice(post.saved?'Bookmarked':'Bookmark removed');
        if(!post.saved)refresh('Bookmarks');
      }],
      [post.original==null?'Delete post':'Hide post',()=>{
        post.hidden=true;
        refresh();
        notice('Moved to hidden posts');
      }],
      ['Share',()=>share(dots,post)]
    ]);
    if(template && !template.actions)return;
    const btns=actions.map((label,i)=>{
      const x=positions[i]-(post.original===1 && i===3?3:0);
      const y=template?.actions||380;
      const b=button(row,label,x-418,0,42,40);
      if(template)b.style.top=y-template.y-20+'px';
      else { b.style.top='auto';b.style.bottom='9px'; }
      glyph(b,[x-18,y-15,36,30],3,5);
      return b;
    });
    const [replyBtn,repost,like,stats,shareBtn]=btns;
    function displayReplies(){
      if(post.replies.length){
        const count=replyBtn.querySelector('.zb-count')||element(replyBtn,'span','zb-count');
        count.textContent=post.replies.length;
      }
    }
    displayReplies();
    replyBtn.onclick=()=>reply(replyBtn,post,()=>{displayReplies();activity('Replied to',post);});
    for(const [btn,field,kind,name] of [[like,'liked','like','Liked'],[repost,'reposted','repost','Reposted']]){
      btn.classList.add('zb-icon-button--'+kind);
      const reflect=()=>btn.setAttribute('aria-pressed',post[field]);
      reflect();
      btn.onclick=()=>{
        post[field]=!post[field];
        reflect();
        if(post[field])activity(name,post);
        else refresh(name);
      };
    }
    stats.onclick=()=>open(stats,'Post activity',body=>{
      for(const [key,value] of [['Likes',+post.liked],['Reposts',+post.reposted],['Replies',post.replies.length]])
        element(body,'p','',key+' · '+value);
    });
    shareBtn.onclick=()=>share(shareBtn,post);
    return row;
  }
  function show({title='',items=[],empty='',extra,onBack}) {
    reset();
    if(title) {
      const header=element(feed,'div','zb-sheet zb-sheet--inline zb-heading feed-heading');
      element(header,'strong','',title);
      action(header,'×',onBack,'zb-close').setAttribute('aria-label','Return home');
    }
    if(extra || (!items.length && empty)){
      const panel=element(feed,'section','zb-sheet zb-sheet--inline zb-text--large feed-panel');
      if(extra)extra(panel);
      if(empty && !items.length)element(panel,'p','',empty);
    }
    for(const item of items)render(item);
    // Posts with attachments may change height when their files finish loading.
    for(const node of feed.children)resize.observe(node);
  }
  return {add,show,posts};
}
