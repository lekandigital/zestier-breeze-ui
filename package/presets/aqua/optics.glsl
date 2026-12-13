precision highp float;
precision highp sampler2D;
uniform sampler2D imageTex;
uniform vec2 view, frame, fit;
uniform float scale, px, navTop, rowTop;
uniform bool album, shown, expanded, adaptive;
out vec4 result;
const vec3 white=vec3(1.);
float sd(vec2 p,vec4 b,float r) {
  vec2 q=abs(p-b.xy-b.zw*.5)-b.zw*.5+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
float fill(float d){return 1.-smoothstep(-.72*px,.72*px,d);}
float g(float d,float w){float v=d/w;return exp(-v*v);}
float spot(vec2 p,vec2 pos,vec2 size){vec2 v=(p-pos)/size;return exp(-dot(v,v));}
vec3 gloss(vec3 c,float strength){return mix(c,vec3(.97,1.,1.),clamp(strength,0.,1.));}
vec3 bg(vec2 p,float sigma){
  vec2 uv=(p-vec2(1184.,875.))/fit+.5;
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
 return mix(col,vec3(.05,.189,.275),exposure);
}
vec3 shadow(vec3 c,float d,float opacity,float width){
 return c*mix(white,vec3(.06,.22,.32),opacity*g(max(0.,d),width));
}
/*PLAYER*/
vec3 windowRim(vec2 p,vec3 c){
 float d=sd(p,vec4(6.,-14.,2355.,1765.),22.);
 c=gloss(c,(.58*g(d+1.2,1.42)+.081*g(d+2.6,3.))*(1.-smoothstep(1746.,1751.,p.y)));
 c*=1.-.06*g(d-1.6,1.9);
 c=gloss(c,.15*g(p.y-4.8,2.)*g(p.x-125.,350.));
 return c;
}
vec3 panelReflect(vec2 p,vec3 light,float y){
 light+=vec3(.012,.017,.018)*g(y,99.);
 light+=vec3(.139,.112,.112)*spot(p,vec2(753.,189.),vec2(247.,110.));
 light+=vec3(.171,.128,.094)*spot(p,vec2(1020.,254.),vec2(237.,227.));
 light+=vec3(.058,.053,.062)*spot(p,vec2(1376.,293.),vec2(235.,126.));
 light+=vec3(.018,.022,-.01)*spot(p,vec2(760.,178.),vec2(139.,63.));
 light+=vec3(.022,.007,-.034)*spot(p,vec2(1048.,199.),vec2(86.,55.));
 light-=vec3(.012,.026,.023)*spot(p,vec2(1053.,459.),vec2(52.,77.));
 light-=vec3(.031,.008,.002)*spot(p,vec2(1295.,164.),vec2(114.,44.));
 light+=vec3(.012,.0,-.006)*spot(p,vec2(1511.,560.),vec2(560.,380.));
 light=gloss(light,.57*spot(p,vec2(1049.,158.),vec2(55.,29.))+.159*g(p.x-1033.,8.)*g(y,227.)+.18*spot(p,vec2(1058.,156.),vec2(178.,49.)));
 light=gloss(light,.13*g(p.x-1016.-y*2.86,31.)*g(y,152.)+.089*g(p.x-1066.-y*.81,16.)*g(y,166.));
 light+=vec3(.027,.017,.009)*g(y-114.,53.)*g(p.x-1180.,135.);
 light-=vec3(.046,.021,.015)*g(y-27.,37.)*g(p.x-1165.,116.);
 light+=vec3(-.041,-.017,-.006)*g(y-69.,77.)*g(p.x-1590.,511.);
 light+=vec3(.006,.008,.008)*g(p.x-1050.,138.)*g(y,78.);
 light=mix(light,vec3(.20,.65,.97),.59*spot(p,vec2(584.,215.),vec2(76.,113.)));
 light+=vec3(.043,.056,.066)*spot(p,vec2(572.,460.),vec2(103.,361.));
 light+=vec3(.041,.006,.009)*spot(p,vec2(2287.,653.),vec2(80.,387.));
 return light;
}
// The upper bevel sees the darker underside of the glass. The side picks
// up an increasingly bright reflection below the shoulder.
vec3 panelShoulder(vec2 p,vec3 light,vec2 n,float d,bool left){
 float up=g(p.y-156.,6.);
 float side=abs(n.x);
 if(left){
  float roll=spot(p,vec2(26.,222.),vec2(26.,74.));
  light+=vec3(.077,.056,.033)*spot(p,vec2(504.,247.),vec2(44.,77.));
  light+=vec3(.108,.072,.021)*roll*g(d+2.1,1.5);
  light-=vec3(.102,.064,.031)*roll*g(d+5.24,2.62);
  light-=vec3(.142,.065,.019)*g(d+2.,1.75)*up*g(p.x-148.,176.);
 }else{
  float west=g(p.x-554.,29.);
  float band=smoothstep(745.,1086.,p.x)*(1.-smoothstep(1978.,2295.,p.x));
  light+=vec3(.135,.127,.057)*band*g(p.y-156.97,2.34);
  light+=vec3(.063,.046,.023)*band*g(p.y-158.45,.71);
  light-=vec3(.084,.057,.035)*band*g(p.y-160.4,.96);
  float northWest=west*(1.-smoothstep(301.,538.,p.y));
  vec3 inside=light;
  if(northWest>.001)inside=bg(p+vec2(6.,1.),8.);
  vec3 shoulder=mix(inside,vec3(.226,.62,.86),.65);
  shoulder+=vec3(.05,.084,.07)*g(p.y-350.,75.);
  light=mix(light,shoulder,(1.-smoothstep(-.7,1.1,-d-4.))*northWest*side*.95);
  light+=vec3(.038,.013,-.016)*g(p.x-566.,25.)*g(p.y-486.,104.);
  light-=vec3(.053,.027,.039)*g(p.x-563.,23.)*g(p.y-320.,76.);
  light+=vec3(.087,.029,-.019)*spot(p,vec2(611.,168.),vec2(59.,24.));
  light-=vec3(.011,.039,.085)*west*smoothstep(1050.,1370.,p.y);
  light=gloss(light,.62*g(d+5.46,1.25)*spot(p,vec2(572.,175.),vec2(22.,22.)));
  light=gloss(light,.31*g(d+5.68,1.22)*spot(p,vec2(2326.,171.),vec2(36.,23.)));
 }
 return light;
}
vec3 panel(vec2 p,vec3 c,vec4 box,bool left){
 float r=44.,d=sd(p,box,r);
 if(d>50.)return c;
 vec2 n=normalAt(p,box,r);
 float y=p.y-box.y,side=g(min(p.x-box.x,box.x+box.z-p.x),28.);
 float s=sd(p-vec2(0.,12.),box,r);
 c=shadow(c,s,.062,12.);c=shadow(c,d,.115*g(p.y-155.,21.),2.6);c=shadow(c,d,.25*smoothstep(1050.,1520.,p.y),6.1);
 if(d>2.)return c;
 float k=left?mix(16.,4.8,smoothstep(450.,1200.,p.y)):6.*spot(p,vec2(617.,325.),vec2(153.,310.));
 vec3 light=bg(p-n*(6.*g(d,5.)+1.5*g(d,14.)),k+1.8*g(d,8.));
 float south=smoothstep(675.,1530.,p.y);
 if(left){
  light=mix(light,vec3(.25,.61,.76),.04+.09*south);
  light=gloss(light,(.07-.035*g(p.x-24.,69.))*side+.024*g(d,11.));
  light+=vec3(.1,.049,.019)*g(y,55.);
  light+=vec3(.024,.01,.016)*g(p.x-457.,81.)*g(y,50.);
  light-=vec3(.05,.091,.15)*g(p.x-37.,19.)*g(p.y-1457.,109.);
  light-=vec3(.022,.026,-.012)*g(p.y-1361.,78.)*g(p.x-227.,172.);
  light+=vec3(.036,.018,.0)*g(p.x-283.,126.)*g(p.y-1136.,97.);
  light=gloss(light,.269*spot(p,vec2(214.,170.),vec2(155.,26.)));
  light+=vec3(.027,.034,.037)*spot(p,vec2(426.,159.),vec2(138.,83.));
  light+=vec3(-.025,-.006,.015)*g(y-147.,70.)*g(p.x-157.,279.);
  light+=vec3(-.005,-.026,-.061)*g(y-925.,303.)+.033*g(y-1290.,115.);
  light+=vec3(.018,.008,.0)*g(p.x-421.,70.)-.025*g(p.x-243.,110.)*g(y-790.,439.);
  light-=vec3(.039,.046,.037)*g(y-1095.,154.);
  light=gloss(light,.07*g(p.x-476.,54.)*g(y-1333.,79.)+.109*g(p.x-480.,29.)*g(y-346.,112.));
  light+=vec3(.006,.015,.072)*g(y-1350.,95.)-vec3(.022,.007,.002)*spot(p,vec2(406.,303.),vec2(107.,94.));
 }else{
  light=mix(light,vec3(.1,.67,.95),.012+.04*south);
  light=gloss(light,.036*side+.029*g(d,7.));
 }
 light=gloss(light,(left?.38:.31)*g(y-1.,48.)+.064*g(y,165.));
 if(!left)light=panelReflect(p,light,y);
 light=readable(light);
 float rim=g(d+1.75,1.75);
 float edgeY=smoothstep(1260.,1490.,p.y);
 float vertical=abs(n.x)*smoothstep(170.,275.,p.y);
 if(left){
  rim*=1.-(.32+.31*g(p.x-28.,66.))*vertical;
 }else{
  rim*=1.-.74*g(y,5.);
  rim*=1.+(.73*g(p.x-556.,114.)+.22)*vertical;
  light+=vec3(.067,.026,-.015)*g(d+9.,10.)*g(p.x-556.,62.)*g(p.y-803.,263.);
  light+=vec3(.012,.038,.06)*g(d+.85,1.68)*vertical;
  light-=vec3(.027,.018,.017)*g(d+4.2,1.5)*g(p.x-2340.,42.);
 }
 light=gloss(light,rim*(left?.556:.462)*(1.-.66*south));
 light=gloss(light,g(d+5.5,1.2)*((left?.42:.19)*g(y,87.)+(left?.08:.0)*g(y-1360.,30.)));
 light+=vec3(.0,.031,.049)*g(d+6.,11.)*(.28+.61*south);
 float lowerArc=sd(p,vec4(31.5,161.,485.,1350.8),39.);
 if(left) {
   light=gloss(light,(.395+.168*g(p.x-458.,52.))*g(d+4.3,1.14)*edgeY*(1.-.96*vertical)+.234*g(d+1.18,1.15)*abs(n.x));
   light+=vec3(-.042,.035,.114)*g(d+1.85,1.67)*vertical*(1.-edgeY);
   light-=vec3(.155,.151,.24)*g(d+1.83,1.82)*g(y-1371.,36.);
   light+=vec3(.028,.032,-.018)*g(y-1345.,31.)*g(p.x-424.,78.);
   light+=vec3(.012,.006,.022)*g(y-1342.,19.);
   float cove=g(p.x-53.,52.)*smoothstep(1461.,1485.,p.y);
   light-=vec3(.046,.036,.059)*cove;
   light=gloss(light,.434*g(lowerArc+.62,1.13)*cove+.199*g(d+2.26,1.45)*cove);
   light=gloss(light,.242*g(lowerArc+.73,1.07)*g(p.x-157.,141.)*smoothstep(1485.,1501.,p.y));
 }else{
   light=gloss(light,.19*g(d+2.8,1.37)*abs(n.x));
   light+=vec3(-.018,.042,.057)*g(d+4.,27.)*south;
   light=gloss(light,.145*g(d+1.31,1.35)*south);
   light*=1.-.082*g(d+4.,18.)*south;
 }
 if(d>-91.||p.y<338.)light=panelShoulder(p,light,n,d,left);
 return mix(c,light,fill(d));
}
vec3 pill(vec2 p,vec3 c,vec4 box,float r,float style){
 float d=sd(p,box,r);
 if(d>33.)return c;
 vec2 n=normalAt(p,box,r);
 float v=(p.y-box.y)/box.w;
 float s=sd(p-vec2(0.,8.),box,r);
 c=shadow(c,s,style==1.?.086:.089,12.);
 if(d>1.)return c;
 vec3 b=bg(p-n*(3.*g(d,7.)+1.),style==1.?21.:5.);
 vec3 body=mix(b,vec3(.055,.67,.99),style==1.?.6:.299);
 float hl=.222*g(v+.075,.39)+.20*g(v-1.08,.30)+.045*g(d,12.);
 if(style==1.){
   body=mix(b,vec3(.074,.42,.65),.38);
   hl=.50*g(v+.02,.38)+.072*g(v-1.,.25)+.06*g(d,14.)+.122*g(p.x-290.,182.)+.038-.045*g(v-.86,.17);
   body+=vec3(.013,.025,.041);
   body+=.137*g(p.x-193.,31.)*g(v-1.,.041);
   body+=vec3(.123,.062,.039)*g(p.x-476.,54.);
   body-=vec3(.069,.027,.004)*g(p.x-398.,77.)*g(v-.73,.39);
   body=gloss(body,.106*g(v,.071)+.06*g(v-.23,.16)*g(p.x-138.,91.));
 }
 if(style==2.){
  hl+=.046;
  body+=vec3(.001,.007,.004)+vec3(.042,.046,.03)*v;
 }
 if(box.x<690.&&style!=1.)body-=vec3(.073,.096,.077);
 if(box.x>1880.)body+=vec3(.062,-.024,-.045);
 if(style==1.)hl+=.18*g(d,2.5)*g(v,.5);body=gloss(body,hl+(style==2.&&box.x>700.&&box.x<800.?.112:.067)*g(d+1.5,1.3));
 if(box.x>1760.&&box.x<1840.)body-=vec3(.062,.052,.034)*g(v-.45,.36);
 if(box.x<690.&&style!=1.)body+=vec3(.046,.038,.03)*g(v-.51,.401)*g(d+4.,12.);
 body=readable(body);
 return mix(c,body,fill(d));
}
vec3 toolbar(vec2 p,vec3 c){
 c=pill(p,c,vec4(613.,51.,70.,71.),35.,0.);
 c=pill(p,c,vec4(545.,51.,70.,71.),35.,2.);
 c=pill(p,c,vec4(710.5,47.6,784.5,78.),39.,2.);
 c=pill(p,c,vec4(1522.,47.8,214.,77.7),38.8,0.);
 c=pill(p,c,vec4(1764.,47.4,78.5,78.5),39.,2.);
 return pill(p,c,vec4(1883.,47.6,329.5,78.),39.,0.);
}
vec3 scrollBed(vec2 p,vec3 c,vec4 box){
 float d=sd(p,box,11.);
 if(d>2.)return c;
 vec3 a=bg(p-2.8*normalAt(p,box,11.)*g(d,4.),5.);
 return mix(c,gloss(mix(c,a,.48),.207+.032*g(d+1.,2.7)),fill(d));
}
vec3 lists(vec2 p,vec3 c){
 vec4 rect=vec4(43.,469.,459.8,1043.);
 float d=sd(p,rect,30.);
 if(d<2.){
  float edge=g(min(p.x-43.,503.-p.x),41.);
  vec3 b=mix(c,bg(p-normalAt(p,rect,30.)*4.*g(d,7.),9.),.26);
  vec3 l=gloss(b,.11*g(p.y-466.,22.)+.061*g(d+1.,2.)+.049*edge);
  l=gloss(l,.045*g(p.y-1511.,42.));
  c=mix(c,readable(l),fill(d));
 }
 return scrollBed(p,c,vec4(475.6,554.,23.,942.));
}
// Vary transmission through the lower, optically denser part of the pane.
vec3 depthTint(vec3 col,vec2 p){
 float u=smoothstep(965.,1290.,p.y);
 float fold=g(p.y-1165.,176.);
 float top=g(p.y-951.,124.);
 float end=smoothstep(1433.,1518.,p.y);
 float side=smoothstep(1150.,2070.,p.x);
 vec3 gain=vec3(.928,.775,.87);
 col=mix(col,col*gain+vec3(.029,.14,.105),fold);
 col+=vec3(-.013,-.020,-.007)*g(p.y-1216.,136.)*(1.-side);
 col+=vec3(.012,.009,-.024)*side*g(p.y-1345.,235.);
 col+=vec3(-.003,.002,.004)*top;
 col+=vec3(.004,.0,-.019)*u*(1.-side);
 col+=end*vec3(.042,.022,.023);
 col+=vec3(-.006,-.021,-.005)*g(p.y-1433.,47.)*g(p.x-883.,229.);
 col+=vec3(.001,.007,.019)*g(p.y-1168.,196.)*g(p.x-1305.,286.);
 // A gradual change in the density of the tint toward the far end.
 float edge=smoothstep(1500.,1990.,p.x);
 float tint=g(p.y-1297.,175.)*edge;
 col+=vec3(.02,.025,-.005)*g(p.y-1118.,133.)*edge;
 col-=vec3(.027,.023,.026)*edge*g(p.y-1411.,122.);
 col.b*=1.-.38*(1.-smoothstep(.19,.54,col.b))*tint;
 col+=vec3(.015,.018,.021)*spot(p,vec2(1718.,1210.),vec2(128.,67.));
 return col;
}
vec3 tableGlass(vec2 p,vec3 c){
 vec4 box=vec4(581.5,846.8,1705.6,670.);
 float d=sd(p,box,26.);
 if(d<1.){
   vec3 b=mix(c,bg(p-normalAt(p,box,26.)*g(d,5.)*4.,2.),.062);
   float south=smoothstep(860.,1420.,p.y);
   b=mix(b,vec3(.12,.51,.57),.063+.143*south);
   b*=1.-.039*south;
   b+=vec3(.005,-.013,-.022)+vec3(.018,.046,.021)*g(p.y-1283.,111.)+vec3(.003,.017,-.013)*g(p.y-1500.,50.)+vec3(.0,.015,.048)*g(p.y-1147.,106.)*smoothstep(1490.,1940.,p.x);
   b=readable(depthTint(b,p));
   b=gloss(b,.2*g(d+1.4,1.55)*g(p.y-846.,76.)+.08*g(d,2.)*g(p.x-2280.,15.));
   c=mix(c,b,fill(d));
 }
 box=vec4(589.3,rowTop,1690.2,113.5);
 d=sd(p,box,23.);
 if(d<3.&&p.y>=933.&&p.y<1518.){
  vec2 n=normalAt(p,box,23.);
  float y=p.y-rowTop;
  vec3 b=bg(p-4.*n*g(d,5.),6.);
  b=mix(c,b,.252);
  float diffusion=smoothstep(1720.,2040.,p.x);
  if(diffusion>.0) b=mix(b,bg(p-5.*n*g(d,6.),30.),diffusion*.69);
  b=mix(b,vec3(.008,.29,.587),.219);b-=vec3(.035,.007,.0);
  b=gloss(b,.272*g(y-1.,34.5)+.036*g(y-118.,29.)+.023*g(d,10.)+.009*g(y-83.,18.));
  b+=vec3(.0,.007,.014)*g(y-77.,64.)+vec3(.012,.021,.021)*diffusion;b=gloss(readable(b),.198*g(d+1.45,1.68));
  c=mix(c,b,fill(d));
 }
 return scrollBed(p,c,vec4(2302.,859.,22.,637.));
}
vec3 coverFrame(vec2 p,vec3 c){
 vec4 rect=vec4(596.3,204.6,420.2,424.5);
 float d=sd(p,rect,26.);
 if(d>80.)return c;
 float s=sd(p-vec2(1.,8.),rect,26.);
 c=shadow(c,s,.149,14.);c=shadow(c,d,.17*g(p.y-629.,27.),5.);
 c=shadow(c,s,.039,27.);
 if(d>2.)return c;
 vec2 n=normalAt(p,rect,26.);
 float vy=(p.y-204.)/425.;
 vec3 b=bg(p-10.*n*g(d,8.),3.);
 b=mix(b,vec3(.12,.31,.42),.25);
 b*=1.-.43*g(d+2.,2.);
 b=gloss(b,.15+.036*n.y+.075*abs(n.x)+.26*g(d+4.,2.4));
 b+=vec3(-.1,.021,.06)*g(d+8.,4.)*abs(n.x);
 b=gloss(b,.66*g(d+7.,1.5)*abs(n.y)+.56*g(d+1.2,1.1));
 b*=1.-(.4+.18*n.y)*g(d+11.,3.8);
 b=gloss(b,.81*g(p.x-925.,37.)*g(p.y-208.,13.)+.38*g(p.x-789.,123.)*g(p.y-626.,4.));
 b=gloss(b,g(abs(p.x-806.)-195.,6.)*g(abs(p.y-417.)-203.,6.));
 float top=max(-n.y,0.);
 float side=abs(n.x);
 b=mix(b,vec3(.039,.4,.683),top*.68);
 b*=1.-.32*top*g(d,1.3);
 b=gloss(b,.23*top*g(d+3.8,1.85)+.71*top*g(d+7.,1.65));
 b=gloss(b,.90*g(p.x-924.,27.)*g(p.y-211.,6.)+.95*g(abs(p.x-806.)-193.,8.)*g(p.y-215.,5.));
 b+=vec3(.0,.055,.107)*side*g(d+4.,4.3);
 b=gloss(b,.41*side*g(d+3.,1.4)*g(p.y-242.,123.));
 b+=vec3(.088,.0,-.017)*g(vy-1.,.019)*g(d+8.,3.6);
 b+=vec3(-.227,-.101,.035)*g(d+4.,2.35)*side;
 b+=vec3(-.168,-.01,.085)*g(d+1.,1.75)*side;
 b-=vec3(.35,.18,.124)*g(d+3.7,1.9)*max(0.,n.y);
 b+=vec3(.005,.11,.18)*g(d+1.14,1.3)*max(0.,n.y);
 b+=vec3(-.08,.02,.10)*top;
 b=gloss(b,.38*top*g(d+7.8,.95));
 b=gloss(b,.64*spot(p,vec2(609.,215.),vec2(6.,5.))+.61*spot(p,vec2(1002.,216.),vec2(5.,4.)));
 b=gloss(b,.26*spot(p,vec2(604.,609.),vec2(5.,8.))+.20*spot(p,vec2(1008.,612.),vec2(6.,6.)));
 b-=vec3(.07,.088,.06)*side*g(d+3.7,1.93)*g(p.y-450.,160.);
 return mix(c,b,fill(d));
}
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
vec3 lens(vec2 pos,vec2 p,vec3 c,float r,bool green){
 vec2 dp=p-pos;
 vec2 q=dp/vec2(r,r+1.);
 float k=length(q),d=(k-1.)*r;
 if(d>65.)return c;
 float s=length(dp-vec2(-1.,green?13.:9.))-r;
 c=shadow(c,s,green?.227:.087,green?14.:10.);
 if(green)c=gloss(c,.235*g(d,9.)*g(q.y+1.,.2)+.19*g(dp.x,27.)*g(d,9.)*g(q.y+1.,.29));
 else c=shadow(c,d,.115,3.3);
 c+=vec3(.02,.042,.034)*g(q.y,.53)*g(d-3.,green?9.:4.3);
 if(green){
  c-=vec3(.058,.036,.04)*g(d-6.,6.5)*g(q.y+1.,.27);
  c-=vec3(.014,.026,.075)*g(d-.7,4.)*g(q.y-1.,.41);
 }
 if(d>1.)return c;
 vec3 b=bg(p-dp*(.1+.15*g(d,9.)),4.);
 b=mix(b,vec3(.11,.51,.75),.35);
 vec3 a=green?mix(b,vec3(.354,.845,.12),.941):gloss(b,.04);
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
 return mix(c,a,fill(d));
}
vec3 compose(vec2 p,vec3 c){
 c=windowRim(p,c);
 if(p.y<152.)c=toolbar(p,c);
 if(p.y>106.&&p.y<1572.){
   c=panel(p,c,vec4(25.5,154.4,494.8,1368.),true);
   c=panel(p,c,vec4(551.84,154.4,1790.49,1367.8),false);
   if(p.x<530.){
    c=pill(p,c,vec4(46.,navTop,449.,85.5),31.,1.);
    if(expanded)c=lists(p,c);
   }else if(album){
    if(p.y<711.)c=coverFrame(p,c);
    if(p.y>560.&&p.y<845.){
      c=lens(vec2(673.,741.8),p,c,71.5,true);
      c=lens(vec2(837.2,744.1),p,c,46.1,false);
      c=lens(vec2(974.8,744.1),p,c,46.1,false);
      c=lens(vec2(1112.1,744.1),p,c,45.8,false);
    }
    if(p.y>841.)c=tableGlass(p,c);
   }
 }
 if(p.y>1515.){c*=1.-vec3(.186,.071,.033)*g(p.y-1531.,11.);c=player(p,c);}
 return c;
}
void main(){
 vec2 pix=vec2(gl_FragCoord.x,view.y-gl_FragCoord.y);
 vec2 p=(pix-.5*view)*px+vec2(1184.,875.);
 vec3 c=bg(p,0.);
 if(shown&&all(greaterThanEqual(p,vec2(0.)))&&all(lessThan(p,vec2(2368.,1750.))))c=compose(p,c);
 vec3 h=fract(vec3(floor(pix).xyx)*vec3(.1031,.11369,.13787));
 h+=dot(h,h.yzx+19.19);
 float noise=fract((h.x+h.y)*h.z)-.5;
 c+=noise*(.006*g(p.x-260.,299.)+.004+.003*smoothstep(1531.,1551.,p.y))*float(shown);
 result=vec4(c,1.);
}
