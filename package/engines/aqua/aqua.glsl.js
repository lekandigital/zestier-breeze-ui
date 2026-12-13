// Zestier Breeze · aqua glass, core material.
// Derived from the GPT-6.3 Astra Spotify-style page (winners/spotify/src/optics.glsl and player.glsl).
// The maths is the winner's; boxes and radii now come from zb- elements, the material values from
// --zb-aqua-* tokens (uniforms). Everything the winner fitted to its one picture (reflections, light
// patches, row and edge corrections) is reached through the scn* hooks at the bottom; with no scene
// they are identity, and a scene (examples/<page>/scene/) may define them.
// Units: design units, two per CSS px at --zb-scale 1 (the winner's 2368 x 1750 stage).
export default `
precision highp float;
precision highp sampler2D;
uniform sampler2D imageTex;
uniform vec2 view,frame,fit,center;
uniform float px,blurK,refrK;
uniform bool adaptive,shown;
uniform vec4 zbTint;
uniform vec3 shadowTone,adaptTone,glossTone;
out vec4 result;
const vec3 white=vec3(1.);
float sd(vec2 p,vec4 b,float r) {
  vec2 q=abs(p-b.xy-b.zw*.5)-b.zw*.5+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
float fill(float d){return 1.-smoothstep(-.72*px,.72*px,d);}
float g(float d,float w){float v=d/w;return exp(-v*v);}
float spot(vec2 p,vec2 pos,vec2 size){vec2 v=(p-pos)/size;return exp(-dot(v,v));}
vec3 gloss(vec3 c,float strength){return mix(c,glossTone,clamp(strength,0.,1.));}
vec3 bg(vec2 p,float sigma){
  sigma*=blurK;
  vec2 uv=(p-center)/fit+.5;
  float blur=max(px,sigma*1.75);
  float lod=max(0.,log2(blur*frame.x/fit.x));
  if(sigma<.8*px)return textureLod(imageTex,uv,lod).rgb;
  vec2 h=.76*sigma/fit;
  vec3 a=textureLod(imageTex,uv+h,lod).rgb+textureLod(imageTex,uv-h,lod).rgb;
  a+=textureLod(imageTex,uv+vec2(h.x,-h.y),lod).rgb+textureLod(imageTex,uv+vec2(-h.x,h.y),lod).rgb;
  return a*.219+textureLod(imageTex,uv,lod).rgb*.124;
}
vec2 normalAt(vec2 p,vec4 box,float r){
 vec2 center=box.xy+box.zw*.5;
 vec2 q=p-center;
 vec2 rem=q-clamp(q,r-box.zw*.5,box.zw*.5-r);
 return rem/max(length(rem),.001);
}
vec3 readable(vec3 col) {
 if(!adaptive)return col;
 float luma=dot(col,vec3(.23,.69,.08));
 float gray=min(col.r,min(col.g,col.b));
 float exposure=.135*smoothstep(.48,.84,luma)+.40*smoothstep(.4,.91,gray);
 return mix(col,adaptTone,exposure);
}
vec3 shadow(vec3 c,float d,float opacity,float width){
 return c*mix(white,shadowTone,opacity*g(max(0.,d),width));
}
vec3 tinted(vec3 c){return mix(c,zbTint.rgb,zbTint.a);}

// ---- scene hooks (identity without a scene) -------------------------------------------------
vec3 scnFrame(vec2 p,vec3 c);
float scnPanelBlur(int i,vec2 p);
float scnPanelSide(int i,vec2 p);
vec3 scnPanelLight(int i,vec2 p,vec3 light,float y);
vec3 scnPanelReflect(int i,vec2 p,vec3 light,float y);
float scnPanelRimSide(int i,vec2 p);
vec3 scnPanelEdge(int i,vec2 p,vec3 light,float d);
float scnPanelLowerRim(int i,vec2 p);
vec3 scnPanelBottom(int i,vec2 p,vec3 light,float d,float y);
vec3 scnPanelShoulder(int i,vec2 p,vec3 light,vec2 n,float d);
float scnPillSheen(int i,vec2 p);
vec3 scnPillBody(int i,vec2 p,vec3 body,float v);
float scnPillTopline(int i,vec2 p,float v);
vec3 scnPillTone(int i,vec2 p,vec3 body);
vec3 scnPillAfter(int i,vec2 p,vec3 body,float v,float d);
vec3 scnWell(int i,vec2 p,vec3 b);
vec3 scnRowDiffuse(vec2 p,vec3 b,vec2 n,float d);
vec3 scnRowTint(vec2 p,vec3 b);
float scnCoverGlint(vec2 p);
float scnCoverSpark(vec2 p);
vec2 scnBarProfile(vec2 q,vec2 d);
vec3 scnBarCast(vec2 q,vec3 c);
float scnBarReveal(vec2 q);
vec3 scnBarDepth(vec2 q,vec3 c);
vec3 scnBarLight(vec2 q,vec3 c);
vec3 scnCrownTint(vec2 q,vec3 tint,vec2 d,float outer);
vec3 scnCrownRes(vec2 q,vec3 res,vec2 d);
vec3 scnSoleTint(vec2 q,vec3 tint,vec2 d,float edge);
vec3 scnSoleRes(vec2 q,vec3 res,vec2 d);
vec3 scnShell(vec2 q,vec3 shell,vec2 d);
vec3 scnBarGlass(vec2 q,vec3 c);
vec3 scnBarOver(vec2 q,vec3 c);
vec3 scnBarAfter(vec2 q,vec3 c);
float scnNoise(vec2 p);

// ---- window frame (.zb-window) -------------------------------------------------------------
uniform bool frOn;
uniform vec4 frBox,frK;   // frK: rim, haze, line, bottom fade
uniform float frR;
vec3 windowRim(vec2 p,vec3 c){
 float d=sd(p,frBox,frR);
 float bottom=frBox.y+frBox.w;
 c=gloss(c,(frK.x*g(d+1.2,1.42)+frK.y*g(d+2.6,3.))*(1.-smoothstep(bottom-frK.w,bottom,p.y)));
 c*=1.-frK.z*g(d-1.6,1.9);
 return scnFrame(p,c);
}

// ---- panes (.zb-panel) ---------------------------------------------------------------------
#define NPA 3
uniform int paN;
uniform vec4 paBox[NPA];
uniform float paR[NPA];
uniform vec4 paK[NPA*11];
vec3 panel(vec2 p,vec3 c,int i){
 vec4 box=paBox[i];float r=paR[i];int o=i*11;
 vec4 K0=paK[o],K1=paK[o+1],K2=paK[o+2],K3=paK[o+3],K4=paK[o+4],K5=paK[o+5],K6=paK[o+6];
 float d=sd(p,box,r);
 if(d>50.)return c;
 vec2 n=normalAt(p,box,r);
 float bottom=box.y+box.w;
 float y=p.y-box.y,side=g(min(p.x-box.x,box.x+box.z-p.x),28.);
 float s=sd(p-vec2(0.,12.),box,r);
 c=shadow(c,s,.062,12.);c=shadow(c,d,.115*g(y-.6,21.),2.6);c=shadow(c,d,.25*smoothstep(bottom-472.4,bottom-2.4,p.y),6.1);
 if(d>2.)return c;
 // frost: K0.x at the top, K0.y lower down
 float k=mix(K0.x,K0.y,smoothstep(box.y+295.6,box.y+1045.6,p.y))+scnPanelBlur(i,p);
 vec3 light=bg(p-n*(6.*g(d,5.)+1.5*g(d,14.))*refrK,k+1.8*g(d,8.));
 float south=smoothstep(box.y+520.6,bottom+7.6,p.y);
 light=mix(light,K1.rgb,K0.z+K0.w*south);
 light=gloss(light,(K1.w+scnPanelSide(i,p))*side+K2.x*g(d,K2.y));
 light+=K3.rgb*g(y,55.);
 light=scnPanelLight(i,p,light,y);
 light=gloss(light,K2.z*g(y-1.,48.)+.064*g(y,165.));
 light=scnPanelReflect(i,p,light,y);
 light=readable(light);
 float rim=g(d+1.75,1.75);
 float edgeY=smoothstep(bottom-262.4,bottom-32.4,p.y);
 float vertical=abs(n.x)*smoothstep(box.y+15.6,box.y+120.6,p.y);
 rim*=1.-K2.w*g(y,5.);
 rim*=1.+(K3.w+scnPanelRimSide(i,p))*vertical;
 light+=K4.rgb*g(d+.85,1.68)*vertical;
 light=scnPanelEdge(i,p,light,d);
 light=gloss(light,rim*K4.w*(1.-.66*south));
 light=gloss(light,g(d+5.5,1.2)*(K5.x*g(y,87.)+K5.y*g(y-box.w+8.,30.)));
 light+=vec3(.0,.031,.049)*g(d+6.,11.)*(.28+.61*south);
 light=gloss(light,(K5.z+scnPanelLowerRim(i,p))*g(d+4.3,1.14)*edgeY*(1.-.96*vertical)+K5.w*g(d+K6.x,K6.y)*abs(n.x));
 light+=paK[o+7].rgb*g(d+1.85,1.67)*vertical*(1.-edgeY);
 light-=paK[o+8].rgb*g(d+1.83,1.82)*g(y-box.w-3.,36.);
 light+=paK[o+9].rgb*g(y-box.w+26.,19.);
 light=scnPanelBottom(i,p,light,d,y);
 light+=paK[o+10].rgb*g(d+4.,27.)*south;
 light=gloss(light,K6.z*g(d+1.31,1.35)*south);
 light*=1.-K6.w*g(d+4.,18.)*south;
 light=scnPanelShoulder(i,p,light,n,d);
 return mix(c,tinted(light),fill(d));
}

// ---- capsules (.zb-pill, .zb-search, selected .zb-nav-item) ------------------------------
#define NPI 10
uniform int piN;
uniform vec4 piBox[NPI];
uniform float piR[NPI],piLayer[NPI];
uniform vec4 piK[NPI*7];
vec3 pill(vec2 p,vec3 c,int i){
 vec4 box=piBox[i];float r=piR[i];int o=i*7;
 vec4 K0=piK[o],K1=piK[o+1],K2=piK[o+2],K3=piK[o+3],K4=piK[o+4],K5=piK[o+5],K6=piK[o+6];
 float d=sd(p,box,r);
 if(d>33.)return c;
 vec2 n=normalAt(p,box,r);
 float v=(p.y-box.y)/box.w;
 float s=sd(p-vec2(0.,8.),box,r);
 c=shadow(c,s,K0.x,12.);
 if(d>1.)return c;
 vec3 b=bg(p-n*(3.*g(d,7.)+1.)*refrK,K0.y);
 vec3 body=mix(b,K1.rgb,K0.z);
 float hl=K2.x*g(v+K2.y,K2.z)+K2.w*g(v-K3.x,K3.y)+K3.z*g(d,K3.w)+K4.x-K4.y*g(v-K4.z,K4.w);
 hl+=scnPillSheen(i,p);
 body+=K5.rgb+K6.rgb*v;
 body=scnPillBody(i,p,body,v);
 body=gloss(body,K5.w*g(v,.071)+scnPillTopline(i,p,v));
 hl+=K1.w;
 body=scnPillTone(i,p,body);
 hl+=K6.w*g(d,2.5)*g(v,.5);
 body=gloss(body,hl+K0.w*g(d+1.5,1.3));
 body=scnPillAfter(i,p,body,v,d);
 body=readable(body);
 return mix(c,tinted(body),fill(d));
}

// ---- recessed areas (.zb-well, .zb-well--deep) and their scroll tracks ---------------------
#define NWE 3
uniform int weN;
uniform vec4 weBox[NWE];
uniform float weR[NWE],weDeep[NWE];
uniform vec4 weK[NWE*2];
vec3 well(vec2 p,vec3 c,int i){
 vec4 box=weBox[i];float r=weR[i];
 float d=sd(p,box,r);
 if(d>=2.)return c;
 float edge=g(min(p.x-box.x,box.x+box.z+.2-p.x),41.);
 vec3 b=mix(c,bg(p-normalAt(p,box,r)*4.*g(d,7.)*refrK,9.),weK[i*2].x);
 vec3 l=gloss(b,.11*g(p.y-box.y+3.,22.)+.061*g(d+1.,2.)+.049*edge);
 l=gloss(l,.045*g(p.y-box.y-box.w+1.,42.));
 return mix(c,tinted(readable(l)),fill(d));
}
vec3 wellDeep(vec2 p,vec3 c,int i){
 vec4 box=weBox[i];float r=weR[i];vec4 K=weK[i*2],T=weK[i*2+1];
 float d=sd(p,box,r);
 if(d>=1.)return c;
 vec3 b=mix(c,bg(p-normalAt(p,box,r)*g(d,5.)*4.*refrK,2.),K.x);
 float south=smoothstep(box.y+13.2,box.y+573.2,p.y);
 b=mix(b,T.rgb,K.y+K.z*south);
 b*=1.-K.w*south;
 b+=vec3(.005,-.013,-.022);
 b=scnWell(i,p,b);
 b=readable(b);
 b=gloss(b,.2*g(d+1.4,1.55)*g(p.y-box.y+.8,76.)+.08*g(d,2.)*g(p.x-box.x-box.z+7.1,15.));
 return mix(c,tinted(b),fill(d));
}
#define NSC 3
uniform int scN;
uniform vec4 scBox[NSC];
uniform float scR[NSC];
vec3 scrollBed(vec2 p,vec3 c,int i){
 vec4 box=scBox[i];float r=scR[i];
 float d=sd(p,box,r);
 if(d>2.)return c;
 vec3 a=bg(p-2.8*normalAt(p,box,r)*g(d,4.)*refrK,5.);
 return mix(c,tinted(gloss(mix(c,a,.48),.207+.032*g(d+1.,2.7))),fill(d));
}

// ---- selected row (.zb-row[aria-current] inside a well) ------------------------------------
uniform bool roOn;
uniform vec4 roBox,roClip,roK;   // roK: transmission, tint amount
uniform float roR;
uniform vec3 roTint;
vec3 row(vec2 p,vec3 c){
 vec4 box=roBox;
 float d=sd(p,box,roR);
 if(d<3.&&p.y>=roClip.y-1.&&p.y<roClip.y+roClip.w){
  vec2 n=normalAt(p,box,roR);
  float y=p.y-box.y;
  vec3 b=bg(p-4.*n*g(d,5.)*refrK,6.);
  b=mix(c,b,roK.x);
  b=scnRowDiffuse(p,b,n,d);
  b=mix(b,roTint,roK.y);b-=vec3(.035,.007,.0);
  b=gloss(b,.272*g(y-1.,34.5)+.036*g(y-118.,29.)+.023*g(d,10.)+.009*g(y-83.,18.));
  b+=vec3(.0,.007,.014)*g(y-77.,64.);
  b=scnRowTint(p,b);
  b=gloss(readable(b),.198*g(d+1.45,1.68));
  c=mix(c,tinted(b),fill(d));
 }
 return c;
}

// ---- framed cover (.zb-cover) ----------------------------------------------------------------
uniform bool coOn;
uniform vec4 coBox,coK;     // coK: shadow, tint amount, top tint amount, refraction
uniform float coR;
uniform vec3 coTint,coTop;
vec3 coverFrame(vec2 p,vec3 c){
 vec4 rect=coBox;float r=coR;
 float d=sd(p,rect,r);
 if(d>80.)return c;
 float L=rect.x,T=rect.y,R=rect.x+rect.z,B=rect.y+rect.w;
 float s=sd(p-vec2(1.,8.),rect,r);
 c=shadow(c,s,coK.x,14.);c=shadow(c,d,.17*g(p.y-B+.1,27.),5.);
 c=shadow(c,s,.039,27.);
 if(d>2.)return c;
 vec2 n=normalAt(p,rect,r);
 float vy=(p.y-T+.6)/(rect.w+.5);
 vec2 m=rect.xy+rect.zw*.5+vec2(-.4,.15);        // corner highlights sit on lines this far inside the edges:
 vec2 h=rect.zw*.5-vec2(15.1,9.25);
 vec3 b=bg(p-coK.w*n*g(d,8.)*refrK,3.);
 b=mix(b,coTint,coK.y);
 b*=1.-.43*g(d+2.,2.);
 b=gloss(b,.15+.036*n.y+.075*abs(n.x)+.26*g(d+4.,2.4));
 b+=vec3(-.1,.021,.06)*g(d+8.,4.)*abs(n.x);
 b=gloss(b,.66*g(d+7.,1.5)*abs(n.y)+.56*g(d+1.2,1.1));
 b*=1.-(.4+.18*n.y)*g(d+11.,3.8);
 b=gloss(b,scnCoverGlint(p));
 b=gloss(b,g(abs(p.x-m.x)-h.x,6.)*g(abs(p.y-m.y)-h.y,6.));
 float top=max(-n.y,0.);
 float side=abs(n.x);
 b=mix(b,coTop,top*coK.z);
 b*=1.-.32*top*g(d,1.3);
 b=gloss(b,.23*top*g(d+3.8,1.85)+.71*top*g(d+7.,1.65));
 b=gloss(b,scnCoverSpark(p)+.95*g(abs(p.x-m.x)-h.x+2.,8.)*g(p.y-T-10.4,5.));
 b+=vec3(.0,.055,.107)*side*g(d+4.,4.3);
 b=gloss(b,.41*side*g(d+3.,1.4)*g(p.y-T-37.4,123.));
 b+=vec3(.088,.0,-.017)*g(vy-1.,.019)*g(d+8.,3.6);
 b+=vec3(-.227,-.101,.035)*g(d+4.,2.35)*side;
 b+=vec3(-.168,-.01,.085)*g(d+1.,1.75)*side;
 b-=vec3(.35,.18,.124)*g(d+3.7,1.9)*max(0.,n.y);
 b+=vec3(.005,.11,.18)*g(d+1.14,1.3)*max(0.,n.y);
 b+=vec3(-.08,.02,.10)*top;
 b=gloss(b,.38*top*g(d+7.8,.95));
 b=gloss(b,.64*spot(p,vec2(L+12.7,T+10.4),vec2(6.,5.))+.61*spot(p,vec2(R-14.5,T+11.4),vec2(5.,4.)));
 b=gloss(b,.26*spot(p,vec2(L+7.7,B-20.1),vec2(5.,8.))+.20*spot(p,vec2(R-8.5,B-17.1),vec2(6.,6.)));
 b-=vec3(.07,.088,.06)*side*g(d+3.7,1.93)*g(p.y-T-245.4,160.);
 return mix(c,tinted(b),fill(d));
}

// ---- round lenses (.zb-icon-button--lens, --primary) -----------------------------------------
vec3 buttonRim(vec3 a,vec3 b,vec2 q,float d){
  // A transparent cyan shoulder beneath two narrow highlights.
  float v=q.y;
  float bottom=smoothstep(.3,1.,v);
  float upper=g(v+1.,.34);
  float ax=g(q.x,.26);
  float narrow=g(q.x,.14);
  a+=vec3(-.06,-.027,.078)*g(d+12.,9.)+vec3(.105,.043,.042)*g(v-.56,.31)*g(q.x,.52);
  a=gloss(a,.496*g(d+7.5,1.6));
  a=mix(a,b,g(d,5.)*.76);
  a+=vec3(-.018,.035,.064)*g(d+2.5,3.)+vec3(.049,.046,.055)*g(d+9.,1.82);
  a=gloss(a,.54*ax*g(v-.855,.14)+.253*narrow*g(v-.867,.051));
  a=gloss(a,.58*ax*g(v+.85,.16)+.16*g(q.x,.55)*g(v+.95,.08));
  a+=vec3(.175,.127,.114)*g(v+.986,.025)*g(q.x,.51);
  a-=vec3(.076,.04,.035)*upper*g(d+6.5,1.41);
  a+=vec3(.041,.065,.06)*bottom*g(d+1.75,1.17);
  a+=vec3(.176,.113,.14)*narrow*g(d+9.4,1.49)*bottom;
  a+=vec3(.15,.082,.086)*g(d+4.2,3.9)*upper;
  a+=vec3(.083,.03,.031)*g(d+10.9,2.45)*upper*g(q.x,.318);
  a+=vec3(.035,.057,.08)*g(d+5.2,1.6)*g(q.y,.6);
  a+=vec3(.047,.038,.08)*g(d+1.3,.81)*bottom;
  a-=vec3(.085,.048,.012)*g(d+5.38,2.26)*bottom;
  a=gloss(a,.26*g(d+.98,.74)*g(q.x,.215));
  return a;
}
// The convex shoulder has a tight specular line, a dark underside and a cyan fringe.
vec3 lensBevel(vec3 col,vec2 q,float d,bool green) {
 float top=g(q.y+1.,.37),base=g(q.y-1.,.32),mid=g(q.y,.52);
 if(green) {
  col+=top*(vec3(.083,.027,-.049)*g(d+12.,3.3)-vec3(.211,.12,.247)*g(d+7.92,1.39));
  col+=top*(vec3(.137,.067,.065)*g(d+4.45,1.97)+vec3(.192,.117,.074)*g(d+1.31,1.53));
  col+=base*(vec3(-.266,-.122,-.077)*g(d+6.94,1.29)+vec3(.0,.03,.093)*g(d+8.88,1.25));
  col+=base*(vec3(-.107,-.05,.036)*g(d+4.69,2.)-vec3(.03,.07,.073)*g(d+2.52,1.24));
  col+=mid*(vec3(.11,.083,.15)*g(d+5.42,1.32)-vec3(.046,.065,.016)*g(d+2.83,1.49));
  col+=mid*vec3(.026,.0,.022)*g(d+14.,5.);
 } else {
  col+=top*(vec3(.162,.128,.096)*g(d+4.13,1.)-vec3(.171,.111,.052)*g(d+5.89,.93));
  col+=top*(vec3(.085,.086,.05)*g(d+1.1,.76)+vec3(.0,.01,.048)*g(d+7.6,1.35));
  col+=mid*(vec3(.08,.057,.038)*g(d+4.2,.98)+vec3(-.031,.065,.081)*g(d+5.51,1.25));
  col+=base*vec3(-.134,-.05,.007)*g(d+5.44,1.13);
  col-=vec3(.014,.044,.062)*g(d+2.54,1.16)*(.98-top);
 }
 return col;
}
#define NLE 6
uniform int leN;
uniform vec4 leBox[NLE];     // centre x, centre y, radius x, radius y
uniform vec4 leK[NLE*2];     // K0: green, shadow, tint amount, -  K1: tint
uniform vec3 accent;
vec3 lens(vec2 p,vec3 c,int i){
 vec2 pos=leBox[i].xy;vec2 rr=leBox[i].zw;float r=rr.x;
 vec4 K=leK[i*2];bool green=K.x>.5;
 vec2 dp=p-pos;
 vec2 q=dp/rr;
 float k=length(q),d=(k-1.)*r;
 if(d>65.)return c;
 float s=length(dp-vec2(-1.,green?13.:9.))-r;
 c=shadow(c,s,K.y,green?14.:10.);
 if(green)c=gloss(c,.235*g(d,9.)*g(q.y+1.,.2)+.19*g(dp.x,27.)*g(d,9.)*g(q.y+1.,.29));
 else c=shadow(c,d,.115,3.3);
 c+=vec3(.02,.042,.034)*g(q.y,.53)*g(d-3.,green?9.:4.3);
 if(green){
  c-=vec3(.058,.036,.04)*g(d-6.,6.5)*g(q.y+1.,.27);
  c-=vec3(.014,.026,.075)*g(d-.7,4.)*g(q.y-1.,.41);
 }
 if(d>1.)return c;
 vec3 b=bg(p-dp*(.1+.15*g(d,9.))*refrK,4.);
 b=mix(b,leK[i*2+1].rgb,K.z);
 vec3 a=green?mix(b,accent,.941):gloss(b,.04);
 a*=1.-.22*g(d+5.,1.85);
 vec2 capUV=abs((q-vec2(.012,-.434))/vec2(.718,.438));
 float cap=pow(pow(capUV.x,2.3)+pow(capUV.y,2.3),.43478);
 float light=g(q.y+1.,.57);
 a=gloss(a,(green?.343:.186)*light+fill((cap-1.)*r)*(.085+.278*light));
 a=gloss(a,(green?.275:.485)*g(q.y-1.04,.47));
 float shine=g(d+2.2,2.85)*(.148-.175*q.y)+.094*g(d+4.6,1.05)*abs(q.y);
 if(!green){
   a=mix(a,b,.67*smoothstep(-5.5,-3.9,d));
   a+=vec3(.01,.029,.063)*g(d+2.6,2.);
   a=gloss(a,.28*g(d+5.26,.9));
   a-=vec3(.023,.01,.008)*g(q.y+.64,.28);
   shine+=.12*g(d+2.3,2.23)-.009+.18*g(q.y+1.,.46)*g(d+2.45,2.);
   a+=vec3(-.015,.027,.052)*g(d+2.1,3.8);
   a+=vec3(.052,.037,.016)*g(d+1.55,1.04);
   a=gloss(a,.205*g(d+5.38,.98)*g(q.y-.7,.59));
   a-=vec3(.375,.243,.172)*g(d+5.3,1.27)*g(q.y+1.,.34);
   a+=vec3(.052,.016,-.026)*g(d+2.4,2.48)*g(q.y-1.,.54);
   a+=vec3(.008,.034,.05)*g(d+5.3,1.54)*g(q.y-1.,.44);
   a-=vec3(.07,.041,.014)*g(d+5.,1.69)*g(q.y,.65);
 }
 if(green)a=buttonRim(a,b,q,d);
 a=lensBevel(gloss(a,shine),q,d,green);
 return mix(c,tinted(a),fill(d));
}

// ---- bottom bar (.zb-bar); code values 0..255 ------------------------------------------------
// Positions along the bar are written in the frame of the reference bar (BAR_REF); other bar
// sizes are mapped onto it. Edges and radii use the real box.
uniform bool baOn;
uniform vec4 baBox,baIn;     // baIn: inner insets top, right, bottom, left
uniform float baR,baRi;
uniform vec4 baK;            // shadow top, shadow bottom, -, -
uniform vec3 baCast,baTrTop,baTrBottom,baScTop,baScBottom,baGlint;
uniform vec3 baDepth[12];    // tint, sky, shade, bounce; each base, +left ramp, +right ramp
uniform vec3 baCrown[3],baSole[2],baShell[2];
const vec4 BAR_REF=vec4(19.37,24.11,2329.43,192.93);
float plG(float a,float w) { a/=w; return exp(-a*a); }
float plL(vec2 p,float x,float y,float w,float h) {
  vec2 d=(p-vec2(x,y))/vec2(w,h);
  return exp(-dot(d,d));
}
float plH(float d,float w){ return smoothstep(-w,w,d); }
vec2 barFrame(vec2 p){return BAR_REF.xy+(p-baBox.xy)*(BAR_REF.zw/baBox.zw);}
vec2 barDist(vec2 p){
  vec4 ib=vec4(baBox.x+baIn.w,baBox.y+baIn.x,baBox.z-baIn.w-baIn.y,baBox.w-baIn.x-baIn.z);
  return vec2(sd(p,baBox,baR),sd(p,ib,baRi));
}
vec3 plTransmit(vec2 p,vec2 q,float d){
  float fog=smoothstep(58.,158.,q.y);
  float reveal=scnBarReveal(q);
  vec2 v=vec2(min(0.,q.x-64.)+max(0.,q.x-2304.),min(0.,q.y-70.)+max(0.,q.y-171.));
  vec2 uv=p-v*(.043*plG(d,22.)+.30*plG(d+1.,5.))*refrK;
  float blur=mix(5.1,14.,fog)-2.68*plG(d,5.)-1.41*reveal;
  vec3 c=255.*bg(uv,max(1.8,blur));
  if(reveal>0.)c+=.16*reveal*(c-255.*bg(uv,12.));
  vec3 tr=mix(baTrTop,baTrBottom,fog);
  vec3 sc=mix(baScTop,baScBottom,fog);
  return c*tr+c.g*sc;
}
vec3 plDepth(vec2 p,vec3 c) {
  float x=p.x, y=p.y, u=smoothstep(120.,1320.,x), r=smoothstep(800.,1950.,x);
  vec3 tint=baDepth[0]+u*baDepth[1]+r*baDepth[2];
  vec3 sky=baDepth[3]+u*baDepth[4]+r*baDepth[5];
  vec3 shade=baDepth[6]+u*baDepth[7]+r*baDepth[8];
  vec3 bounce=baDepth[9]+u*baDepth[10]+r*baDepth[11];
  c+=tint+sky*plG(y-17.,51.)+shade*plG(y-154.,33.)+bounce*exp((min(y,209.)-207.)/19.);
  return scnBarDepth(p,c);
}
vec3 plCrown(vec2 p,vec3 c,vec2 d) {
  float x=p.x, e=abs(x-1184.);
  float outer=plG(d.x+mix(1.65,1.68,smoothstep(398.,680.,e)),mix(1.34,2.03,smoothstep(500.,1070.,e)));
  float inner=plG(d.y-.12,1.24);
  float core=plG(x-1218.,570.);
  float blue=smoothstep(1560.,2250.,x);
  vec3 tint=mix(baCrown[0],baCrown[1],core);
  tint=mix(tint,baCrown[2],blue);
  tint+=mix(62.,54.,smoothstep(510.,1060.,e))*outer;
  tint+=vec3(17.,4.,3.)*plG(e-412.,312.)*outer;
  tint+=16.*plG(d.x+4.29,1.55)*plG(e-751.,138.);
  tint+=26.*plG(d.x+4.7,1.12)*plG(x-1176.,195.);
  tint=scnCrownTint(p,tint,d,outer);
  float crest=smoothstep(575.,1082.,e);
  vec3 res=mix(tint,c,plH(-d.y+.3,1.35));
  res+=mix(33.,83.,crest)*inner;
  res+=26.*inner*plG(x-1199.,229.);
  return scnCrownRes(p,res,d);
}
vec3 plSole(vec2 p,vec3 c,vec2 d) {
  float x=p.x;
  float blue=smoothstep(310.,1360.,x);
  float e=abs(x-1184.);
  float edge=plG(d.x+1.32,1.39);
  float core=plG(x-1186.,250.);
  vec3 tint=mix(baSole[0],baSole[1],blue);
  tint+=edge*(15.+51.*core);
  tint+=vec3(36.,35.,30.)*plG(d.y-2.9,.93)*smoothstep(0.,410.,x)*smoothstep(158.,464.,e);
  tint+=vec3(33.,33.,35.)*plG(d.y-1.6,1.3)*(1.-smoothstep(336.,645.,e));
  tint+=vec3(35.,24.,23.)*plG(x-1185.,164.);
  tint+=vec3(38.,30.,23.)*plG(x-1185.,42.);
  tint=scnSoleTint(p,tint,d,edge);
  float inner=plG(d.y+.07,1.28);
  vec3 res=mix(tint,c,plH(-d.y+.7,2.02));
  res+=inner*mix(27.,58.,smoothstep(635.,1083.,e));
  res+=vec3(62.,42.,24.)*plL(p,1186.,206.,26.,3.);
  return scnSoleRes(p,res,d);
}
vec3 plSides(vec2 p,vec3 c,vec2 d){
  float x=p.x,y=p.y;
  float right=smoothstep(1000.,1500.,x);
  vec3 shell=mix(baShell[0],baShell[1],right);
  shell+=vec3(63.,50.,50.)*plG(d.x+1.39,1.05);
  shell+=vec3(75.,57.,46.)*right*plG(d.x+1.45,1.25)*plG(y-65.,75.);
  shell=scnShell(p,shell,d);
  vec3 res=mix(shell,c,plH(-d.y,.9));
  res+=plG(d.y,1.14)*mix(54.+29.*smoothstep(58.,129.,y),49.,right);
  return res;
}
vec3 plRims(vec2 p,vec3 c,vec2 d){
  vec3 res=mix(plCrown(p,c,d),plSole(p,c,d),smoothstep(84.,124.,p.y));
  float side=smoothstep(14.,39.,min(p.x-19.,2349.-p.x));
  return mix(plSides(p,c,d),res,side);
}
vec3 bar(vec2 p,vec3 base) {
  vec2 q=barFrame(p);
  if(q.y<-5.)return base;
  base*=1.-baCast*g(q.y-11.,11.);
  if(q.y < -12. || q.y > 253. || q.x < -16. || q.x>2383.)return base;
  vec2 d=scnBarProfile(q,barDist(p));
  float shadow=plG(max(0.,d.x),6.+smoothstep(36.,167.,q.y)*10.);
  float castAmount=smoothstep(33.,144.,q.y);
  vec3 c=255.*base*(1.-mix(baK.x,baK.y,castAmount)*shadow)+vec3(0.,4.,11.)*shadow;
  c=scnBarCast(q,c);
  if(d.x<2.){
    vec3 glass=plDepth(q,plTransmit(p,q,d.y));
    glass=scnBarLight(q,glass);
    if(d.y>-8.){
      glass=mix(glass,plRims(q,glass,d),smoothstep(-8.,-4.,d.y));
      vec3 glint=bg(p-vec2(0.,6.)*(1.-2.*smoothstep(80.,154.,q.y))*refrK,2.7);
      glass+=plH(d.y,.9)*(baGlint*glint-vec3(1.5,5.,1.1));
    }
    glass=scnBarGlass(q,glass);
    c=mix(c,zbTint.a>0.?255.*tinted(glass/255.):glass,plH(-d.x,1.21));
  }
  c=scnBarOver(q,c);
  c+=vec3(-5.2,0.,1.7)*plH(q.y-216.,1.4);
  c=scnBarAfter(q,c);
  return clamp(c/255.,0.,1.);
}

// ---- ivory disc (.zb-icon-button--disc), drawn in the bar's code values ----------------------
uniform bool diOn;
uniform vec4 diBox;          // centre x, centre y, radius, -
vec3 plDisc(vec2 q,vec3 c){
  float upper=1.-smoothstep(-17.,11.,q.y);
  float r=length((q+vec2(0.,1.45*upper))*vec2(1.021-.011*upper,.989+.033*upper));
  float bevel=length((q+vec2(.12,.88))*vec2(1.005,.914));
  c*=1.-.26*plH(50.-length(q),13.);
  c+=vec3(4.,7.,10.)*plG(r-50.,6.)*upper;
  c-=vec3(0.,6.,11.)*plL(q,0.,54.,29.,9.);
  c+=vec3(1.,3.,8.)*plG(r-50.,9.)*plG(q.y,24.);
  c+=vec3(56.,63.,60.)*plL(q,0.,49.,14.,4.3);
  vec3 rim=vec3(71.,137.,159.)+vec3(50.,45.,41.)*plG(bevel-46.,1.24);
  rim+=vec3(32.,34.,29.)*plL(q,0.,48.,19.,5.);
  c=mix(c,rim,plH(47.18-bevel,1.11)*smoothstep(-12.,1.,q.y));
  float head=plH(.87-q.y-.0029*q.x*q.x,7.7);
  vec3 ivory=vec3(203.,225.,239.)+vec3(15.,8.,3.)*smoothstep(-26.,-3.,q.x);
  ivory+=vec3(5.,3.,2.)*smoothstep(33.,46.,r);
  ivory+=vec3(9.,8.,5.)*plL(q,1.,45.,20.,6.);
  ivory=mix(ivory,vec3(254.),head);
  ivory=mix(ivory,vec3(202.,224.,238.),.63*plG(q.y+1.,14.)*smoothstep(34.,45.,abs(q.x)));
  ivory=mix(ivory,vec3(206.,239.,255.),.72*smoothstep(42.,47.,r));
  ivory+=vec3(12.,12.,7.)*plL(q,0.,44.,17.,6.);
  ivory+=vec3(2.,7.,9.)*plG(r-43.5,2.35);
  ivory+=vec3(8.,8.,5.)*plG(q.y-44.,3.3)*plG(q.x,17.);
  ivory-=vec3(4.,5.,4.)*plG(r-41.4,4.73)*(1.-upper);
  ivory+=vec3(7.,1.,0.)*plG(r-45.,2.3)*upper;
  return mix(c,ivory,plH(45.82+.32*upper-r,mix(1.54,.79,upper)));
}
vec3 disc(vec2 p,vec3 c){
  vec2 q=(p-diBox.xy)*(47./diBox.z);
  if(length(q)>=75.)return c;
  return clamp(plDisc(q,255.*c)/255.,0.,1.);
}

// ---- composition -----------------------------------------------------------------------------
vec3 compose(vec2 p,vec3 c){
 if(frOn)c=windowRim(p,c);
 for(int i=0;i<NPI;i++){if(i>=piN)break;if(piLayer[i]<.5)c=pill(p,c,i);}
 for(int i=0;i<NPA;i++){if(i>=paN)break;c=panel(p,c,i);}
 for(int i=0;i<NPI;i++){if(i>=piN)break;if(piLayer[i]>.5)c=pill(p,c,i);}
 if(coOn)c=coverFrame(p,c);
 for(int i=0;i<NWE;i++){if(i>=weN)break;c=weDeep[i]>.5?wellDeep(p,c,i):well(p,c,i);}
 if(roOn)c=row(p,c);
 for(int i=0;i<NSC;i++){if(i>=scN)break;c=scrollBed(p,c,i);}
 if(baOn)c=bar(p,c);
 for(int i=0;i<NLE;i++){if(i>=leN)break;c=lens(p,c,i);}
 if(diOn)c=disc(p,c);
 return c;
}
void main(){
 vec2 pix=vec2(gl_FragCoord.x,view.y-gl_FragCoord.y);
 vec2 p=pix*px;
 vec3 c=bg(p,0.);
 if(shown)c=compose(p,c);
 vec3 h=fract(vec3(floor(pix).xyx)*vec3(.1031,.11369,.13787));
 h+=dot(h,h.yzx+19.19);
 float noise=fract((h.x+h.y)*h.z)-.5;
 float barGrain=baOn?.003*smoothstep(11.,31.,barFrame(p).y):0.;
 c+=noise*(scnNoise(p)+.004+barGrain)*float(shown);
 result=vec4(c,1.);
}
`
