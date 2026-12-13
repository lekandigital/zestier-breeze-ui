// Player material. Local coordinates in design pixels, optical calculations in sRGB code values.
float plG(float a,float w) { a/=w; return exp(-a*a); }
float plL(vec2 p,float x,float y,float w,float h) {
  vec2 d=(p-vec2(x,y))/vec2(w,h);
  return exp(-dot(d,d));
}
float plH(float d,float w){ return smoothstep(-w,w,d); }
vec2 plProfile(vec2 p){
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
vec3 plTransmit(vec2 p,float d){
  float fog=smoothstep(58.,158.,p.y);
  float reveal=plG(p.x-1246.,459.)*plG(p.y-58.,32.);
  vec2 v=vec2(min(0.,p.x-64.)+max(0.,p.x-2304.),min(0.,p.y-70.)+max(0.,p.y-171.));
  vec2 uv=p+vec2(0.,1520.)-v*(.043*plG(d,22.)+.30*plG(d+1.,5.));
  float blur=mix(5.1,14.,fog)-2.68*plG(d,5.)-1.41*reveal;
  vec3 c=255.*bg(uv,max(1.8,blur));
  c+=.16*reveal*(c-255.*bg(uv,12.));
  vec3 tr=mix(vec3(.183,.209,.159),vec3(.125,.123,.148),fog);
  vec3 sc=mix(vec3(.047,0.,.036),vec3(.003,0.,.071),fog);
  return c*tr+c.g*sc;
}
vec3 plDepth(vec2 p,vec3 c) {
  float x=p.x, y=p.y, u=smoothstep(120.,1320.,x), r=smoothstep(800.,1950.,x);
  float cut=132.+.083*(x-600.)-.000053*(x-600.)*(x-600.);
  vec3 tint=vec3(6.,83.,86.)-u*vec3(21.,30.,27.)+r*vec3(14.,8.5,25.);
  vec3 sky=vec3(74.,69.,63.)+u*vec3(14.,5.,29.)-r*vec3(22.,8.,30.);
  vec3 shade=vec3(-13.,-21.,-13.)+u*vec3(29.,39.,23.)+r*vec3(-11.,-8.,4.);
  vec3 bounce=vec3(2.,28.,52.)+u*vec3(6.,20.,19.)+r*vec3(34.,33.,34.);
  c+=tint+sky*plG(y-17.,51.)+shade*plG(y-154.,33.)+bounce*exp((min(y,209.)-207.)/19.);
  c+=vec3(7.,17.,24.)*plH(cut-y,1.1)*plG(x-511.,260.);
  return c;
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
vec3 plCrown(vec2 p,vec3 c,vec2 d) {
  float x=p.x, e=abs(x-1184.);
  float outer=plG(d.x+mix(1.65,1.68,smoothstep(398.,680.,e)),mix(1.34,2.03,smoothstep(500.,1070.,e)));
  float inner=plG(d.y-.12,1.24);
  float core=plG(x-1218.,570.);
  float blue=smoothstep(1560.,2250.,x);
  vec3 tint=mix(vec3(34.,126.,115.),vec3(69.,139.,153.),core);
  tint=mix(tint,vec3(26.,120.,175.),blue);
  tint+=mix(62.,54.,smoothstep(510.,1060.,e))*outer;
  tint+=vec3(11.,13.,15.)*plG(x-261.,132.)*outer;
  tint+=vec3(32.,23.,18.)*plG(x-2246.,77.)*outer;
  tint+=vec3(55.,39.,31.)*plG(x-1580.,249.)*outer;
  tint+=vec3(26.,24.,21.)*plG(x-911.,92.)*outer;
  float crest=smoothstep(575.,1082.,e);
  tint+=vec3(17.,4.,3.)*plG(e-412.,312.)*outer;
  tint-=18.*plG(x-579.,135.)*outer;
  tint+=vec3(11.,15.,13.)*plG(x-1450.,216.)*plG(d.x+2.25,2.46);
  tint-=vec3(20.,18.,18.)*plG(x-2037.,105.)*outer;
  tint+=vec3(19.,16.,12.)*plG(x-239.,292.)*plG(d.x+3.5,1.34);
  tint+=vec3(29.,31.,36.)*plG(x-531.,207.)*plG(d.x+4.21,1.45);
  tint+=vec3(16.,12.,13.)*plG(x-1991.,61.)*plG(d.x+5.1,1.84);
  tint+=16.*plG(d.x+4.29,1.55)*plG(e-751.,138.);
  tint+=23.*plG(d.x+4.68,1.17)*plG(x-1644.,285.);
  tint+=26.*plG(d.x+4.7,1.12)*plG(x-1176.,195.);
  vec3 res=mix(tint,c,plH(-d.y+.3,1.35));
  res+=mix(33.,83.,crest)*inner;
  res+=26.*inner*plG(x-1199.,229.);
  res-=17.*inner*plG(x-834.,111.);
  res+=vec3(23.,22.,20.)*plG(d.y+1.15,4.12)*plG(x-1621.,209.);
  res+=vec3(10.,11.,14.)*plG(d.y+2.,2.65)*plG(x-848.,132.);
  res+=vec3(10.,8.,13.)*plG(d.y+1.45,1.78)*plG(x-260.,201.);
  return res;
}
vec3 plSole(vec2 p,vec3 c,vec2 d) {
  float x=p.x;
  float blue=smoothstep(310.,1360.,x);
  float e=abs(x-1184.);
  float edge=plG(d.x+1.32,1.39);
  float core=plG(x-1186.,250.);
  vec3 tint=mix(vec3(5.,85.,107.),vec3(9.,86.,123.),blue);
  tint+=edge*(15.+51.*core+12.*plG(x-2195.,142.));
  tint+=vec3(28.,20.,17.)*plG(1.15+d.x,1.18)*plG(x-1330.,171.);
  tint+=vec3(36.,35.,30.)*plG(d.y-2.9,.93)*smoothstep(0.,410.,x)*smoothstep(158.,464.,e);
  tint+=vec3(33.,33.,35.)*plG(d.y-1.6,1.3)*(1.-smoothstep(336.,645.,e));
  tint+=vec3(35.,24.,23.)*plG(x-1185.,164.);
  tint+=vec3(38.,30.,23.)*plG(x-1185.,42.);
  float inner=plG(d.y+.07,1.28);
  vec3 res=mix(tint,c,plH(-d.y+.7,2.02));
  res+=inner*mix(27.,58.,smoothstep(635.,1083.,e));
  res+=vec3(0.,6.,6.)*plG(x-620.,271.)*plG(d.y-.5,1.71);
  res+=vec3(62.,42.,24.)*plL(p,1186.,206.,26.,3.);
  res+=vec3(32.,26.,25.)*plL(p,1836.,207.,15.,6.);
  res+=vec3(85.,73.,72.)*plL(p,1835.,206.,9.,2.8);

  return res;
}
vec3 plSides(vec2 p,vec3 c,vec2 d){
  float x=p.x,y=p.y;
  float right=smoothstep(1000.,1500.,x);
  vec3 shell=mix(vec3(8.,104.,112.),vec3(10.,92.,141.),right);
  shell+=vec3(37.,35.,39.)*plL(p,2340.,58.,59.,32.);
  shell+=vec3(63.,50.,50.)*plG(d.x+1.39,1.05);
  shell+=vec3(75.,57.,46.)*right*plG(d.x+1.45,1.25)*plG(y-65.,75.);
  shell+=vec3(77.,65.,58.)*plL(p,2336.,48.,15.,18.)*plG(d.x+1.9,2.31);
  shell+=vec3(16.,17.,17.)*plL(p,32.,48.,19.,15.)*plG(d.x+1.19,1.33);
  vec3 res=mix(shell,c,plH(-d.y,.9));
  res+=plG(d.y,1.14)*mix(54.+29.*smoothstep(58.,129.,y),49.,right);
  return res;
}
vec3 plRims(vec2 p,vec3 c,vec2 d){
  vec3 res=mix(plCrown(p,c,d),plSole(p,c,d),smoothstep(84.,124.,p.y));
  float side=smoothstep(14.,39.,min(p.x-19.,2349.-p.x));
  return mix(plSides(p,c,d),res,side);
}
vec3 plDisc(vec2 p,vec3 c){
  vec2 q=p-vec2(1183.055,94.51);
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
vec3 player(vec2 p,vec3 base) {
  vec2 q=p-vec2(0.,1520.);
  if(q.y < -12. || q.y > 253. || q.x < -16. || q.x>2383.)return base;
  vec2 d=plProfile(q);
  float shadow=plG(max(0.,d.x),6.+smoothstep(36.,167.,q.y)*10.);
  float castAmount=smoothstep(33.,144.,q.y);
  vec3 c=255.*base*(1.-mix(.154,.552,castAmount)*shadow)+vec3(0.,4.,11.)*shadow;
  c+=vec3(6.,14.,52.)*plL(q,2224.,24.,113.,22.);
  c+=vec3(26.,34.,42.)*plL(q,2349.,125.,6.,72.);
  c+=vec3(8.,14.,26.)*plL(q,2354.,173.,20.,37.);
  c+=vec3(0.,13.,4.)*plL(q,16.,136.,7.,44.);
  c+=vec3(6.,11.,24.)*plL(q,1516.,23.,114.,17.);
  c+=vec3(1.,12.,18.)*plL(q,1196.,216.,278.,23.);
  c+=vec3(6.,10.,15.)*plL(q,1166.,25.,236.,5.);
  float disc=length(q-vec2(1183.,95.));
  if(d.x<2.){
    vec3 glass=plIllum(q,plDepth(q,plTransmit(q,d.y)));
    if(q.x>1430.)glass=plStreaks(q,plBands(q,plBlue(q,glass)));
    if(d.y>-8.){
      glass=mix(glass,plRims(q,glass,d),smoothstep(-8.,-4.,d.y));
      vec3 glint=bg(p-vec2(0.,6.)*(1.-2.*smoothstep(80.,154.,q.y)),2.7);
      glass+=plH(d.y,.9)*(vec3(18.,20.,14.)*glint-vec3(1.5,5.,1.1));
    }
    glass+=vec3(5.,6.,5.)*plL(q,2239.,56.,73.,12.);
    glass+=vec3(11.,8.,6.)*plG(q.y-69.+.7*(q.x-2188.),2.2)*plL(q,2200.,68.,26.,19.);
    c=mix(c,glass,plH(-d.x,1.21));
    if(disc<75.)c=plDisc(q,c);
  }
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
  c+=vec3(-5.2,0.,1.7)*plH(q.y-216.,1.4);
  c-=vec3(1.,3.,3.)*plL(q,880.,148.,185.,31.);
  c-=vec3(1.,1.,5.)*plL(q,1756.,144.,227.,40.);
  c+=vec3(3.,4.,4.)*plL(q,913.,45.,133.,14.);
  c-=vec3(4.,3.,3.)*plL(q,2127.,174.,92.,33.);
  return clamp(c/255.,0.,1.);
}
