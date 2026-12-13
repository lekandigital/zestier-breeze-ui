import {art,feed,button,glyph,element,action,menu,open,close,position,shortcutKeys,notice} from './controls.js';
import {initComposer} from './composer.js';
import {initFeed} from './feed.js';

const navigation=['Home','Search','Notifications','Messages','Explore','Bookmarks',
  'Lists','Communities','Premium','Profile','More'];
const centers=[146.14351,202,257,313,369,426,482,537,592,647,702];

export async function initUI({background}) {
  const nav=art.querySelector('nav');
  const search=art.querySelector('#search');
  const field=search.querySelector('input');
  const aside=art.querySelector('aside');
  const journal=[],messages=[],topics=['Photography','Design','Nature','Travel'];
  const pinned=new Set();
  let title='Home',query='',currentUser=null;

  const timeline=initFeed({profile,activity,refresh});
  const composer=initComposer({art,button,open,close,notice,post:data=>{
    // Scheduled delivery can happen inside another interaction. Keep the
    // current editor, its selection and open reply intact.
    const timed=!!data.scheduledAt;
    timeline.add(data,timed && title==='Home');
    if(!timed || (title==='Scheduled' && !field.value))go('Home');
    notice('Posted');
  }});
  const gear=button(art,'Background settings',1413,42,45,43,[1415,44,40,40],'zb-icon-button zb-icon-button--glass');
  gear.id='settings';
  gear.onclick=()=>settings(gear);
  function settings(anchor) {
    menu(anchor,'Background',[
      ['Choose a file',background.choose],
      ['Checkerboard',background.checker],
      ['Original wallpaper',background.original]
    ]);
  }

  function activity(name,post) {
    journal.unshift(name+' post '+post.id+(post.text?' · '+post.text.slice(0,70):''));
  }
  function profile(anchor,post) {
    const yours=post.original==null;
    open(anchor,yours?'Your profile':'Profile',body=>{
      action(body,'View posts',()=>{
        close();
        currentUser=post.original;
        go(yours?'Profile':'Author');
      });
      if(!yours)action(body,'Save a note',()=>{close();go('Messages');});
    });
  }
  function go(next) {
    title=next;
    if(next!=='Search'){
      field.value=query='';
    }
    drawView();
    if(next==='Search')field.focus();
  }
  function refresh(only) {
    if(only && only!==title)return;
    const scroll=feed.scrollTop;
    drawView();
    feed.scrollTop=scroll;
  }

  const moreOptions=[
    ['Scheduled posts',()=>go('Scheduled')],
    ['Hidden posts',()=>go('Hidden')],
    ['Saved topics',()=>go('Saved topics')],
    ['Background settings',()=>settings(gear)]
  ];
  const home=button(nav,'Aero home',53,43,70,65,[54,48,67,58]);
  home.onclick=()=>go('Home');
  const links=navigation.map((label,i)=>{
    const y=Math.round(centers[i]);
    const el=button(nav,label,54,y-24,i===2?234:284,49,[65,y-23,47,47],'zb-nav-item');
    el.onclick=()=>{
      if(label==='More')menu(el,'More',moreOptions);
      go(label);
    };
    return el;
  });
  const dot=button(nav,'View notifications',296,244,27,27,null,'zb-badge');
  dot.id='notify';
  dot.onclick=()=>go('Notifications');
  const compose=button(nav,'Compose',55,740,274,61,[131,745,53,49],'zb-button zb-button--primary zb-button--glass');
  compose.id='compose';
  compose.onclick=()=>composer.focus();
  button(nav,'Your account',39,896,244,81).onclick=()=>go('Profile');
  const account=button(nav,'Account options',287,908,60,58,[292,920,49,34]);
  account.onclick=()=>menu(account,'Account',[
    ['Profile',()=>go('Profile')],['Bookmarks',()=>go('Bookmarks')],...moreOptions.slice(0,2)
  ]);

  function drawView(){
    const all=timeline.posts.filter(p=>!p.hidden);
    const subviews={Liked:'Lists',Reposted:'Lists',Hidden:'More',Scheduled:'More',
      'Saved topics':'More',Author:'Profile'};
    const index=navigation.indexOf(subviews[title]||title);
    links.forEach((link,i)=>{
      if(i===index)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    const view={title,onBack:()=>go('Home')};
    switch(title) {
      case 'Home': view.title='';view.items=all;view.empty='No posts to show';break;
      case 'Search':
        view.title=query?'Search results for “'+query+'”':'Search posts';
        view.empty=query?'No matching posts':'Type in the search bar and press Enter.';
        view.items=query?all.filter(p=>[p.text,p.location,...(p.poll?.options||[]),...p.replies]
          .some(s=>s?.toLowerCase().includes(query.toLowerCase()))):[];
        break;
      case 'Notifications':
        if(!journal.length)view.empty='No activity yet';
        else view.extra=panel=>journal.forEach(text=>element(panel,'p','',text));
        break;
      case 'Messages':
        view.extra=panel=>{
          const history=element(panel,'div');
          const form=element(panel,'form');
          const input=element(form,'input','zb-field');
          input.placeholder='Write a note to yourself';
          input.setAttribute('aria-label','Message');
          input.required=true;
          element(form,'button','zb-button zb-button--primary','Save note');
          for(const message of messages)element(history,'p','',message);
          form.onsubmit=e=>{
            e.preventDefault();
            const text=input.value.trim();
            if(!text)return;
            messages.push(text);
            element(history,'p','',text);
            input.value='';
            input.focus();
          };
        };
        break;
      case 'Explore':
        view.extra=panel=>topics.forEach(topic=>action(panel,topic,()=>find(topic)));
        view.items=all.filter(p=>p.audience==='Everyone');
        break;
      case 'Lists':
        view.extra=panel=>['Liked','Reposted','Bookmarks'].forEach(v=>action(panel,v,()=>go(v)));
        break;
      case 'Bookmarks': case 'Liked': case 'Reposted':
        view.items=all.filter(p=>p[{Bookmarks:'saved',Liked:'liked',Reposted:'reposted'}[title]]);
        view.empty='Nothing here yet';
        break;
      case 'Communities':
        view.title='Communities · Followers';
        view.items=all.filter(p=>p.audience==='Followers');
        view.empty='Posts shared with followers appear here.';
        break;
      case 'Premium':
        view.extra=panel=>{
          element(panel,'p','','Appearance');
          action(panel,'Change background',()=>settings(gear));
          const root=document.querySelector('main');
          const motion=action(panel,'Reduce motion',()=>{
            if(root.dataset.zbMotion)delete root.dataset.zbMotion;else root.dataset.zbMotion='reduce';
            motion.setAttribute('aria-pressed',!!root.dataset.zbMotion);
          });
          motion.setAttribute('aria-pressed',!!root.dataset.zbMotion);
        };
        break;
      case 'Profile': case 'Author':
        view.title=title==='Profile'?'Your posts':'Posts by this author';
        view.items=all.filter(p=>title==='Profile'?p.original==null:p.original===currentUser);
        view.empty='No posts yet';
        break;
      case 'More':
        view.title='';
        view.items=all;
        break;
      case 'Hidden':
        view.extra=panel=>{
          for(const p of timeline.posts.filter(p=>p.hidden)){
            action(panel,'Restore post '+p.id,()=>{p.hidden=false;go('Home');});
          }
          if(!panel.children.length)element(panel,'p','','No hidden posts');
        };
        break;
      case 'Scheduled':
        view.extra=panel=>{
          for(const p of composer.publications)
            element(panel,'p','',new Date(p.scheduledAt).toLocaleString()+' · '+(p.text||'Attachment'));
          if(!panel.children.length)element(panel,'p','','No scheduled posts');
        };
        break;
      case 'Saved topics':
        view.extra=panel=>{
          for(const t of pinned)action(panel,t,()=>find(t));
          if(!pinned.size)element(panel,'p','','No saved topics');
        };
        break;
    }
    timeline.show(view);
  }

  function find(term){
    field.value=query=term.trim();
    go('Search');
  }
  function clearSearch(){
    if(!field.value && title!=='Search')return false;
    const active=document.activeElement===field;
    field.value=query='';
    if(title==='Search')go('Home');
    if(active)field.focus();
    return true;
  }
  search.onsubmit=e=>{e.preventDefault();find(field.value);};
  shortcutKeys(background,clearSearch,()=>{
    const topics=document.querySelector('#topics');
    if(!topics)return false;
    topics.remove();
    arrow.setAttribute('aria-expanded','false');
    arrow.focus({preventScroll:true});
    return true;
  });

  const card=button(aside,'Featured card',1131,178,312,131,null,'zb-card zb-card--raised');
  card.id='feature';
  card.onclick=()=>open(card,'Discover',body=>{
    action(body,'Explore topics',()=>{close();go('Explore');});
    action(body,'Saved topics',()=>{close();go('Saved topics');});
  });
  for(const y of [322,422,530,635,764])glyph(aside,[1132,y-2,310,6]);
  const hidden=new Set();
  const topicButtons=topics.map((topic,i)=>{
    const y=[349,450,556,661][i];
    const b=button(aside,topic+' options',1401,y-19,45,38,[1406,y-9,34,18]);
    b.onclick=()=>menu(b,topic,[
      ['Search posts',()=>find(topic)],
      [pinned.has(topic)?'Unsave topic':'Save topic',()=>{
        if(pinned.has(topic))pinned.delete(topic);else pinned.add(topic);
        notice(pinned.has(topic)?'Topic saved':'Topic removed');
        refresh('Saved topics');
      }],
      ['Dismiss',()=>{
        hidden.add(i);
        b.hidden=true;
        if(document.querySelector('#topics')){
          arrow.click();arrow.click();
        }
        arrow.focus({preventScroll:true});
        notice('Topic dismissed');
      }]
    ]);
    return b;
  });
  const arrow=button(aside,'More topics',1403,776,36,35,[1405,781,32,25],'zb-icon-button zb-icon-button--glass zb-icon-button--rotates');
  arrow.id='more-topics';
  arrow.setAttribute('aria-expanded','false');
  arrow.onclick=()=>{
    const existing=document.querySelector('#topics');
    arrow.setAttribute('aria-expanded',!existing);
    if(existing){existing.remove();return;}
    const panel=element(aside,'div','zb-sheet zb-sheet--inline');
    panel.id='topics';
    action(panel,'Explore all topics',()=>go('Explore'));
    action(panel,'Saved topics',()=>go('Saved topics'));
    if(hidden.size)action(panel,'Restore dismissed topics',()=>{
      for(const i of hidden)topicButtons[i].hidden=false;
      hidden.clear();
      arrow.click();
    });
  };
  // Maintain a useful tab order even when the feed is rebuilt. The decorative
  // glass surfaces stay first so the controls paint on top of them.
  art.append(search,gear);
  for(const child of [...art.children]){
    if(![nav,search,gear,feed,aside].includes(child) && !child.id.startsWith('g-'))art.append(child);
  }
  art.append(feed,aside);
  trackPopup();
  go('Home');
  const icons=new Image();
  icons.src=devicePixelRatio>1?'assets/icons@2x.png':'assets/icons.png';
  await icons.decode();
}

// The engine and the scene read the glass geometry from the DOM. Keep an open popup next
// to its anchor when the artboard is rescaled.
function trackPopup() {
  new MutationObserver(position).observe(art,{attributes:true,attributeFilter:['style']});
}
