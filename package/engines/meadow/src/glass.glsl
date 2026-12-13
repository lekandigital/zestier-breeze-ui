// Zestier Breeze · meadow glass material. MIT, Copyright (c) 2026 lekandigital
// The winner's live-media material (Twitter-style mockup, GPT-6.3 Astra: live.glsl, bevel.glsl,
// panels.glsl, controls.glsl, overlay.glsl), generalised. Every rectangle and radius comes from a
// zb- element, every constant from a --zb-meadow-* token (see styles/meadow.css). Distances are
// in element units: CSS px x the element's zoom x its --zb-scale, so the look follows --zb-scale.
precision highp float;
precision highp sampler2D;
uniform sampler2D uSrc;    // the composite so far
uniform sampler2D uSoft;   // the composite so far, frosted (Gaussian, --zb-meadow-glass-frost)
uniform sampler2D uParams; // element records, then the bevel profiles
uniform vec2 uSize;        // target size, device px
uniform vec2 uView;        // canvas size, CSS px
uniform int uFirst, uLast; // records drawn by this pass
uniform int uBevel;        // first texel of the bevel profiles
out vec4 frag;
const int ROW = 12;        // texels per element record (index.js)

vec4 param(int i){return texelFetch(uParams,ivec2(i&255,i>>8),0);}
vec2 pixel(){return vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)*uView/uSize;}
vec2 uvOf(vec2 p){return vec2(p.x,uView.y-p.y)/uView;}
vec3 scene(vec2 p){return texture(uSrc,uvOf(p)).rgb;}
vec3 soft(vec2 p){return texture(uSoft,uvOf(p)).rgb;}
float sq(float x){return x*x;}
float gauss(float x,float spread){return exp(-.5*sq(x/spread));}
float glow(vec2 p,vec2 center,vec2 radius){vec2 d=(p-center)/radius;return exp(-.5*dot(d,d));}
float band(float t,float center,float width){return gauss(t-center,width);}
float ramp(float a,float b,float t){return smoothstep(0.,1.,(t-a)/(b-a));}
float cover(float dist){return ramp(.71,-.71,dist);}
float rr(vec2 p,vec4 rect,float r){
 vec2 d=abs(p-(rect.xy+rect.zw)*.5)-(rect.zw-rect.xy)*.5+r;
 return length(max(d,0.))+min(0.,max(d.x,d.y))-r;
}
vec2 normalAt(vec2 p,vec4 rect,float r){
 vec2 d=p-clamp(p,rect.xy+r,rect.zw-r);
 return d/max(length(d),.0001);
}
// Per-corner radii, TL TR BL BR.
float roundCorner(vec2 p,vec4 b,vec4 r){
 vec2 h=step((b.xy+b.zw)*.5,p);
 return mix(mix(r.x,r.y,h.x),mix(r.z,r.w,h.x),h.y);
}
vec3 shine(vec3 color,float a){return mix(color,vec3(1.),clamp(a,0.,1.));}
vec3 gInk;   // --zb-meadow-ink of the element being drawn
vec3 ink(vec3 color,float a){return mix(color,gInk,clamp(a,0.,1.));}
vec3 rimLight(vec3 c,float v){return c+max(v,0.)*(1.-c)-max(-v,0.)*c;}
vec3 tinted(vec3 c,int k){vec4 t=param(k+5);return mix(c,t.rgb,t.a);}

// One element. b: box, R: radii, g: kind, unit, refraction, bevel row,
// m: depth, haze, milk, rim inset; L: light colour, strength.
struct El{vec4 b;vec4 R;float u;float refr;int bevel;vec4 m;vec4 L;};
El load(int k){
 vec4 g=param(k+2);
 return El(param(k),param(k+1),g.y,g.z,int(g.w),param(k+3),param(k+4));
}
// Top sheen: strength, x (fraction of width), y (px below top), hs sizes (px).
float sheen(vec2 p,El e,int k){
 vec4 s=param(k+9),t=param(k+10);
 if(s.x<=0.)return 0.;
 return s.x*glow(p,vec2(e.b.x+s.y*(e.b.z-e.b.x),e.b.y+s.z*e.u),vec2(s.w,t.x)*e.u);
}

// An inward-facing meniscus changes to outward bending just inside the lip (live.glsl).
vec3 transmitted(vec2 p,vec2 n,float d,El e,vec2 pos){
 float lip=gauss(d+1.8,2.4);
 float slope=gauss(d+4.1,5.6);
 vec2 tangent=pos-n*dot(n,pos);
 vec2 bend=n*(.77*gauss(d+9.5,5.3)-1.23*lip-.35*slope)-tangent*(.73*gauss(d+5.,5.5)+.15*lip);
 vec2 z=p+e.refr*e.u*e.m.x*(bend*ramp(-18.,-12.,d)-.14*pos);
 return mix(scene(z),soft(z),e.m.y*(1.-.67*lip));
}

// The fitted rim profile (bevel.glsl, live branch); one row per surface type.
vec3 bevel(El el,vec3 back,vec3 body,vec2 n,float d,float e,vec2 p){
 if(e < -4.)return body;
 float corner=2.*abs(n.x*n.y);
 vec4 axis=max(vec4(-n.x,-n.y,n.x,n.y),0.);
 axis*=axis;
 int base=uBevel+18*el.bevel;
 float o=dot(param(base+0),axis);
 float w=dot(param(base+1),axis);
 float I=dot(param(base+2),axis);
 float m=dot(param(base+3),axis);
 float s=dot(param(base+4),axis);
 float J=dot(param(base+5),axis);
 float pos=dot(param(base+6),axis);
 float width=dot(param(base+7),axis);
 float K=dot(param(base+8),axis);
 float oc=dot(param(base+9),axis);
 float shadow=dot(param(base+10),axis);
 float trans=dot(param(base+11),axis);
 vec3 tone=vec3(dot(param(base+12),axis),dot(param(base+13),axis),dot(param(base+14),axis));
 float tilt=dot(param(base+15),axis);
 float secondary=dot(param(base+16),axis);
 float inside=dot(param(base+17),axis);
 float u=-d-o,t=-e-m;
 float face=gauss(u-2.6,2.3);
 vec3 backRay=mix(back,scene(p+n*(3.5-7.*face)*el.u*el.refr),face*.6);
 vec3 wall=mix(backRay,body,max(.26,trans))+.28*tone;
 wall=rimLight(wall,tilt*(clamp(u/max(u-t,1.),0.,1.)-.5));
 vec3 exterior=back*(1.-oc*gauss(u+1.38,.63)-shadow*gauss(min(u,0.),3.58));
 vec3 color=mix(mix(exterior,wall,ramp(-.725,.725,u)),body,ramp(-.725,.725,t));
 color=rimLight(color,inside*gauss(t+1.17,.52));
 color=rimLight(color,secondary*gauss(u-1.12,.55));
 color=rimLight(color,K*gauss(u-pos,width));
 color=shine(color,I*gauss(u,w));
 color=shine(color,J*gauss(t,s));
 color=shine(color,.19*gauss(t,.55)+.12*corner*gauss(u-1.8,.77));
 color=ink(color,.15*gauss(t+.96,.62)+.12*gauss(u-1.15,.63));
 return color;
}
float innerEdge(vec2 p,El e,float rad){
 float r=e.m.w*e.u;
 return rr(p,e.b+vec4(r,r,-r,-r),max(0.,rad-r))/e.u;
}

// zb-panel: the large frame and side columns (liveFrame + frame()).
vec3 pane(vec2 p,vec3 c,int k){
 El e=load(k);
 float rad=roundCorner(p,e.b,e.R);
 float d=rr(p,e.b,rad)/e.u;
 if(d>7.)return c;
 vec2 n=normalAt(p,e.b,rad);
 vec2 mid=.5*(e.b.xy+e.b.zw),hs=.5*(e.b.zw-e.b.xy);
 vec3 a=mix(transmitted(p,n,d,e,(p-mid)/hs),e.L.rgb,e.L.w);
 a=tinted(a*vec3(.96,.982,1.),k);
 a=shine(a,.045*gauss(d+4.,8.)+sheen(p,e,k));
 if(d< -54.)return a;
 a=bevel(e,c,a,n,d,innerEdge(p,e,rad),p);
 return mix(c,a,ramp(2.34,.5,d));
}

// zb-card: an inner plate one level above the panel (livePanel + plate()).
vec3 plate(vec2 p,vec3 c,int k){
 El e=load(k);
 float rad=roundCorner(p,e.b,e.R);
 float d=rr(p,e.b,rad)/e.u;
 if(d>7.)return c;
 vec2 n=normalAt(p,e.b,rad);
 float bend=abs(n.x*n.y)*2.;
 vec2 mid=.5*(e.b.xy+e.b.zw),hs=.5*(e.b.zw-e.b.xy);
 vec3 t=transmitted(p,n,d,e,(p-mid)/hs);
 // The polished edge transmits a stronger, less scattered ray.
 vec3 a=tinted(mix(t,e.L.rgb,e.L.w*(1.-.54*gauss(d+3.,2.25))),k);
 float spec=(.13*max(-n.y,0.)*gauss(d+7.,11.)+.04*max(0.,-n.x))*ramp(-18.,-9.,d);
 a=shine(a,spec+.085*gauss(d+4.,9.)+sheen(p,e,k));
 if(d< -45.)return a;
 float ed=innerEdge(p,e,rad);
 a=bevel(e,c,a,n,d,ed,p);
 a=shine(a,(.16*band(d,-1.,1.1)+.27*band(ed,-.59,.73)+.16*band(d,-3.3,.65))*bend);
 a=ink(a,.045*band(d,.98,.57));
 return mix(c,a,ramp(3.64,.4,d));
}

// zb-card--raised: a lifted tile with a blue contact shadow (inset() + liveTile).
vec3 raised(vec2 p,vec3 c,int k){
 El e=load(k);
 float rad=roundCorner(p,e.b,e.R);
 float d=rr(p,e.b,rad)/e.u;
 if(d>23.)return c;
 float ds=rr(p-vec2(-.4,3.6)*e.u,e.b,rad)/e.u;
 c=mix(c,param(k+8).rgb,gauss(max(0.,ds),4.23)*.152+band(d,1.15,.76)*.134);
 if(d>1.25)return c;
 vec2 n=normalAt(p,e.b,rad);
 vec2 mid=.5*(e.b.xy+e.b.zw),hs=.5*(e.b.zw-e.b.xy);
 vec3 a=tinted(mix(transmitted(p,n,d,e,(p-mid)/hs),e.L.rgb,e.L.w),k);
 float h=e.b.w-e.b.y;
 a=shine(a,.09+.22*ramp(e.b.w-16.*e.u,e.b.y+e.u,p.y));
 float y=ramp(e.b.w-53.*e.u,e.b.y+4.*e.u,p.y);
 a=shine(a,band(d,-1.35,3.37)*(.078+.19*y)+band(d,-.1,.61)*(.60+.18*y));
 a=shine(a,.42*glow(p,e.b.xy+vec2(8.,6.)*e.u,vec2(10.,9.)*e.u)+.54*glow(p,e.b.zw-vec2(12.,7.)*e.u,vec2(17.,13.)*e.u));
 a=shine(a,.12*glow(p,e.b.zw-vec2(25.,16.)*e.u,vec2(34.,15.)*e.u));
 return mix(c,a,cover(d-.23));
}

// zb-well: one level deeper than its card; samples the card (liveSquare).
vec3 well(vec2 p,vec3 c,int k){
 El e=load(k);
 float rad=roundCorner(p,e.b,e.R);
 float d=rr(p,e.b,rad)/e.u;
 if(d>13.)return c;
 float off=rr(p-vec2(.45,2.4)*e.u,e.b,rad)/e.u;
 c=ink(c,.064*gauss(max(0.,off),2.81)+.067*band(d,.79,.58));
 vec2 n=normalAt(p,e.b,rad);
 vec2 z=p+e.refr*e.u*n*ramp(-13.,-10.,d)*(2.6*gauss(d+6.,3.)-4.4*gauss(d+1.,2.));
 float s=2.*e.u;
 vec3 a=.4*scene(z)+.15*(scene(z+vec2(s,0.))+scene(z-vec2(s,0.))+scene(z+vec2(0.,s))+scene(z-vec2(0.,s)));
 a=tinted(mix(a,e.L.rgb,e.L.w),k);
 a=shine(a,.81*band(d,.0,.57)+.094*band(d,-1.,2.)+.07*max(0.,-n.y)*ramp(-13.,-7.,d));
 return mix(c,a,cover(d-.32));
}

// Round and capsule controls: search, pills, glass icon buttons, avatars, badges (liveInlay,
// lensRay). accent: the selected navigation lens and primary buttons, coloured by --zb-accent.
vec3 lens(vec2 p,vec3 c,int k,bool accent){
 El e=load(k);
 vec2 mid=.5*(e.b.xy+e.b.zw),hs=.5*(e.b.zw-e.b.xy);
 float ry=min(hs.x,hs.y),hl=max(0.,hs.x-hs.y);
 float rad=min(roundCorner(p,e.b,e.R),ry);
 float d=rr(p,e.b,rad)/e.u;
 if(d>6.)return c;
 float ds=rr(p-vec2(0.,1.6)*e.u,e.b,rad)/e.u;
 c=ink(c,(accent?.16:.07)*gauss(max(0.,ds),2.2)+.05*band(d,.9,.6));
 if(d>1.)return c;
 vec2 q=p-mid;
 float inside=-d*e.u;
 // lensPoint(): the face bends rays towards the axis, the lip bends them out.
 vec2 qa=q-vec2(clamp(q.x,-hl,hl),0.);
 vec2 n=qa/max(length(qa),.001);
 vec2 z=p-e.refr*(qa*.11+e.u*n*(5.3*gauss(inside/e.u-2.1,2.65)-1.9*gauss(inside/e.u-8.,3.5)));
 z.x-=e.refr*e.u*q.x/(hl+ry)*3.8*gauss(inside/e.u-4.,5.);
 vec3 ray=mix(scene(z),soft(z),e.m.y+.2*clamp(inside/ry,0.,1.));
 float Y=clamp(q.y/ry,-1.,1.);
 vec3 a;
 if(accent){
   vec3 A=param(k+6).rgb;
   vec3 base=mix(A*vec3(.72,.78,.9),mix(A,vec3(.62,.9,1.),.42),sq(Y));
   base=mix(base,mix(A,vec3(1.),.5),.55*ramp(.15,1.,Y));
   a=mix(base,ray,e.L.w);
   a=shine(a,.34*gauss(Y+.62,.22)*(1.-sq(clamp(q.x/(hl+ry),-1.,1.))));
 }else{
   a=mix(ray,e.L.rgb,e.L.w);
   a=shine(a,.11+.24*gauss(q.y+.84*ry,.46*ry));
 }
 a=tinted(a,k);
 float up=max(0.,-Y),lo=max(0.,Y);
 a=shine(a,(.30*up+.10)*band(d,-1.,.7));
 a=ink(a,.10*lo*band(d,-.6,.6));
 return mix(c,a,cover(d));
}

// zb-bubble: a suspended drop (acBubble, live branch).
float acG(vec2 d,vec2 w){vec2 u=d/w;return exp(-.5*dot(u,u));}
float acBand(float d,float w){return exp(-.5*d*d/(w*w));}
vec3 drop(vec2 p,vec3 c,int k){
 El e=load(k);
 vec2 mid=.5*(e.b.xy+e.b.zw),axes=.5*(e.b.zw-e.b.xy);
 float radius=(axes.x+axes.y)*.5;
 vec2 dd=p-mid;
 if(dot(dd,dd)>sq(radius+2.*e.u))return c;
 vec2 v=dd/axes;
 float r2=dot(v,v),r=sqrt(r2),a=e.u/radius;
 float outer=1.-smoothstep(1.-.7*a,1.+.86*a,r);
 vec3 refracted=scene(mix(p,mid+dd*(.61-.5*r2)+radius*vec2(.09,-.12)*r2,e.refr));
 vec3 b=mix(c,refracted,.64);
 vec3 body=b*e.L.rgb+vec3(.015,.05,.088);
 float south=smoothstep(.10,.55,v.y);
 body=ink(body,.22*acBand(r-.93,.07)*(1.-south));
 body+=vec3(0.,.067,.048)*acBand(r-.914,.062)*south;
 body=shine(body,.8*acG(v-vec2(-.42,-.46),vec2(.17,.13))+.35*acG(v-vec2(.45,.55),vec2(.12,.09)));
 body=mix(body,vec3(.95,.97,1.),.06*acBand(r-1.012,.019));
 return mix(c,tinted(body,k),outer*e.L.w);
}

// zb-sparkle: a four-ray glint (acGlint).
vec2 acRotate(vec2 d,vec2 axis){vec2 u=normalize(axis);return vec2(dot(d,u),dot(d,vec2(-u.y,u.x)));}
vec3 sparkle(vec2 p,vec3 c,int k){
 El e=load(k);
 vec2 mid=.5*(e.b.xy+e.b.zw);
 float size=.25*min(e.b.z-e.b.x,e.b.w-e.b.y)/e.u;
 vec2 u=acRotate((p-mid)/(e.u*max(size,.05)),vec2(.24,1.));
 float g=.31*acG(u,vec2(1.58))+.38*acG(u,vec2(4.1))+.22*acG(u,vec2(7.8))+.096*acG(u,vec2(9.,.74))+.079*acG(u,vec2(.83,8.));
 return mix(c,e.L.rgb,min(1.,e.L.w*g));
}

// zb-sheet: HTML dialogs and posts. CSS draws the body; this bends and lights the rim (sheetEdge).
vec3 sheet(vec2 p,vec3 c,int k){
 El e=load(k);
 float rad=roundCorner(p,e.b,e.R);
 float edge=rr(p,e.b,rad)/e.u;
 if(edge>1.5||edge< -12.)return c;
 vec2 n=normalAt(p,e.b,rad);
 float shift=9.6*band(edge,-2.,3.25)-3.2*band(edge,-6.,2.);
 vec3 light=scene(p-n*shift*e.u*e.refr);
 float glint=band(edge,-1.7,.63)*(.5-.37*n.y);
 c=mix(c,light,cover(edge)*.79*ramp(-12.,-6.,edge));
 c=ink(c,.16*band(edge,-3.6,1.08)+.13*band(edge,.73,.5));
 return shine(c,glint+.36*band(edge,-4.4,.65));
}

vec3 element(vec2 p,vec3 c,int k){
 int kind=int(param(k+2).x);
 gInk=param(k+7).rgb;
 if(kind==0)return pane(p,c,k);
 if(kind==1)return plate(p,c,k);
 if(kind==2)return raised(p,c,k);
 if(kind==3)return well(p,c,k);
 if(kind==4)return lens(p,c,k,false);
 if(kind==5)return lens(p,c,k,true);
 if(kind==6)return drop(p,c,k);
 if(kind==7)return sparkle(p,c,k);
 return sheet(p,c,k);
}
void main(){
 vec2 p=pixel();
 vec3 c=scene(p);
 for(int i=uFirst;i<uLast;i++){
   int k=i*ROW;
   vec4 b=param(k);
   float m=24.*param(k+2).y;
   if(p.x<b.x-m||p.y<b.y-m||p.x>b.z+m||p.y>b.w+m)continue;
   c=element(p,c,k);
 }
 frag=vec4(clamp(c,0.,1.),1.);
}
