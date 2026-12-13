// Spotify-style example · scene layer for the aqua engine.
// Everything here was fitted by the winner (winners/spotify/src/optics.glsl, player.glsl) to the one
// original picture at 2368 x 1750: reflections of the wallpaper, light patches, per-control and
// per-row corrections, the bar's measured profile. Coordinates are the winner's stage units. The
// engine only uses this layer while the page geometry and DPR match what it was fitted to.
export default `
// ---- window frame
vec3 scnFrame(vec2 p,vec3 c){return gloss(c,.15*g(p.y-4.8,2.)*g(p.x-125.,350.));}

// ---- panes: i = 0 sidebar, 1 main
float scnPanelBlur(int i,vec2 p){return i==1?6.*spot(p,vec2(617.,325.),vec2(153.,310.)):0.;}
float scnPanelSide(int i,vec2 p){return i==0?-.035*g(p.x-24.,69.):0.;}
vec3 scnPanelLight(int i,vec2 p,vec3 light,float y){
  if(i!=0)return light;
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
  return light;
}
vec3 scnPanelReflect(int i,vec2 p,vec3 light,float y){
 if(i!=1)return light;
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
float scnPanelRimSide(int i,vec2 p){return i==0?-.31*g(p.x-28.,66.):.73*g(p.x-556.,114.);}
vec3 scnPanelEdge(int i,vec2 p,vec3 light,float d){
 if(i!=1)return light;
 light+=vec3(.067,.026,-.015)*g(d+9.,10.)*g(p.x-556.,62.)*g(p.y-803.,263.);
 light-=vec3(.027,.018,.017)*g(d+4.2,1.5)*g(p.x-2340.,42.);
 return light;
}
float scnPanelLowerRim(int i,vec2 p){return i==0?.168*g(p.x-458.,52.):0.;}
vec3 scnPanelBottom(int i,vec2 p,vec3 light,float d,float y){
 if(i!=0)return light;
 light+=vec3(.028,.032,-.018)*g(y-1345.,31.)*g(p.x-424.,78.);
 float lowerArc=sd(p,vec4(31.5,161.,485.,1350.8),39.);
 float cove=g(p.x-53.,52.)*smoothstep(1461.,1485.,p.y);
 light-=vec3(.046,.036,.059)*cove;
 light=gloss(light,.434*g(lowerArc+.62,1.13)*cove+.199*g(d+2.26,1.45)*cove);
 light=gloss(light,.242*g(lowerArc+.73,1.07)*g(p.x-157.,141.)*smoothstep(1485.,1501.,p.y));
 return light;
}
// The upper bevel sees the darker underside of the glass. The side picks
// up an increasingly bright reflection below the shoulder.
vec3 scnPanelShoulder(int i,vec2 p,vec3 light,vec2 n,float d){
 if(!(d>-91.||p.y<338.))return light;
 float up=g(p.y-156.,6.);
 float side=abs(n.x);
 if(i==0){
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

// ---- capsules: the selected nav item sits in the sidebar (y > 150), the rest in the toolbar
float scnPillSheen(int i,vec2 p){return piBox[i].y>150.?.122*g(p.x-290.,182.):0.;}
vec3 scnPillBody(int i,vec2 p,vec3 body,float v){
 if(piBox[i].y<150.)return body;
 body+=.137*g(p.x-193.,31.)*g(v-1.,.041);
 body+=vec3(.123,.062,.039)*g(p.x-476.,54.);
 body-=vec3(.069,.027,.004)*g(p.x-398.,77.)*g(v-.73,.39);
 return body;
}
float scnPillTopline(int i,vec2 p,float v){return piBox[i].y>150.?.06*g(v-.23,.16)*g(p.x-138.,91.):0.;}
vec3 scnPillTone(int i,vec2 p,vec3 body){
 vec4 box=piBox[i];
 if(box.y>150.)return body;
 if(box.x<690.)body-=vec3(.073,.096,.077);
 if(box.x>1880.)body+=vec3(.062,-.024,-.045);
 return body;
}
vec3 scnPillAfter(int i,vec2 p,vec3 body,float v,float d){
 vec4 box=piBox[i];
 if(box.y>150.)return body;
 if(box.x>1760.&&box.x<1840.)body-=vec3(.062,.052,.034)*g(v-.45,.36);
 if(box.x<690.)body+=vec3(.046,.038,.03)*g(v-.51,.401)*g(d+4.,12.);
 return body;
}

// ---- track table: light bands and the denser lower part of the pane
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
vec3 scnWell(int i,vec2 p,vec3 b){
 b+=vec3(.018,.046,.021)*g(p.y-1283.,111.)+vec3(.003,.017,-.013)*g(p.y-1500.,50.)+vec3(.0,.015,.048)*g(p.y-1147.,106.)*smoothstep(1490.,1940.,p.x);
 return depthTint(b,p);
}
vec3 scnRowDiffuse(vec2 p,vec3 b,vec2 n,float d){
 float diffusion=smoothstep(1720.,2040.,p.x);
 if(diffusion>.0) b=mix(b,bg(p-5.*n*g(d,6.),30.),diffusion*.69);
 return b;
}
vec3 scnRowTint(vec2 p,vec3 b){return b+vec3(.012,.021,.021)*smoothstep(1720.,2040.,p.x);}

// ---- cover: two glints of the wallpaper
float scnCoverGlint(vec2 p){return .81*g(p.x-925.,37.)*g(p.y-208.,13.)+.38*g(p.x-789.,123.)*g(p.y-626.,4.);}
float scnCoverSpark(vec2 p){return .90*g(p.x-924.,27.)*g(p.y-211.,6.);}

// ---- bottom bar, in the winner's bar frame (stage x, stage y - 1520)
vec2 scnBarProfile(vec2 p,vec2 dCore){
  float e=abs(p.x-1184.);
  float left=1.85*smoothstep(255.,717.,e)+1.09*smoothstep(680.,1165.,e);
  float right=.32*smoothstep(289.,621.,e)+2.09*smoothstep(667.,762.,e)+.54*smoothstep(935.,1100.,e);
  float t=24.11+.22*smoothstep(350.,650.,e)+mix(left,right,smoothstep(1120.,1400.,p.x));
  float b=217.04-3.0*pow(e/1130.,1.72)+.24*plG(p.x-760.,155.);
  float it=29.+5.64*smoothstep(301.,718.,e)+.26*smoothstep(920.,1100.,e);
  it-=2.78*plG(p.x-1794.,151.);
  it+=.76*plG(p.x-641.,125.)-.41*plG(p.x-138.,124.);
  float ib=208.15-2.03*pow(e/1130.,2.75);
  float ri=36.73-1.35*plG(p.x,290.)*plG(p.y-21.,61.)-3.98*plG(p.x-2376.,138.)*plG(p.y-35.,79.);
  float ro=43.67-.46*plG(p.x-2276.,247.)+.33*plG(p.x-34.,269.);
  return vec2(sd(p,vec4(19.37,t,2329.43,b-t),ro),sd(p,vec4(27.16,it,2311.61,ib-it),ri));
}
vec3 scnBarCast(vec2 q,vec3 c){
  c+=vec3(6.,14.,52.)*plL(q,2224.,24.,113.,22.);
  c+=vec3(26.,34.,42.)*plL(q,2349.,125.,6.,72.);
  c+=vec3(8.,14.,26.)*plL(q,2354.,173.,20.,37.);
  c+=vec3(0.,13.,4.)*plL(q,16.,136.,7.,44.);
  c+=vec3(6.,11.,24.)*plL(q,1516.,23.,114.,17.);
  c+=vec3(1.,12.,18.)*plL(q,1196.,216.,278.,23.);
  c+=vec3(6.,10.,15.)*plL(q,1166.,25.,236.,5.);
  return c;
}
float scnBarReveal(vec2 p){return plG(p.x-1246.,459.)*plG(p.y-58.,32.);}
vec3 scnBarDepth(vec2 p,vec3 c){
  float x=p.x,y=p.y;
  float cut=132.+.083*(x-600.)-.000053*(x-600.)*(x-600.);
  return c+vec3(7.,17.,24.)*plH(cut-y,1.1)*plG(x-511.,260.);
}
const vec4 plIllumSpots[15]=vec4[15](
  vec4(521.,82.,217.,80.),
  vec4(754.,72.,109.,54.),
  vec4(908.,77.,119.,46.),
  vec4(42.,128.,108.,99.),
  vec4(397.,32.,330.,12.),
  vec4(1187.,215.,162.,37.),
  vec4(1187.,208.,107.,10.),
  vec4(1187.,169.,250.,65.),
  vec4(1604.,79.,157.,119.),
  vec4(1630.,26.,100.,32.),
  vec4(1844.,117.,154.,140.),
  vec4(1187.,32.,358.,8.),
  vec4(1653.,38.,166.,8.),
  vec4(561.,40.,153.,13.),
  vec4(2070.,36.,89.,10.));
const vec3 plIllumColors[15]=vec3[15](
  -vec3(11.,6.,23.),
  -vec3(5.,3.,1.),
  -vec3(5.,11.,4.),
  vec3(14.,33.,40.),
  vec3(-11.,-12.,5.),
  vec3(54.,59.,63.),
  vec3(76.,35.,18.),
  vec3(-2.,-7.,19.),
  -vec3(2.,6.,1.),
  vec3(4.,5.,7.),
  vec3(-3.,6.,17.),
  vec3(9.,10.,10.),
  vec3(9.,8.,13.),
  -vec3(6.,7.,5.),
  vec3(11.,10.,8.));
vec3 plIllum(vec2 p,vec3 c) {
  for(int i=0;i<15;++i) {
    vec4 spotData=plIllumSpots[i];
    vec2 st=(p-spotData.xy)/spotData.zw;
    c+=plIllumColors[i]*exp(-dot(st,st));
  }
  return c;
}
const vec4 plBlueSpots[13]=vec4[13](
  vec4(2002.,49.,361.,46.),
  vec4(2287.,87.,235.,65.),
  vec4(2347.,77.,170.,130.),
  vec4(2319.,64.,78.,52.),
  vec4(2341.,172.,31.,77.),
  vec4(2020.,153.,171.,48.),
  vec4(2160.,42.,187.,51.),
  vec4(2228.,49.,68.,18.),
  vec4(2227.,40.,137.,35.),
  vec4(1938.,102.,80.,29.),
  vec4(1981.,148.,74.,21.),
  vec4(2226.,65.,43.,11.),
  vec4(2291.,52.,27.,16.));
const vec3 plBlueColors[13]=vec3[13](
  -vec3(14.,11.,2.),
  vec3(36.,45.,94.),
  vec3(-11.,-12.,3.),
  vec3(57.,44.,21.),
  vec3(31.,34.,39.),
  vec3(8.,9.,7.),
  vec3(32.,31.,60.),
  vec3(151.,62.,2.),
  vec3(-25.,3.,4.),
  vec3(17.,13.,10.),
  -vec3(8.,10.,10.),
  vec3(13.,12.,6.),
  -vec3(8.,7.,7.));
vec3 plBlue(vec2 p,vec3 c) {
  for(int i=0;i<13;++i) {
    vec4 spotData=plBlueSpots[i];
    vec2 st=(p-spotData.xy)/spotData.zw;
    c+=plBlueColors[i]*exp(-dot(st,st));
  }
  return c;
}
vec3 plBands(vec2 p,vec3 c){
  float x=p.x,y=p.y, dx=x-1725., cx=x-2194.;
  float l1=71.-.147*dx+.000096*dx*dx+.213*max(1683.-x,0.)-2.3*plG(x-1690.,26.);
  float l2=42.-.021*cx+.000248*cx*cx;
  float l3=61.-.443*(cx-6.)-.000615*(cx-6.)*(cx-6.);
  float primary=plH(y-l1,1.25)*smoothstep(1550.,1720.,x)*plG(x-1797.,176.)*exp(-max(y-l1,0.)/43.);
  float secondary=plH(y-l2,1.1)*plH(l3-y,1.6+5.*plG(x-2222.,24.));
  float rim=92.-.331*(x-2180.)-y-2.5*plG(x-2181.,4.);
  float sliver=plH(y-54.+.64*(x-2220.)-.0058*(x-2220.)*(x-2220.),.87);
  sliver*=plH(rim,1.2)*smoothstep(2180.,2183.,x)*smoothstep(48.,76.,y);
  c+=vec3(16.,21.,29.)*primary;
  c+=secondary*(vec3(24.,18.,13.)*plL(p,2020.,71.,158.,78.)+vec3(15.,11.,-2.)*plL(p,2180.,46.,114.,43.));
  c+=vec3(26.,13.,1.)*plL(p,2229.,49.,32.,10.);
  c+=vec3(15.,7.,-1.)*plL(p,2173.,99.,55.,22.);
  c-=vec3(5.,4.,3.)*plL(p,2308.,47.,39.,12.);
  c+=vec3(10.,6.,3.)*plL(p,2228.,46.,82.,4.5);
  c+=vec3(4.,3.,1.)*plH(l3-y,1.1)*plL(p,2153.,71.,94.,24.);
  return c+sliver*vec3(34.,25.,6.)*plL(p,2205.,76.,91.,21.);
}
vec3 plStreaks(vec2 p,vec3 c){
  float a=p.y-158.+.476*(p.x-2000.);
  float b=172.-.247*(p.x-2000.)-p.y;
  float h=p.y-184.+.314*(p.x-2000.);
  c+=vec3(10.,12.,12.)*plH(a,4.)*plH(b,2.1)*plL(p,2007.,157.,140.,65.);
  c+=vec3(9.,9.,9.)*plG(b-4.,7.5)*plH(b,3.3)*plG(p.x-2006.,104.);
  c+=vec3(28.,27.,25.)*plH(h-.8,1.6)*exp(-max(h-4.,0.)/14.)*plG(p.x-1970.,125.);
  c+=vec3(8.,8.,9.)*plL(p,2014.,173.,78.,24.);
  return c;
}
vec3 scnBarLight(vec2 q,vec3 glass){
  glass=plIllum(q,glass);
  if(q.x>1430.)glass=plStreaks(q,plBands(q,plBlue(q,glass)));
  return glass;
}
vec3 scnCrownTint(vec2 p,vec3 tint,vec2 d,float outer){
  float x=p.x;
  tint+=vec3(11.,13.,15.)*plG(x-261.,132.)*outer;
  tint+=vec3(32.,23.,18.)*plG(x-2246.,77.)*outer;
  tint+=vec3(55.,39.,31.)*plG(x-1580.,249.)*outer;
  tint+=vec3(26.,24.,21.)*plG(x-911.,92.)*outer;
  tint-=18.*plG(x-579.,135.)*outer;
  tint+=vec3(11.,15.,13.)*plG(x-1450.,216.)*plG(d.x+2.25,2.46);
  tint-=vec3(20.,18.,18.)*plG(x-2037.,105.)*outer;
  tint+=vec3(19.,16.,12.)*plG(x-239.,292.)*plG(d.x+3.5,1.34);
  tint+=vec3(29.,31.,36.)*plG(x-531.,207.)*plG(d.x+4.21,1.45);
  tint+=vec3(16.,12.,13.)*plG(x-1991.,61.)*plG(d.x+5.1,1.84);
  tint+=23.*plG(d.x+4.68,1.17)*plG(x-1644.,285.);
  return tint;
}
vec3 scnCrownRes(vec2 p,vec3 res,vec2 d){
  float x=p.x;
  float inner=plG(d.y-.12,1.24);
  res-=17.*inner*plG(x-834.,111.);
  res+=vec3(23.,22.,20.)*plG(d.y+1.15,4.12)*plG(x-1621.,209.);
  res+=vec3(10.,11.,14.)*plG(d.y+2.,2.65)*plG(x-848.,132.);
  res+=vec3(10.,8.,13.)*plG(d.y+1.45,1.78)*plG(x-260.,201.);
  return res;
}
vec3 scnSoleTint(vec2 p,vec3 tint,vec2 d,float edge){
  float x=p.x;
  tint+=edge*12.*plG(x-2195.,142.);
  tint+=vec3(28.,20.,17.)*plG(1.15+d.x,1.18)*plG(x-1330.,171.);
  return tint;
}
vec3 scnSoleRes(vec2 p,vec3 res,vec2 d){
  float x=p.x;
  res+=vec3(0.,6.,6.)*plG(x-620.,271.)*plG(d.y-.5,1.71);
  res+=vec3(32.,26.,25.)*plL(p,1836.,207.,15.,6.);
  res+=vec3(85.,73.,72.)*plL(p,1835.,206.,9.,2.8);
  return res;
}
vec3 scnShell(vec2 p,vec3 shell,vec2 d){
  shell+=vec3(37.,35.,39.)*plL(p,2340.,58.,59.,32.);
  shell+=vec3(77.,65.,58.)*plL(p,2336.,48.,15.,18.)*plG(d.x+1.9,2.31);
  shell+=vec3(16.,17.,17.)*plL(p,32.,48.,19.,15.)*plG(d.x+1.19,1.33);
  return shell;
}
vec3 scnBarGlass(vec2 q,vec3 glass){
  glass+=vec3(5.,6.,5.)*plL(q,2239.,56.,73.,12.);
  glass+=vec3(11.,8.,6.)*plG(q.y-69.+.7*(q.x-2188.),2.2)*plL(q,2200.,68.,26.,19.);
  return glass;
}
vec3 plStar(vec2 p,vec3 c){
  vec2 d=p-vec2(1435.,26.1);
  float shaft=plL(d,0.,31.,2.4,57.)*.18+plL(d,0.,5.,5.6,29.)*.31;
  float cross=plL(d,0.,0.,82.,4.)*.28+plL(d,0.,0.,44.,8.)*.48;
  float halo=plL(d,0.,0.,50.,24.)*.49+plL(d,0.,0.,81.,39.)*.18;
  float spokes=plG(d.x-.88*d.y,2.6)*plG(d.y,25.)+plG(d.x+.61*d.y,3.2)*plG(d.y,27.);
  float core=plL(d,0.,0.,13.,10.)*1.12+plL(d,0.,0.,25.,18.)*.59;
  float strength=.59*core+.211*spokes+.308*halo+.27*cross+.411*shaft;
  c=mix(c,vec3(38.,96.,149.),.56*plL(d,0.,-14.,44.,27.)*plH(-d.y-2.,1.8));
  strength+=.151*plL(d,0.,-5.,47.,6.2);
  strength+=.149*plL(d,0.,63.,2.44,47.);
  vec3 v=c+vec3(103.,125.,152.)*strength;
  vec3 excess=max(vec3(0.),v-vec3(231.));
  return v-excess+24.*excess/(vec3(24.)+excess);
}
const vec4 plGleamsSpots[8]=vec4[8](
  vec4(919.,29.,39.,6.4),
  vec4(919.,31.,51.,18.),
  vec4(1046.,29.,37.,2.02),
  vec4(800.,25.,57.,3.),
  vec4(1803.,25.,1.5,4.5),
  vec4(2163.,29.,63.,5.),
  vec4(2338.,57.,22.,28.),
  vec4(2352.,127.,7.,63.));
const vec3 plGleamsColors[8]=vec3[8](
  vec3(41.,38.,38.),
  vec3(15.,16.,12.),
  vec3(32.,30.,33.),
  vec3(25.,21.,19.),
  vec3(57.,53.,48.),
  vec3(11.,14.,21.),
  vec3(22.,21.,19.),
  vec3(38.,42.,43.));
vec3 plGleams(vec2 p,vec3 c) {
  for(int i=0;i<8;++i) {
    vec4 spotData=plGleamsSpots[i];
    vec2 st=(p-spotData.xy)/spotData.zw;
    c+=plGleamsColors[i]*exp(-dot(st,st));
  }
  return c;
}
vec3 plRipples(vec2 p,vec3 c) {
  vec2 v=p-vec2(1690.,88.);
  v.y+=.238*v.x;
  float dia=length(v/vec2(39.,15.));
  c-=vec3(5.,13.,21.)*plL(v,0.,18.,35.,7.);
  c+=vec3(19.,34.,36.)*plL(v,0.,11.,18.,3.7);
  c+=vec3(10.,14.,17.)*plH(1.-dia,.12);
  c+=vec3(231.,193.,189.)*plL(v,.8,-8.6,7.5,2.23);
  c+=vec3(32.,41.,43.)*plL(v,0.,-9.,11.,3.33);
  vec2 q=p-vec2(1866.,66.);
  q.y+=.077*q.x;
  float lens=length(q/vec2(34.,16.));
  c-=vec3(12.,24.,30.)*plG(lens-1.18,.28)*smoothstep(1.,13.,q.y);
  c+=vec3(17.,15.,15.)*plL(q,0.,10.,22.,8.);
  c+=vec3(11.,16.,19.)*plH(1.-lens,.1)*smoothstep(0.,8.,q.y);
  c+=vec3(42.,49.,52.)*plL(q,-4.,14.,10.,2.18);
  return c;
}
vec3 plDrops(vec2 p,vec3 c) {
  vec2 d=(p-vec2(702.45,82.))*vec2(1.,.88);
  float r=length(d);
  c+=vec3(7.,12.,14.)*plH(7.54-r,.61);
  c+=vec3(35.,42.,39.)*plG(r-7.,.79)*smoothstep(-3.,5.,d.x-d.y);
  c+=vec3(43.,56.,59.)*plL(d,-3.,4.,3.1,2.7);
  c+=vec3(49.,48.,48.)*plL(d,-3.,-6.,1.2,1.3);
  vec2 m=p-vec2(664.,46.);
  float ell=length(m/vec2(25.,25.));
  vec3 bead=mix(c,vec3(44.,115.,122.),.94*plG(m.y+19.,7.));
  c=mix(c,bead,plH(1.-ell,.04));
  c+=vec3(3.,4.,4.)*plH(1.-ell,.17);
  c-=vec3(2.,4.,4.)*plG(1.07-ell,.13);
  c+=vec3(37.,41.,44.)*plL(m,1.,-22.,12.,3.6);
  c+=vec3(123.,117.,113.)*plL(m,2.,-22.,6.,1.46);
  c+=vec3(89.,94.,98.)*plL(m,-1.,-17.,5.,2.0);
  c+=vec3(111.,107.,103.)*plL(m,-5.,23.,5.,2.31);
  c+=vec3(84.,87.,84.)*plL(m,-4.,21.,1.6,1.5);
  vec2 n=(p-vec2(688.,39.))*vec2(1.,.85);
  c-=vec3(32.,46.,46.)*plL(n,1.,1.,6.,7.);
  c-=vec3(12.,24.,24.)*plG(length(n)-5.4,1.25);
  c+=vec3(24.,24.,27.)*plG(length(n)-4.,1.18);
  c+=vec3(78.,84.,88.)*plL(n,-1.,.4,3.6,3.76);
  c+=vec3(84.,80.,82.)*plL(n,-2.,-3.,1.4,1.23);
  return c;
}
vec3 plBead(vec2 p,vec3 c){
  vec2 k=p-vec2(1883.,38.);
  float edge=length(k/vec2(25.,16.));
  vec3 lens=vec3(67.,138.,179.);
  lens+=vec3(52.,51.,47.)*plL(k,0.,-7.,14.,10.);
  lens+=vec3(14.,14.,15.)*plG(edge-1.,.081);
  lens+=vec3(177.,157.,151.)*plL(k,0.,-5.75,5.1,3.7);
  lens+=vec3(113.,98.,92.)*plL(k,-1.,-13.8,5.1,1.6);
  return mix(c,lens,plH(1.-edge,.12)*(1.-smoothstep(-3.,8.,k.y)));
}
vec3 scnBarOver(vec2 q,vec3 c){
  if(q.y<230.) {
    c=plGleams(q,c);
    if(abs(q.x-1435.)<214.&&q.y<163.)c=mix(c,plStar(q,c),plG(max(0.,abs(q.x-1435.)-96.),40.)*plG(max(0.,q.y-97.),29.));
    if(q.x>1600. && q.x<1970.){
      c=plRipples(q,c);
      c+=vec3(22.,21.,19.)*plL(q,1830.,183.+.0015*(q.x-1830.)*(q.x-1830.),33.,3.6);
    }
    if(q.x>1848. && q.x<1918.)c=plBead(q,c);
    if(q.x>600. && q.x<726.)c=plDrops(q,c);
  }
  return c;
}
vec3 scnBarAfter(vec2 q,vec3 c){
  c-=vec3(1.,3.,3.)*plL(q,880.,148.,185.,31.);
  c-=vec3(1.,1.,5.)*plL(q,1756.,144.,227.,40.);
  c+=vec3(3.,4.,4.)*plL(q,913.,45.,133.,14.);
  c-=vec3(4.,3.,3.)*plL(q,2127.,174.,92.,33.);
  return c;
}
float scnNoise(vec2 p){return .006*g(p.x-260.,299.);}
`
