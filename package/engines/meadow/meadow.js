// Zestier Breeze · meadow glass engine. MIT, Copyright (c) 2026 lekandigital
//
//   <script src="…/engines/meadow/meadow.js"></script>  → ZestierBreeze.engines.meadow.mount
//   import {mount} from '…/engines/meadow/meadow.mjs'
//   const zb = mount(root, {background, scene})   // background: img | video | canvas | null
//   await zb.ready; zb.setBackground(source); zb.invalidate(); zb.destroy()
//   zb.status: 'active' | 'css' ; zb.reason ; zb.scene: 'none' | 'on' | 'off' ; zb.sceneReason
//
// The engine finds the glass elements by class inside root, reads their boxes, used corner
// radii and --zb-* tokens (per element), and draws the glass on a canvas behind the DOM:
// the background, then one pass per glass level (panels, cards, controls, accents), each
// sampling the composite below it and a frosted copy of it. Text, icons and controls stay DOM.
// A scene (an example's fitted background and records) may take over the drawing while its
// own match() says the page is the one it was fitted to; otherwise the general material runs.
// The engine's programs are keyed 'zb-meadow/…' in the shared runtime; a scene must use other keys.
const ROW = 12;          // texels per element record, see glass.glsl
const CAPACITY = 192;    // elements per frame
// selector, kind (glass.glsl element()), level (pass)
const KINDS = [
  ['.zb-panel', 0, 0],
  ['.zb-card--raised', 2, 2],
  ['.zb-card', 1, 1],
  ['.zb-well', 3, 3],
  ['.zb-button--glass.zb-button--primary, .zb-nav-item[aria-current="page"]', 5, 2],
  ['.zb-search, .zb-pill, .zb-icon-button--glass, .zb-avatar:not(.zb-avatar--initial), .zb-badge, .zb-button--glass', 4, 2],
  ['.zb-bubble', 6, 3],
  ['.zb-sparkle', 7, 3],
  ['.zb-sheet', 8, 3]
];
const SELECTOR = KINDS.map(k => k[0]).join(',');
// Built from src/ by build.py. Edit the sources, not this file.
(function () {
"use strict"
const SHADERS = {
"glass": "// Zestier Breeze \u00b7 meadow glass material. MIT, Copyright (c) 2026 lekandigital\n// The winner's live-media material (Twitter-style mockup, GPT-6.3 Astra: live.glsl, bevel.glsl,\n// panels.glsl, controls.glsl, overlay.glsl), generalised. Every rectangle and radius comes from a\n// zb- element, every constant from a --zb-meadow-* token (see styles/meadow.css). Distances are\n// in element units: CSS px x the element's zoom x its --zb-scale, so the look follows --zb-scale.\nprecision highp float;\nprecision highp sampler2D;\nuniform sampler2D uSrc;    // the composite so far\nuniform sampler2D uSoft;   // the composite so far, frosted (Gaussian, --zb-meadow-glass-frost)\nuniform sampler2D uParams; // element records, then the bevel profiles\nuniform vec2 uSize;        // target size, device px\nuniform vec2 uView;        // canvas size, CSS px\nuniform int uFirst, uLast; // records drawn by this pass\nuniform int uBevel;        // first texel of the bevel profiles\nout vec4 frag;\nconst int ROW = 12;        // texels per element record (index.js)\n\nvec4 param(int i){return texelFetch(uParams,ivec2(i&255,i>>8),0);}\nvec2 pixel(){return vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)*uView/uSize;}\nvec2 uvOf(vec2 p){return vec2(p.x,uView.y-p.y)/uView;}\nvec3 scene(vec2 p){return texture(uSrc,uvOf(p)).rgb;}\nvec3 soft(vec2 p){return texture(uSoft,uvOf(p)).rgb;}\nfloat sq(float x){return x*x;}\nfloat gauss(float x,float spread){return exp(-.5*sq(x/spread));}\nfloat glow(vec2 p,vec2 center,vec2 radius){vec2 d=(p-center)/radius;return exp(-.5*dot(d,d));}\nfloat band(float t,float center,float width){return gauss(t-center,width);}\nfloat ramp(float a,float b,float t){return smoothstep(0.,1.,(t-a)/(b-a));}\nfloat cover(float dist){return ramp(.71,-.71,dist);}\nfloat rr(vec2 p,vec4 rect,float r){\n vec2 d=abs(p-(rect.xy+rect.zw)*.5)-(rect.zw-rect.xy)*.5+r;\n return length(max(d,0.))+min(0.,max(d.x,d.y))-r;\n}\nvec2 normalAt(vec2 p,vec4 rect,float r){\n vec2 d=p-clamp(p,rect.xy+r,rect.zw-r);\n return d/max(length(d),.0001);\n}\n// Per-corner radii, TL TR BL BR.\nfloat roundCorner(vec2 p,vec4 b,vec4 r){\n vec2 h=step((b.xy+b.zw)*.5,p);\n return mix(mix(r.x,r.y,h.x),mix(r.z,r.w,h.x),h.y);\n}\nvec3 shine(vec3 color,float a){return mix(color,vec3(1.),clamp(a,0.,1.));}\nvec3 gInk;   // --zb-meadow-ink of the element being drawn\nvec3 ink(vec3 color,float a){return mix(color,gInk,clamp(a,0.,1.));}\nvec3 rimLight(vec3 c,float v){return c+max(v,0.)*(1.-c)-max(-v,0.)*c;}\nvec3 tinted(vec3 c,int k){vec4 t=param(k+5);return mix(c,t.rgb,t.a);}\n\n// One element. b: box, R: radii, g: kind, unit, refraction, bevel row,\n// m: depth, haze, milk, rim inset; L: light colour, strength.\nstruct El{vec4 b;vec4 R;float u;float refr;int bevel;vec4 m;vec4 L;};\nEl load(int k){\n vec4 g=param(k+2);\n return El(param(k),param(k+1),g.y,g.z,int(g.w),param(k+3),param(k+4));\n}\n// Top sheen: strength, x (fraction of width), y (px below top), hs sizes (px).\nfloat sheen(vec2 p,El e,int k){\n vec4 s=param(k+9),t=param(k+10);\n if(s.x<=0.)return 0.;\n return s.x*glow(p,vec2(e.b.x+s.y*(e.b.z-e.b.x),e.b.y+s.z*e.u),vec2(s.w,t.x)*e.u);\n}\n\n// An inward-facing meniscus changes to outward bending just inside the lip (live.glsl).\nvec3 transmitted(vec2 p,vec2 n,float d,El e,vec2 pos){\n float lip=gauss(d+1.8,2.4);\n float slope=gauss(d+4.1,5.6);\n vec2 tangent=pos-n*dot(n,pos);\n vec2 bend=n*(.77*gauss(d+9.5,5.3)-1.23*lip-.35*slope)-tangent*(.73*gauss(d+5.,5.5)+.15*lip);\n vec2 z=p+e.refr*e.u*e.m.x*(bend*ramp(-18.,-12.,d)-.14*pos);\n return mix(scene(z),soft(z),e.m.y*(1.-.67*lip));\n}\n\n// The fitted rim profile (bevel.glsl, live branch); one row per surface type.\nvec3 bevel(El el,vec3 back,vec3 body,vec2 n,float d,float e,vec2 p){\n if(e < -4.)return body;\n float corner=2.*abs(n.x*n.y);\n vec4 axis=max(vec4(-n.x,-n.y,n.x,n.y),0.);\n axis*=axis;\n int base=uBevel+18*el.bevel;\n float o=dot(param(base+0),axis);\n float w=dot(param(base+1),axis);\n float I=dot(param(base+2),axis);\n float m=dot(param(base+3),axis);\n float s=dot(param(base+4),axis);\n float J=dot(param(base+5),axis);\n float pos=dot(param(base+6),axis);\n float width=dot(param(base+7),axis);\n float K=dot(param(base+8),axis);\n float oc=dot(param(base+9),axis);\n float shadow=dot(param(base+10),axis);\n float trans=dot(param(base+11),axis);\n vec3 tone=vec3(dot(param(base+12),axis),dot(param(base+13),axis),dot(param(base+14),axis));\n float tilt=dot(param(base+15),axis);\n float secondary=dot(param(base+16),axis);\n float inside=dot(param(base+17),axis);\n float u=-d-o,t=-e-m;\n float face=gauss(u-2.6,2.3);\n vec3 backRay=mix(back,scene(p+n*(3.5-7.*face)*el.u*el.refr),face*.6);\n vec3 wall=mix(backRay,body,max(.26,trans))+.28*tone;\n wall=rimLight(wall,tilt*(clamp(u/max(u-t,1.),0.,1.)-.5));\n vec3 exterior=back*(1.-oc*gauss(u+1.38,.63)-shadow*gauss(min(u,0.),3.58));\n vec3 color=mix(mix(exterior,wall,ramp(-.725,.725,u)),body,ramp(-.725,.725,t));\n color=rimLight(color,inside*gauss(t+1.17,.52));\n color=rimLight(color,secondary*gauss(u-1.12,.55));\n color=rimLight(color,K*gauss(u-pos,width));\n color=shine(color,I*gauss(u,w));\n color=shine(color,J*gauss(t,s));\n color=shine(color,.19*gauss(t,.55)+.12*corner*gauss(u-1.8,.77));\n color=ink(color,.15*gauss(t+.96,.62)+.12*gauss(u-1.15,.63));\n return color;\n}\nfloat innerEdge(vec2 p,El e,float rad){\n float r=e.m.w*e.u;\n return rr(p,e.b+vec4(r,r,-r,-r),max(0.,rad-r))/e.u;\n}\n\n// zb-panel: the large frame and side columns (liveFrame + frame()).\nvec3 pane(vec2 p,vec3 c,int k){\n El e=load(k);\n float rad=roundCorner(p,e.b,e.R);\n float d=rr(p,e.b,rad)/e.u;\n if(d>7.)return c;\n vec2 n=normalAt(p,e.b,rad);\n vec2 mid=.5*(e.b.xy+e.b.zw),hs=.5*(e.b.zw-e.b.xy);\n vec3 a=mix(transmitted(p,n,d,e,(p-mid)/hs),e.L.rgb,e.L.w);\n a=tinted(a*vec3(.96,.982,1.),k);\n a=shine(a,.045*gauss(d+4.,8.)+sheen(p,e,k));\n if(d< -54.)return a;\n a=bevel(e,c,a,n,d,innerEdge(p,e,rad),p);\n return mix(c,a,ramp(2.34,.5,d));\n}\n\n// zb-card: an inner plate one level above the panel (livePanel + plate()).\nvec3 plate(vec2 p,vec3 c,int k){\n El e=load(k);\n float rad=roundCorner(p,e.b,e.R);\n float d=rr(p,e.b,rad)/e.u;\n if(d>7.)return c;\n vec2 n=normalAt(p,e.b,rad);\n float bend=abs(n.x*n.y)*2.;\n vec2 mid=.5*(e.b.xy+e.b.zw),hs=.5*(e.b.zw-e.b.xy);\n vec3 t=transmitted(p,n,d,e,(p-mid)/hs);\n // The polished edge transmits a stronger, less scattered ray.\n vec3 a=tinted(mix(t,e.L.rgb,e.L.w*(1.-.54*gauss(d+3.,2.25))),k);\n float spec=(.13*max(-n.y,0.)*gauss(d+7.,11.)+.04*max(0.,-n.x))*ramp(-18.,-9.,d);\n a=shine(a,spec+.085*gauss(d+4.,9.)+sheen(p,e,k));\n if(d< -45.)return a;\n float ed=innerEdge(p,e,rad);\n a=bevel(e,c,a,n,d,ed,p);\n a=shine(a,(.16*band(d,-1.,1.1)+.27*band(ed,-.59,.73)+.16*band(d,-3.3,.65))*bend);\n a=ink(a,.045*band(d,.98,.57));\n return mix(c,a,ramp(3.64,.4,d));\n}\n\n// zb-card--raised: a lifted tile with a blue contact shadow (inset() + liveTile).\nvec3 raised(vec2 p,vec3 c,int k){\n El e=load(k);\n float rad=roundCorner(p,e.b,e.R);\n float d=rr(p,e.b,rad)/e.u;\n if(d>23.)return c;\n float ds=rr(p-vec2(-.4,3.6)*e.u,e.b,rad)/e.u;\n c=mix(c,param(k+8).rgb,gauss(max(0.,ds),4.23)*.152+band(d,1.15,.76)*.134);\n if(d>1.25)return c;\n vec2 n=normalAt(p,e.b,rad);\n vec2 mid=.5*(e.b.xy+e.b.zw),hs=.5*(e.b.zw-e.b.xy);\n vec3 a=tinted(mix(transmitted(p,n,d,e,(p-mid)/hs),e.L.rgb,e.L.w),k);\n float h=e.b.w-e.b.y;\n a=shine(a,.09+.22*ramp(e.b.w-16.*e.u,e.b.y+e.u,p.y));\n float y=ramp(e.b.w-53.*e.u,e.b.y+4.*e.u,p.y);\n a=shine(a,band(d,-1.35,3.37)*(.078+.19*y)+band(d,-.1,.61)*(.60+.18*y));\n a=shine(a,.42*glow(p,e.b.xy+vec2(8.,6.)*e.u,vec2(10.,9.)*e.u)+.54*glow(p,e.b.zw-vec2(12.,7.)*e.u,vec2(17.,13.)*e.u));\n a=shine(a,.12*glow(p,e.b.zw-vec2(25.,16.)*e.u,vec2(34.,15.)*e.u));\n return mix(c,a,cover(d-.23));\n}\n\n// zb-well: one level deeper than its card; samples the card (liveSquare).\nvec3 well(vec2 p,vec3 c,int k){\n El e=load(k);\n float rad=roundCorner(p,e.b,e.R);\n float d=rr(p,e.b,rad)/e.u;\n if(d>13.)return c;\n float off=rr(p-vec2(.45,2.4)*e.u,e.b,rad)/e.u;\n c=ink(c,.064*gauss(max(0.,off),2.81)+.067*band(d,.79,.58));\n vec2 n=normalAt(p,e.b,rad);\n vec2 z=p+e.refr*e.u*n*ramp(-13.,-10.,d)*(2.6*gauss(d+6.,3.)-4.4*gauss(d+1.,2.));\n float s=2.*e.u;\n vec3 a=.4*scene(z)+.15*(scene(z+vec2(s,0.))+scene(z-vec2(s,0.))+scene(z+vec2(0.,s))+scene(z-vec2(0.,s)));\n a=tinted(mix(a,e.L.rgb,e.L.w),k);\n a=shine(a,.81*band(d,.0,.57)+.094*band(d,-1.,2.)+.07*max(0.,-n.y)*ramp(-13.,-7.,d));\n return mix(c,a,cover(d-.32));\n}\n\n// Round and capsule controls: search, pills, glass icon buttons, avatars, badges (liveInlay,\n// lensRay). accent: the selected navigation lens and primary buttons, coloured by --zb-accent.\nvec3 lens(vec2 p,vec3 c,int k,bool accent){\n El e=load(k);\n vec2 mid=.5*(e.b.xy+e.b.zw),hs=.5*(e.b.zw-e.b.xy);\n float ry=min(hs.x,hs.y),hl=max(0.,hs.x-hs.y);\n float rad=min(roundCorner(p,e.b,e.R),ry);\n float d=rr(p,e.b,rad)/e.u;\n if(d>6.)return c;\n float ds=rr(p-vec2(0.,1.6)*e.u,e.b,rad)/e.u;\n c=ink(c,(accent?.16:.07)*gauss(max(0.,ds),2.2)+.05*band(d,.9,.6));\n if(d>1.)return c;\n vec2 q=p-mid;\n float inside=-d*e.u;\n // lensPoint(): the face bends rays towards the axis, the lip bends them out.\n vec2 qa=q-vec2(clamp(q.x,-hl,hl),0.);\n vec2 n=qa/max(length(qa),.001);\n vec2 z=p-e.refr*(qa*.11+e.u*n*(5.3*gauss(inside/e.u-2.1,2.65)-1.9*gauss(inside/e.u-8.,3.5)));\n z.x-=e.refr*e.u*q.x/(hl+ry)*3.8*gauss(inside/e.u-4.,5.);\n vec3 ray=mix(scene(z),soft(z),e.m.y+.2*clamp(inside/ry,0.,1.));\n float Y=clamp(q.y/ry,-1.,1.);\n vec3 a;\n if(accent){\n   vec3 A=param(k+6).rgb;\n   vec3 base=mix(A*vec3(.72,.78,.9),mix(A,vec3(.62,.9,1.),.42),sq(Y));\n   base=mix(base,mix(A,vec3(1.),.5),.55*ramp(.15,1.,Y));\n   a=mix(base,ray,e.L.w);\n   a=shine(a,.34*gauss(Y+.62,.22)*(1.-sq(clamp(q.x/(hl+ry),-1.,1.))));\n }else{\n   a=mix(ray,e.L.rgb,e.L.w);\n   a=shine(a,.11+.24*gauss(q.y+.84*ry,.46*ry));\n }\n a=tinted(a,k);\n float up=max(0.,-Y),lo=max(0.,Y);\n a=shine(a,(.30*up+.10)*band(d,-1.,.7));\n a=ink(a,.10*lo*band(d,-.6,.6));\n return mix(c,a,cover(d));\n}\n\n// zb-bubble: a suspended drop (acBubble, live branch).\nfloat acG(vec2 d,vec2 w){vec2 u=d/w;return exp(-.5*dot(u,u));}\nfloat acBand(float d,float w){return exp(-.5*d*d/(w*w));}\nvec3 drop(vec2 p,vec3 c,int k){\n El e=load(k);\n vec2 mid=.5*(e.b.xy+e.b.zw),axes=.5*(e.b.zw-e.b.xy);\n float radius=(axes.x+axes.y)*.5;\n vec2 dd=p-mid;\n if(dot(dd,dd)>sq(radius+2.*e.u))return c;\n vec2 v=dd/axes;\n float r2=dot(v,v),r=sqrt(r2),a=e.u/radius;\n float outer=1.-smoothstep(1.-.7*a,1.+.86*a,r);\n vec3 refracted=scene(mix(p,mid+dd*(.61-.5*r2)+radius*vec2(.09,-.12)*r2,e.refr));\n vec3 b=mix(c,refracted,.64);\n vec3 body=b*e.L.rgb+vec3(.015,.05,.088);\n float south=smoothstep(.10,.55,v.y);\n body=ink(body,.22*acBand(r-.93,.07)*(1.-south));\n body+=vec3(0.,.067,.048)*acBand(r-.914,.062)*south;\n body=shine(body,.8*acG(v-vec2(-.42,-.46),vec2(.17,.13))+.35*acG(v-vec2(.45,.55),vec2(.12,.09)));\n body=mix(body,vec3(.95,.97,1.),.06*acBand(r-1.012,.019));\n return mix(c,tinted(body,k),outer*e.L.w);\n}\n\n// zb-sparkle: a four-ray glint (acGlint).\nvec2 acRotate(vec2 d,vec2 axis){vec2 u=normalize(axis);return vec2(dot(d,u),dot(d,vec2(-u.y,u.x)));}\nvec3 sparkle(vec2 p,vec3 c,int k){\n El e=load(k);\n vec2 mid=.5*(e.b.xy+e.b.zw);\n float size=.25*min(e.b.z-e.b.x,e.b.w-e.b.y)/e.u;\n vec2 u=acRotate((p-mid)/(e.u*max(size,.05)),vec2(.24,1.));\n float g=.31*acG(u,vec2(1.58))+.38*acG(u,vec2(4.1))+.22*acG(u,vec2(7.8))+.096*acG(u,vec2(9.,.74))+.079*acG(u,vec2(.83,8.));\n return mix(c,e.L.rgb,min(1.,e.L.w*g));\n}\n\n// zb-sheet: HTML dialogs and posts. CSS draws the body; this bends and lights the rim (sheetEdge).\nvec3 sheet(vec2 p,vec3 c,int k){\n El e=load(k);\n float rad=roundCorner(p,e.b,e.R);\n float edge=rr(p,e.b,rad)/e.u;\n if(edge>1.5||edge< -12.)return c;\n vec2 n=normalAt(p,e.b,rad);\n float shift=9.6*band(edge,-2.,3.25)-3.2*band(edge,-6.,2.);\n vec3 light=scene(p-n*shift*e.u*e.refr);\n float glint=band(edge,-1.7,.63)*(.5-.37*n.y);\n c=mix(c,light,cover(edge)*.79*ramp(-12.,-6.,edge));\n c=ink(c,.16*band(edge,-3.6,1.08)+.13*band(edge,.73,.5));\n return shine(c,glint+.36*band(edge,-4.4,.65));\n}\n\nvec3 element(vec2 p,vec3 c,int k){\n int kind=int(param(k+2).x);\n gInk=param(k+7).rgb;\n if(kind==0)return pane(p,c,k);\n if(kind==1)return plate(p,c,k);\n if(kind==2)return raised(p,c,k);\n if(kind==3)return well(p,c,k);\n if(kind==4)return lens(p,c,k,false);\n if(kind==5)return lens(p,c,k,true);\n if(kind==6)return drop(p,c,k);\n if(kind==7)return sparkle(p,c,k);\n return sheet(p,c,k);\n}\nvoid main(){\n vec2 p=pixel();\n vec3 c=scene(p);\n for(int i=uFirst;i<uLast;i++){\n   int k=i*ROW;\n   vec4 b=param(k);\n   float m=24.*param(k+2).y;\n   if(p.x<b.x-m||p.y<b.y-m||p.x>b.z+m||p.y>b.w+m)continue;\n   c=element(p,c,k);\n }\n frag=vec4(clamp(c,0.,1.),1.);\n}\n"
}
// Fitted rim profiles (winner materials.json Bevel rows: frame, nav, account, composer, feed, side, lower)
const BEVEL = [[-0.03888,0.06987,0.05255,0.01725,0.6961,0.55174,0.81626,0.59042,0.26844,0.79376,0.50589,0.41093,-0.08273,-0.2122,-0.2081,-0.03902,0.58848,0.33,0.9534,0.64711,0.03687,0.20066,0.25665,0.04711,2.88658,2.68733,2.6481,2.30335,0.531,0.84871,0.85449,1.08234,0.06199,0.31998,-0.04221,0.09477,0.03974,0.05228,0.0797,0.08959,-0.00758,-0.08,0.0374,0.08149,1.0,0.66077,1.0,1.0,-0.02603,-0.10595,0.01777,-0.00757,-0.00053,0.0195,0.00598,0.00157,0.00599,0.06525,0.02147,-0.00846,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.05568,0.1652,0.07642,-0.24279,0.45779,0.6988,0.67615,0.64426,0.90423,0.81199,0.92222,0.50428,0.18177,-0.04634,-0.0947,0.16127,0.87132,0.33,0.6981,0.56709,0.26589,0.64816,0.62455,0.46595,2.73412,1.54562,2.15536,2.8713,1.2,0.60488,1.11178,0.96312,0.09965,0.05558,0.17505,0.28768,0.09297,0.03588,0.15979,0.08411,0.04059,-0.04742,0.02985,-0.08,0.523,0.66508,0.74786,1.0,-0.06497,-0.13656,-0.11081,-0.02774,-0.02218,0.02098,-0.0849,-0.00193,0.00192,0.03118,-0.03292,0.02235,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.51062,0.13992,-0.22844,0.02089,0.74308,0.84217,0.45465,0.49457,0.62881,0.95794,0.52494,0.60244,-0.12789,0.03825,-0.49181,0.25029,1.0691,0.65673,0.42696,0.39172,0.31801,0.67352,0.79848,0.55227,2.59306,2.47338,1.56055,3.10302,1.2,0.66133,1.04958,0.96231,0.43486,0.44601,0.44771,0.18585,0.04753,0.11197,0.09524,0.07692,-0.08,-0.08,-0.08,0.03911,0.02,0.24827,1.0,1.0,-0.05932,-0.04782,-0.19356,-0.09667,0.0879,0.01784,-0.09387,-0.08446,-0.01555,-0.01029,-0.1461,-0.11004,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[-0.12611,-0.09874,0.12399,0.16429,0.72569,0.44059,0.42355,0.66222,0.69601,0.88308,0.89769,0.56635,-0.28555,0.01799,-0.47245,0.31282,0.52208,0.33158,0.6118,0.60138,0.51536,0.7212,0.65948,0.48581,2.57028,2.31691,1.29288,1.98097,0.43334,0.48865,0.34,0.59238,0.14338,0.10195,0.27481,-0.01941,0.0739,0.04416,0.02599,0.04523,0.01885,-0.01318,-0.00061,0.01829,0.78647,0.60847,1.0,1.0,-0.11253,-0.04687,-0.16725,-0.10092,-0.06696,-0.00846,-0.09602,-0.05642,-0.01176,0.01644,-0.01958,-0.00437,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[-0.19741,-0.06744,0.31512,-0.08151,0.72259,0.66975,0.68886,0.35,0.68595,0.7614,0.47018,0.20909,-0.13761,0.25424,-0.1513,-0.25794,0.4994,0.57103,0.47543,0.67418,0.39227,0.24382,0.69906,0.20341,1.9533,1.83067,1.75548,2.50858,0.57427,0.56849,0.57683,0.48432,-0.00283,0.19602,0.02706,0.14759,0.07633,0.05067,0.05879,0.08478,-0.00624,-0.02649,7e-05,0.07731,0.73909,0.37697,0.79621,0.90739,-0.0249,0.05586,-0.02084,-0.1461,-0.01642,0.02259,-0.01648,-0.0614,-0.00068,0.01367,0.00428,-0.15246,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.10818,0.16368,0.18939,-0.06226,0.56161,0.50791,0.69148,0.49763,0.97907,0.94308,0.64038,0.60041,-0.06289,0.02834,-0.2669,0.27513,0.35209,0.33,0.50467,0.3899,0.75529,0.65445,0.6895,0.60392,2.65731,1.09047,2.50207,2.17538,0.64911,0.43325,1.08708,0.81943,0.05407,-0.03963,0.24165,0.06552,0.08226,0.03751,0.07444,-0.01166,-0.01029,-0.04094,0.00997,0.22977,0.48455,0.70077,0.39462,0.54564,-0.01621,-0.24,-0.05822,-0.04997,-0.01419,-0.0965,-0.02814,-0.02444,0.0085,-0.01126,0.00493,0.03609,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.14514,0.01343,0.08439,-0.46116,0.64869,0.35,0.65359,0.76991,0.84639,0.61609,0.6683,0.32876,-0.17528,0.13968,0.11316,-0.0676,0.44538,0.38915,0.81105,0.54172,0.23956,0.3772,0.26181,0.28451,2.98309,1.27552,2.22387,1.8402,1.2,0.50851,0.63194,0.56573,0.30292,0.21183,-0.06287,-0.07353,0.1386,-0.00444,0.05758,0.06355,-0.02156,0.17764,0.05354,0.03845,0.6346,1.0,0.73564,1.0,-0.06764,-0.06243,0.0259,-0.03351,-0.05086,-0.02797,0.02868,0.00666,-0.06724,-0.06008,0.02448,-0.04632,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0]]
// Zestier Breeze meadow engine: minimal WebGL 2 pass runner.
// Full-screen fragment passes into half-float targets. Textures follow the
// conventions the meadow shaders were written for: media uploads are flipped
// (row 0 = bottom), not premultiplied and never colour converted; float
// parameter tables are read with texelFetch.
const VERTEX = '#version 300 es\nin vec2 position;void main(){gl_Position=vec4(position,0.,1.);}';

function createRuntime(canvas, {preserve = true} = {}) {
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: true, preserveDrawingBuffer: preserve, powerPreference: 'high-performance'});
  if (!gl) throw Error('WebGL 2 unavailable');
  if (!gl.getExtension('EXT_color_buffer_float')) throw Error('Floating point framebuffers required');
  gl.getExtension('OES_texture_float_linear');
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function shader(type, code) {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    return s;
  }
  const vertex = shader(gl.VERTEX_SHADER, VERTEX);
  const programs = new Map();
  function program(key, body) {
    let p = programs.get(key);
    if (p) return p;
    const code = typeof body === 'function' ? body() : body;
    const fragment = shader(gl.FRAGMENT_SHADER, '#version 300 es\n' + code);
    const handle = gl.createProgram();
    gl.attachShader(handle, vertex);
    gl.attachShader(handle, fragment);
    gl.bindAttribLocation(handle, 0, 'position');
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS) && !gl.isContextLost())
      throw Error(key + '\n' + gl.getProgramInfoLog(handle) + '\n' + gl.getShaderInfoLog(fragment));
    gl.deleteShader(fragment);
    const uniforms = [];
    const n = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(handle, i);
      uniforms.push({name: info.name.replace(/\[0\]$/, ''), type: info.type, size: info.size,
        location: gl.getUniformLocation(handle, info.name)});
    }
    p = {handle, uniforms};
    programs.set(key, p);
    return p;
  }

  const empty = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, empty);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

  function sampling(filter) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  // A render target keeps its pixels until its size changes.
  function target(width = 1, height = 1) {
    const t = {texture: null, fbo: gl.createFramebuffer(), width: 0, height: 0};
    t.setSize = (w, h) => {
      w = Math.max(1, w | 0); h = Math.max(1, h | 0);
      if (w === t.width && h === t.height && t.texture) return;
      if (t.texture) gl.deleteTexture(t.texture);
      t.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      sampling(gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
      t.width = w; t.height = h;
    };
    t.dispose = () => { gl.deleteTexture(t.texture); gl.deleteFramebuffer(t.fbo); t.texture = null; };
    t.setSize(width, height);
    return t;
  }
  // Image, canvas or video. Call upload() again for new frames.
  function media(source) {
    const t = {texture: gl.createTexture(), source};
    t.upload = () => {
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, t.source);
      sampling(gl.LINEAR);
    };
    t.dispose = () => gl.deleteTexture(t.texture);
    t.upload();
    return t;
  }
  // RGBA float table, 256 texels wide.
  function table(values) {
    const h = Math.max(1, Math.ceil(values.length / 1024));
    const data = new Float32Array(h * 1024);
    data.set(values);
    const t = {texture: gl.createTexture(), width: 256, height: h};
    t.update = (v) => {
      data.fill(0); data.set(v);
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, h, gl.RGBA, gl.FLOAT, data);
    };
    gl.bindTexture(gl.TEXTURE_2D, t.texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 256, h);
    sampling(gl.NEAREST);
    t.update(values);
    t.dispose = () => gl.deleteTexture(t.texture);
    return t;
  }
  function setSize(w, h) {
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }
  // Draw one full-screen pass. dest = target or null (the canvas).
  function draw(dest, key, body, values) {
    const p = program(key, body);
    gl.useProgram(p.handle);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest ? dest.fbo : null);
    const w = dest ? dest.width : gl.drawingBufferWidth, h = dest ? dest.height : gl.drawingBufferHeight;
    gl.viewport(0, 0, w, h);
    let unit = 0;
    for (const u of p.uniforms) {
      let v = values[u.name];
      if (typeof v === 'function') v = v();
      if (u.type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v?.texture || v || empty);
        gl.uniform1i(u.location, unit++);
        continue;
      }
      if (v === undefined || v === null) continue;
      if (v.toArray) v = v.toArray();
      switch (u.type) {
        case gl.FLOAT: u.size > 1 ? gl.uniform1fv(u.location, v) : gl.uniform1f(u.location, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.location, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.location, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.location, v); break;
        case gl.INT: case gl.BOOL: u.size > 1 ? gl.uniform1iv(u.location, v) : gl.uniform1i(u.location, +v); break;
        case gl.INT_VEC4: gl.uniform4iv(u.location, v); break;
      }
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  return {gl, gpu, canvas, maxTexture, program, target, media, table, setSize, draw,
    dispose: () => { for (const p of programs.values()) gl.deleteProgram(p.handle); programs.clear(); }};
}

// Read --zb-* tokens per element. Values are parsed as numbers, number lists,
// lengths (px) or colours (any CSS colour, resolved by the browser).
let probe = null;
const colours = new Map();
function colour(text, fallback = [0, 0, 0, 0]) {
  text = (text || '').trim();
  if (!text) return fallback;
  if (colours.has(text)) return colours.get(text);
  if (!probe) {
    probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;contain:strict';
    document.documentElement.append(probe);
  }
  probe.style.color = '';
  probe.style.color = text;
  const resolved = probe.style.color ? getComputedStyle(probe).color : '';
  let rgba = fallback;
  const m = resolved.match(/^rgba?\(([^)]+)\)/), c = resolved.match(/^color\(srgb ([^)]+)\)/);
  if (m) {
    const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    rgba = [v[0] / 255, v[1] / 255, v[2] / 255, v.length > 3 ? v[3] : 1];
  } else if (c) {
    const v = c[1].split(/[\s/]+/).filter(Boolean).map(Number);
    rgba = [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
  }
  colours.set(text, rgba);
  return rgba;
}
// "1.5", "2.49px", ".005 .125 .29" -> number or array of numbers
function numbers(text) {
  const parts = (text || '').trim().split(/[\s,]+/).filter(Boolean).map(s => parseFloat(s));
  if (!parts.length || parts.some(Number.isNaN)) return null;
  return parts.length === 1 ? parts[0] : parts;
}
function token(style, name, fallback = null) {
  const v = numbers(style.getPropertyValue(name));
  return v === null ? fallback : v;
}
function colourToken(style, name, fallback) {
  return colour(style.getPropertyValue(name), fallback);
}

const MEDIA = `precision highp float;
uniform sampler2D uMedia;uniform vec2 uSize,uCrop;uniform float uHas;uniform vec3 uFill;out vec4 frag;
void main(){vec2 uv=gl_FragCoord.xy/uSize;vec3 c=uFill;
 if(uHas>.5){vec4 t=texture(uMedia,(uv-.5)*uCrop+.5);c=mix(uFill,t.rgb,t.a);}
 frag=vec4(c,1.);}`;
// Separable Gaussian, two taps per texture read (linear filtering).
const BLUR = `precision highp float;
uniform sampler2D uSrc;uniform vec2 uSize,uStep;uniform float uSigma;out vec4 frag;
void main(){vec2 uv=gl_FragCoord.xy/uSize;vec3 s=texture(uSrc,uv).rgb;float w=1.;
 int n=int(min(ceil(3.*uSigma),96.));float k=-.5/(uSigma*uSigma);
 for(int i=1;i<=96;i+=2){if(i>n)break;
  float a=exp(k*float(i*i)),b=exp(k*float((i+1)*(i+1))),o=float(i)+b/(a+b);
  s+=(a+b)*(texture(uSrc,uv+uStep*o).rgb+texture(uSrc,uv-uStep*o).rgb);w+=2.*(a+b);}
 frag=vec4(s/w,1.);}`;
// Fine film grain over the finished glass (the winner's live accents pass).
const OUTPUT = `precision highp float;
uniform sampler2D uSrc;uniform vec2 uSize,uView;uniform float uGrain;out vec4 frag;
float noise2(vec2 p){vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z)-.5;}
float grainAt(vec2 p){return noise2(p)*1.34+noise2(floor(p*.5))*.82+noise2(floor(p*.25))*.54;}
float fog(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(noise2(i),noise2(i+vec2(1.,0.)),f.x),mix(noise2(i+vec2(0.,1.)),noise2(i+vec2(1.,1.)),f.x),f.y);}
float vapor(vec2 p){return 1.48*fog(p/19.)+.92*fog(p/9.4)+.68*fog(p/4.2)+.23*fog(p/2.6);}
void main(){vec2 uv=gl_FragCoord.xy/uSize;vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)*uView/uSize;
 vec3 c=texture(uSrc,uv).rgb;if(uGrain>0.)c+=uGrain*(1.03*grainAt(p)+.89*vapor(p))/255.;frag=vec4(c,1.);}`;

const num = (cs, name, fallback) => {
  const v = numbers(cs.getPropertyValue(name));
  return v === null ? fallback : v;
};
const list = (cs, name, n, fallback) => {
  let v = numbers(cs.getPropertyValue(name));
  if (v === null) return fallback;
  if (!Array.isArray(v)) v = [v];
  return Array.from({length: n}, (_, i) => v[i] ?? fallback[i] ?? 0);
};
// A colour token: a CSS colour, or three numbers in display RGB 0..1.
const rgb = (cs, name, fallback) => {
  const text = cs.getPropertyValue(name).trim();
  if (!text) return fallback;
  const v = numbers(text);
  if (Array.isArray(v) && v.length >= 3) return v.slice(0, 3);
  return colour(text, [...fallback, 1]).slice(0, 3);
};
// Used corner radii (TL, TR, BL, BR) in CSS px of the element's own layout, after clamping.
function cornerRadii(el, cs) {
  const w = el.offsetWidth, h = el.offsetHeight;
  const r = ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map(k => parseFloat(cs['border' + k + 'Radius']) || 0);
  const f = Math.min(1, w / (r[0] + r[1] || 1), w / (r[2] + r[3] || 1), h / (r[0] + r[2] || 1), h / (r[1] + r[3] || 1));
  return r.map(v => v * f);
}

function mount(root, {engine = true, background = null, scene = null} = {}) {
  const api = {status: 'starting', reason: '', scene: scene ? 'off' : 'none', sceneReason: '', frames: 0, gpu: ''};
  const canvas = document.createElement('canvas');
  canvas.className = 'zb-engine';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block',
    zIndex: '-1', pointerEvents: 'none'});
  if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
  root.prepend(canvas);

  function fallback(reason) {
    api.status = 'css';
    api.reason = reason;
    root.dataset.zbEngine = 'css';
    canvas.remove();
    api.ready = Promise.resolve(api);
    api.setBackground = () => {};
    api.invalidate = api.destroy = () => {};
    return api;
  }
  if (!engine) return fallback('Disabled');
  let rt;
  try { rt = createRuntime(canvas); } catch (error) { return fallback(error.message); }
  api.gpu = rt.gpu;

  const base = rt.target(), ping = rt.target(), pong = rt.target(), frost = rt.target(), half = rt.target();
  const table = rt.table(new Float32Array(CAPACITY * ROW * 4 + 18 * 8 * 4));
  let glass = null, bevelRows = [], fitted = null, path = '';
  let source = background, media = null, mediaSource = null, upload = false;
  let raf = 0, destroyed = false, sizeDirty = true, lastSize = '';

  function setBackground(next) {
    if (next !== source) { source = next; mediaSource = null; }
    upload = true;
    invalidate();
  }
  function invalidate() {
    if (!raf && !destroyed) raf = requestAnimationFrame(paint);
  }
  function available(el) {
    if (!el) return false;
    if (el.localName === 'video') return el.readyState >= 2 && el.videoWidth > 0;
    if (el.localName === 'img') return el.complete && el.naturalWidth > 0;
    return el.width > 0 && el.height > 0;
  }
  function mediaSize(el) {
    return el.localName === 'video' ? [el.videoWidth, el.videoHeight] :
      el.localName === 'img' ? [el.naturalWidth, el.naturalHeight] : [el.width, el.height];
  }
  // Video frames: redraw on every presented frame while the video is the background.
  let videoTicket = 0, videoEl = null;
  function trackVideo() {
    if (videoEl && videoEl !== source) {
      if (videoEl.cancelVideoFrameCallback) videoEl.cancelVideoFrameCallback(videoTicket);
      videoEl = null;
    }
    if (videoEl || source?.localName !== 'video') return;
    videoEl = source;
    const tick = () => {
      if (videoEl !== source || destroyed) return;
      upload = true;
      invalidate();
      videoTicket = videoEl.requestVideoFrameCallback ? videoEl.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
    };
    tick();
  }

  // Element records, in pass order.
  function measure(view) {
    const out = [];
    const origin = root.getBoundingClientRect();
    const ox = origin.left + root.clientLeft, oy = origin.top + root.clientTop;
    for (const el of root.querySelectorAll(SELECTOR)) {
      const r = el.getBoundingClientRect();
      if (r.width < .5 || r.height < .5) continue;
      if (r.right < ox || r.bottom < oy || r.left > ox + view[0] || r.top > oy + view[1]) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[hidden]')) continue;
      const [, kind, level] = KINDS.find(([s]) => el.matches(s));
      const zoom = el.offsetWidth ? r.width / el.offsetWidth : 1;
      const scale = num(cs, '--zb-scale', 1);
      const u = zoom * scale;
      const px = v => v / (scale || 1);   // a token length (px at this scale) in element units
      const blur = num(cs, '--zb-blur', 10) / 10;
      const tint = colour(cs.getPropertyValue('--zb-tint'), [0, 0, 0, 0]);
      const accent = colour(cs.getPropertyValue('--zb-accent'), [8 / 255, 118 / 255, 222 / 255, 1]);
      const sheen = list(cs, '--zb-meadow-glass-sheen', 5, [0, .5, 0, 1, 1]);
      out.push({level, sigma: num(cs, '--zb-meadow-glass-frost', 0) * blur * zoom, values: [
        r.left - ox, r.top - oy, r.right - ox, r.bottom - oy,
        ...cornerRadii(el, cs).map(v => v * zoom),
        kind, u, num(cs, '--zb-refraction', 1), num(cs, '--zb-meadow-glass-bevel', 0),
        px(num(cs, '--zb-meadow-glass-depth', 6)), num(cs, '--zb-meadow-glass-haze', .9), num(cs, '--zb-meadow-glass-milk', .2), px(num(cs, '--zb-meadow-glass-rim', 5)),
        ...rgb(cs, '--zb-meadow-glass-light', [.8, .9, 1]), num(cs, '--zb-meadow-glass-milk', .2),
        tint[0], tint[1], tint[2], tint[3],
        accent[0], accent[1], accent[2], 0,
        ...rgb(cs, '--zb-meadow-ink', [.005, .125, .29]), 0,
        ...rgb(cs, '--zb-meadow-glass-shadow', [.08, .47, .8]), 0,
        sheen[0], sheen[1], sheen[2], sheen[3],
        sheen[4], 0, 0, 0
      ]});
    }
    out.sort((a, b) => a.level - b.level);   // stable: DOM order within a level
    return out.slice(0, CAPACITY);
  }

  function sizeCanvas(w, h, dpr) {
    const limit = rt.maxTexture, ratio = Math.min(dpr, limit / w, limit / h);
    const cw = Math.max(1, Math.round(w * ratio)), ch = Math.max(1, Math.round(h * ratio));
    rt.setSize(cw, ch);
    for (const t of [base, ping, pong, frost, half]) t.setSize(cw, ch);
    return [cw, ch];
  }
  function blur(src, sigma, size) {
    rt.draw(half, 'zb-meadow/blur', BLUR, {uSrc: src, uSize: size, uStep: [1 / size[0], 0], uSigma: sigma});
    rt.draw(frost, 'zb-meadow/blur', BLUR, {uSrc: half, uSize: size, uStep: [0, 1 / size[1]], uSigma: sigma});
  }
  function paintGeneric(view, dpr) {
    const size = sizeCanvas(view[0], view[1], dpr), scale = size[0] / view[0];
    const els = measure(view);
    const values = new Float32Array(table.width * table.height * 4);
    els.forEach((e, i) => values.set(e.values, i * ROW * 4));
    const bevel = els.length * ROW;
    values.set(bevelRows, bevel * 4);
    table.update(values);
    // Background, cover-fitted to the canvas.
    const cs = getComputedStyle(root);
    const fill = rgb(cs, '--zb-meadow-backdrop', [7 / 255, 57 / 255, 101 / 255]);
    let has = 0, crop = [1, 1];
    if (available(source)) {
      if (mediaSource !== source) { media?.dispose(); media = rt.media(source); mediaSource = source; upload = false; }
      else if (upload) media.upload();
      upload = false;
      const [mw, mh] = mediaSize(source), aspect = (size[0] / size[1]) / (mw / mh);
      crop = [Math.min(1, aspect), Math.min(1, 1 / aspect)];
      has = 1;
    }
    rt.draw(base, 'zb-meadow/media', MEDIA, {uMedia: has ? media : null, uSize: size, uCrop: crop, uHas: has, uFill: fill});
    let cur = base, next = ping;
    for (let i = 0; i < els.length;) {
      let j = i + 1;
      while (j < els.length && els[j].level === els[i].level && Math.abs(els[j].sigma - els[i].sigma) < 1e-3) j++;
      const sigma = els[i].sigma * scale;
      if (sigma > .05) blur(cur, sigma, size);
      rt.draw(next, 'zb-meadow/glass', () => glass, {uSrc: cur, uSoft: sigma > .05 ? frost : cur, uParams: table,
        uSize: size, uView: view, uFirst: i, uLast: j, uBevel: bevel});
      cur = next;
      next = cur === ping ? pong : ping;
      i = j;
    }
    rt.draw(null, 'zb-meadow/output', OUTPUT, {uSrc: cur, uSize: size, uView: view, uGrain: num(cs, '--zb-meadow-grain', 1)});
  }

  function paint() {
    raf = 0;
    if (destroyed || api.status === 'css' || !glass) return;
    const view = [root.clientWidth || 1, root.clientHeight || 1], dpr = window.devicePixelRatio || 1;
    const key = view.join('x') + '@' + dpr;
    if (key !== lastSize) { lastSize = key; sizeDirty = true; }
    trackVideo();
    let use = false;
    if (scene) {
      const m = scene.match({root, background: source});
      api.scene = m.ok ? 'on' : 'off';
      api.sceneReason = m.reason || '';
      use = m.ok;
      if (root.dataset.zbScene !== api.scene) root.dataset.zbScene = api.scene;   // [data-zb-scene="on"] .zb-scene-drawn
    }
    try {
      if (use) {
        fitted ??= scene.create(rt);
        if (sizeDirty || path !== 'scene' || fitted.dirty) fitted.fit(view[0], view[1], dpr);
        fitted.paint(null);
        path = 'scene';
      } else {
        paintGeneric(view, dpr);
        path = 'general';
      }
    } catch (error) {
      console.error(error);
      fallback('Rendering failed: ' + error.message);
      return;
    }
    sizeDirty = false;
    api.frames++;
  }

  const resize = new ResizeObserver(() => { sizeDirty = true; invalidate(); });
  resize.observe(root);
  const mutations = new MutationObserver(invalidate);
  mutations.observe(root, {subtree: true, childList: true, attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'aria-current', 'aria-selected', 'aria-expanded', 'aria-pressed', 'data-zb-style', 'open']});
  const onScroll = () => invalidate();
  root.addEventListener('scroll', onScroll, {capture: true, passive: true});
  window.addEventListener('resize', onScroll);
  let density = null;
  function watchDensity() {
    density = matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    density.addEventListener('change', () => { sizeDirty = true; watchDensity(); invalidate(); }, {once: true});
  }
  watchDensity();
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    fallback('WebGL context lost');
  });

  api.setBackground = setBackground;
  api.invalidate = invalidate;
  api.destroy = () => {
    destroyed = true;
    cancelAnimationFrame(raf);
    resize.disconnect();
    mutations.disconnect();
    root.removeEventListener('scroll', onScroll, {capture: true});
    window.removeEventListener('resize', onScroll);
    rt.dispose();
    canvas.remove();
    delete root.dataset.zbEngine;
    delete root.dataset.zbScene;
  };
  glass = SHADERS.glass;
  bevelRows = BEVEL.flat();
  api.status = 'active';
  root.dataset.zbEngine = 'active';
  api.ready = new Promise(resolve => requestAnimationFrame(() => { paint(); resolve(api); }));
  return api;
}

const zb = globalThis.ZestierBreeze = globalThis.ZestierBreeze || {}
zb.engines = zb.engines || {}
zb.engines.meadow = {mount, KINDS, numbers, colour, createRuntime}
})()
