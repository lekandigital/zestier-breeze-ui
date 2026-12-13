float vaporDensity(vec2 p,int row){
 float total=0.;
 int end=last(row);
 for(int i=row+1;i<end;i+=2){
   vec4 stroke=param(i),layer=param(i+1);
   total+=layer.y*reflection(p,stroke.xy,stroke.zw,layer.x);
 }
 return total;
}
vec3 litSpray(vec2 p,vec3 c){
 if(p.y<571.) return c;
 if(p.x<120.){
   // Cool air under the trailing plume. Two oblique rays reach the slope.
   c-=vec3(.133,.073,.032)*glow(p,vec2(63.,639.),vec2(14.,9.));
   c-=vec3(.09,.044,.013)*glow(p,vec2(43.,649.),vec2(18.,12.));
   c=shine(c,.46*reflection(p,vec2(51.,641.),vec2(14.,3.6),.46));
   c=shine(c,.51*reflection(p,vec2(42.,630.),vec2(10.,6.),.7));
   c=shine(c,.17*reflection(p,vec2(72.,652.),vec2(8.,4.),.79));
   c=shine(c,.27*glow(p,vec2(40.,669.),vec2(9.,5.)));
   c=shine(c,.24*reflection(p,vec2(67.,731.),vec2(2.8,2.6),.74));
   c=shine(c,.25*glow(p,vec2(86.7,723.4),vec2(3.5,3.4)));
   c=shine(c,.33*reflection(p,vec2(57.6,801.7),vec2(3.6,2.46),.80));
 }
 c-=vec3(.066,.019,.002)*glow(p,vec2(305.,701.),vec2(24.,13.));
 c=shine(c,.097*glow(p,vec2(279.9,694.),vec2(1.8,1.9)));
 return c;
}
// A bank spans two tones of illuminated vapour, with gaps revealing the
// blue sky behind it. Each lobe has its own orientation, spread and depth.
vec3 cloudBank(vec2 p,vec3 c,int row,float veil){
 if(veil<=0.)return c;
 vec4 sky=param(row+1);
 vec3 clear=sky.rgb+(p.y-sky.w)*param(row+2).rgb;
 vec3 sun=param(row+3).rgb,shade=param(row+4).rgb;
 vec2 q=(row==T_SunLoft||row==T_Ridge)?p:p+vec2(.47*fog(p/6.),.68*vapor(.97*p));
 vec3 bank=c;
 int end=last(row);
 for(int i=row+5;i<end;i+=2){
   vec4 lobe=param(i),tilt=param(i+1);
   vec2 d=q-lobe.xy;
   vec2 v=vec2(dot(d,tilt.yx),dot(d,vec2(-tilt.x,tilt.y)))/lobe.zw;
   vec3 vaporColor=tilt.z<0.?clear:mix(sun,shade,tilt.w);
   bank=mix(bank,vaporColor,abs(tilt.z)*exp(-.5*dot(v,v)));
 }
 return mix(c,bank,veil);
}
// A second cirrus band crosses the high sky behind the navigation pane.
vec3 ridgeMist(vec2 p,vec3 c){
 float w=ramp(133.,155.,p.x)*ramp(355.,348.,p.x)*
         ramp(229.,267.,p.y)*ramp(478.,447.,p.y);
 if(w<=0.)return c;
 vec3 sky=cloudBank(p,c,T_Ridge,1.)+lights(vec3(0.),p,T_RidgeLight)/255.;
 return mix(c,sky,w);
}
// The soft, distant part of the cloud, just behind the compass.
vec3 highMist(vec2 p,vec3 c){
 float w=ramp(36.,40.,p.x)*ramp(150.,128.,p.x)*
         ramp(257.,281.,p.y)*ramp(441.,419.,p.y);
 return cloudBank(p,c,T_SunLoft,w);
}
vec3 highClouds(vec2 p,vec3 c){
 float x=p.x,y=p.y;
 float flank=ramp(201.,170.,x)*ramp(355.,397.,y)*ramp(620.,606.,y);
 float veil=ramp(95.,126.,x)*ramp(365.,330.,x)*ramp(312.,343.,y)*ramp(462.,432.,y);
 float crest=ramp(139.,170.,x)*ramp(397.,454.,y)*ramp(605.,580.,y);
 c=cloudBank(p,c,T_CloudFlank,flank);
 c=cloudBank(p,c,T_CloudVeil,veil);
 return cloudBank(p,c,T_CloudCrest,crest);
}
// Reflected clouds in the clear and frosted glass. A soft, perturbed
// envelope splits the sunlight into banks of cirrus and smaller tufts.
vec3 smallClouds(vec2 p,vec2 q,vec3 c){
 // Separate the near puff from its soft rear layer. The lower
 // surface of the nearby cloud is in shade.
 c-=vec3(.082,.047,.019)*glow(q,vec2(187.,467.),vec2(23.,10.));
 c=shine(c,.48*glow(q,vec2(247.,471.),vec2(6.1,8.4)));
 c=shine(c,.23*reflection(q,vec2(225.,472.),vec2(8.3,4.8),-.4));
 c=shine(c,.148*reflection(q,vec2(194.,491.),vec2(19.,11.),.54));
 c=shine(c,.18*glow(q,vec2(266.,522.),vec2(6.,5.)));
 c-=vec3(.08,.035,.014)*reflection(q,vec2(289.,533.),vec2(7.,21.),1.1);
 c-=vec3(.088,.041,.011)*reflection(q,vec2(238.,505.),vec2(14.,4.9),.49);
 c-=vec3(.023,.014,.004)*reflection(p,vec2(257.,400.),vec2(33.,11.7),.5);
 c=shine(c,.142*reflection(q,vec2(197.,379.),vec2(16.,4.),.51));
 c=shine(c,.099*reflection(q,vec2(217.,393.),vec2(14.,3.),.51));
 c=lights(c,p,T_cLight);
 c=shine(c,.111*glow(q,vec2(314.,307.),vec2(7.,10.))+.043*reflection(q,vec2(324.,341.),vec2(19.,5.),-.71));
 return c;
}
vec3 skyInNav(vec2 p,vec3 c) {
 float mist=vapor(p*.88);
 vec2 q=p+vec2(4.*fog(p/13.5),2.6*mist);
 float plume=vaporDensity(q,T_HighVeil);
 float flock=vaporDensity(q,T_WestFlock);
 vec3 glowColor=vec3(.998,.966,.994);
 c=mix(c,glowColor,(plume+flock)*(.85+.46*mist));
 c-=vec3(.095,.031,.011)*glow(p,vec2(267.,522.),vec2(21.,10.));
 c+=vec3(.015,.009,.006)*mist*glow(p,vec2(197.,435.),vec2(148.,206.));
 c-=vec3(.026,.013,.004)*glow(p,vec2(83.,578.),vec2(45.,30.));
 c=smallClouds(p,q,c);
 return litSpray(p,highClouds(p,c));
}
vec3 feedSky(vec2 p,vec3 c) {
 float mist=vapor(p*.86);
 vec2 q=p+vec2(6.*fog(p/16.),4.7*mist);
 float w=reflection(q,vec2(981.,315.),vec2(22.,7.),-1.18)*.20
        +reflection(q,vec2(1005.,424.),vec2(22.,12.),-.39)*.51
        +reflection(q,vec2(1051.,486.),vec2(34.,13.),-.74)*.39
        +reflection(q,vec2(1074.,369.),vec2(19.,12.),-.91)*.31
        +reflection(q,vec2(881.,665.),vec2(40.,11.),-.26)*.29
        +reflection(q,vec2(931.,637.),vec2(28.,14.),.08)*.32
        +reflection(q,vec2(980.,608.),vec2(27.,13.),-.08)*.31
        +reflection(q,vec2(1054.,663.),vec2(36.,15.),-.45)*.37
        +reflection(q,vec2(1038.,739.),vec2(32.,13.),-.52)*.22
        +reflection(q,vec2(461.,750.),vec2(35.,13.),.54)*.38
        +reflection(q,vec2(504.,700.),vec2(31.,10.),.55)*.12;
 c=mix(c,vec3(.99,.982,.992),w*clamp(.69+.39*mist,.3,1.24));
 // Cloud bands seen through the frost soften differently on each side.
 float vaporLight=.34*reflection(q,vec2(982.,607.),vec2(24.,7.7),-.067)
                 +.31*reflection(q,vec2(933.,638.),vec2(26.,9.3),.28)
                 +.17*reflection(q,vec2(1052.,678.),vec2(31.,7.),-.37)
                 +.20*reflection(q,vec2(896.,669.),vec2(28.,7.),-.21)
                 +.21*reflection(q,vec2(1014.,504.),vec2(20.,8.),-.60)
                 +.13*reflection(q,vec2(1042.,418.),vec2(16.,8.7),-.22)
                 +.28*reflection(q,vec2(994.,430.),vec2(14.,5.),-.99);
 c=mix(c,vec3(.97,.975,.987),vaporLight*(.87+.2*mist));
 c-=vec3(.024,.012,.004)*reflection(q,vec2(967.,618.),vec2(18.,6.),.314);
 c-=vec3(.021,.012,.005)*reflection(q,vec2(977.,425.),vec2(12.,11.),-.4);
 c-=vec3(.018,.011,.006)*reflection(q,vec2(1011.,469.),vec2(27.,20.),-.36);
 c-=vec3(.017,.009,.004)*reflection(q,vec2(936.,556.),vec2(68.,31.),.16);
 c=shine(c,glow(p,vec2(1033.5,313.),vec2(3.1,2.8))*.60+glow(p,vec2(1020.,318.),vec2(1.25))*.46);
 return c;
}
vec3 wingSky(vec2 p,vec3 c){
 float mist=vapor(p*.89);
 vec2 q=p+vec2(7.*fog(p/14.),3.7*mist);
 float w=reflection(q,vec2(1358.,388.),vec2(26.,11.),-.73)*.16
        +reflection(q,vec2(1360.,460.),vec2(37.,21.),.46)*.09
        +reflection(q,vec2(1209.,526.),vec2(17.,21.),.12)*.08
        +reflection(q,vec2(1417.,532.),vec2(30.,15.),-.65)*.31
        +reflection(q,vec2(1438.,567.),vec2(30.,12.),-.78)*.22
        +reflection(q,vec2(1413.,626.),vec2(33.,14.),-.56)*.16
        +reflection(q,vec2(1321.,710.),vec2(28.,14.),-.61)*.17;
 c=shine(c,w*(.59+.34*mist));
 float slope=754.-(p.x-1351.)*.31-.00065*sq(p.x-1351.);
 c+=vec3(.024,.016,.014)*gauss(p.y-slope,3.8)*gauss(p.x-1342.,64.);
 c+=vec3(.012,.011,.012)*vapor(p)*glow(p,vec2(1382.,772.),vec2(48.,30.));
 c=shine(c,.30*reflection(q,vec2(1391.,512.),vec2(9.,10.),.54)+.18*reflection(q,vec2(1416.,549.),vec2(22.,6.3),-.48));
 c=lights(c,p,T_cLight2);
 return c;
}

// The two frosted panes see a different focal plane from the exposed field.
// Rows store root, tip, bow, width, gain and pigment in display RGB.
vec3 reedBank(vec2 p,int row) {
 vec3 layer=vec3(0.);
 int stop=last(row);
 for(int i=row+1;i<stop;i+=3) {
  vec4 ends=param(i),shape=param(i+1);
  float t=(p.y-ends.y)/(ends.w-ends.y);
  float u=clamp(t,0.,1.);
  float x=mix(ends.x,ends.z,u)+shape.x*u*(1.-u);
  float width=max(1.95,shape.y*(1.-.54*u));
  float body=gauss(p.x-x,width)*ramp(-.12,.11,t)*ramp(1.14,.82,t);
  layer+=body*shape.z*param(i+2).rgb;
 }
 return layer/255.;
}
vec3 stalkLayer(vec2 p,int group){
 return reedBank(p,group)+1.15*reedBank(p,group==T_Stalks0?T_Reeds0:group==T_Stalks1?T_Reeds1:group==T_Stalks2?T_Reeds2:T_Reeds3);
}
vec3 reeds(vec2 p) {
 if(p.x<572.)return stalkLayer(p,T_Stalks0);
 if(p.x<582.)return mix(stalkLayer(p,T_Stalks0),stalkLayer(p,T_Stalks1),ramp(572.,582.,p.x));
 if(p.x<742.)return stalkLayer(p,T_Stalks1);
 if(p.x<752.)return mix(stalkLayer(p,T_Stalks1),stalkLayer(p,T_Stalks2),ramp(742.,752.,p.x));
 if(p.x<912.)return stalkLayer(p,T_Stalks2);
 if(p.x<922.)return mix(stalkLayer(p,T_Stalks2),stalkLayer(p,T_Stalks3),ramp(912.,922.,p.x));
 return stalkLayer(p,T_Stalks3);
}
vec3 feedMeadow(vec2 p,vec3 c){
 float t=ramp(814.,985.,p.y);
 c-=t*vec3(.009,.005,.002);
 c-=vec3(.03,.021,.014)*glow(p,vec2(461.,983.),vec2(55.,39.));
 c=shine(c,.26*reflection(p,vec2(549.,980.),vec2(6.8,3.14),-.5)+.20*glow(p,vec2(578.,937.),vec2(2.8,4.7)));
 c=shine(c,.47*glow(p,vec2(568.,972.),vec2(2.8,2.3))+.24*glow(p,vec2(846.,949.),vec2(3.8,2.9)));
 float fade=ramp(835.,857.,p.y)*ramp(998.,991.,p.y);
 if(fade>0.)c+=reeds(p)*fade*(.34+.66*ramp(824.,980.,p.y));
 return c;
}
vec3 wingMeadow(vec2 p,vec3 c) {
 float fade=ramp(850.,861.,p.y)*ramp(976.,968.,p.y);
 float blade=p.y-950.8-.0086*sq(p.x-1449.);
 float leaf=gauss(blade,2.35+.042*max(0.,1445.-p.x))*ramp(1391.,1408.,p.x);
 vec3 warm=leaf*vec3(.038,.027,-.013);
 return lights(c,p,T_cLight3)+warm+fade*(reedBank(p,T_Stalks4)+1.16*reedBank(p,T_Reeds4));
}
