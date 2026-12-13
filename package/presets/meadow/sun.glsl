// Original meadow only. The clearer parts of the glass transmit a view
// of upward-facing blade surfaces, shaded backs and the sky reflected
// along their bent edges. Coordinates are relative to each leaf axis.
vec3 leafSun(vec2 p,int row,float coverage){
 if(coverage<=0.)return vec3(0.);
 vec3 light=vec3(0.);
 int end=last(row);
 for(int i=row+1;i<end;i+=3){
    vec4 axis=param(i),profile=param(i+1);
    vec2 d=p-axis.xy;
    float along=dot(d,axis.zw);
    if(abs(along)>profile.w)continue;
    float u=along/profile.x;
    float v=(dot(d,vec2(-axis.w,axis.z))-profile.z*u*u)/profile.y;
    float d2=u*u+v*v;
    if(d2<16.81)light+=param(i+2).xyz*exp(-.5*d2);
 }
 return light*coverage;
}
vec3 westernSun(vec2 p){
 float x=p.x,y=p.y;
 vec3 sun=leafSun(p,T_SunShore,ramp(640.,666.,y)*ramp(992.,987.,y)*ramp(33.,24.,x));
 float wet=ramp(14.,16.,length(p-vec2(142.,849.)))*ramp(13.,15.,length(p-vec2(236.,863.)));
 float gap=ramp(832.,835.,y)*ramp(887.,883.,y)*ramp(22.,36.,x)*ramp(370.,353.,x);
 sun+=leafSun(p,T_SunGap,wet*gap);
 float narrow=ramp(361.,365.,x)*ramp(385.,380.,x)*ramp(717.,772.,y)*ramp(991.,983.,y);
 sun+=leafSun(p,T_SunStrait,narrow);
 float face=ramp(893.,903.,y)*ramp(982.,975.,y)*ramp(37.,51.,x)*ramp(355.,342.,x);
 sun+=leafSun(p,T_SunAccount,face*ramp(30.,36.,length(p-vec2(87.,937.))));
 return sun+leafSun(p,T_SunFoot,ramp(988.,992.,y)*ramp(405.,385.,x));
}
vec3 easternSun(vec2 p){
 float x=p.x,y=p.y;
 float wet=ramp(16.,18.,length(p-vec2(1514.,865.)));
 vec3 sun=leafSun(p,T_SunEast,wet*ramp(685.,715.,y)*ramp(1483.,1490.,x));
 float gap=ramp(833.,835.,y)*ramp(848.,845.,y)*ramp(1103.,1119.,x)*ramp(1467.,1451.,x);
 sun+=leafSun(p,T_SunShelf,gap);
 float face=ramp(854.,863.,y)*ramp(974.,966.,y)*ramp(1115.,1127.,x)*ramp(1461.,1449.,x);
 sun+=leafSun(p,T_SunSide,face);
 float bank=ramp(978.,981.,y)*ramp(1081.,1102.,x)*ramp(1459.,1449.,x);
 return sun+leafSun(p,T_SunBank,bank*(1.-ramp(993.,996.,y)*ramp(1004.,1001.,y)));
}
vec3 lowSun(vec2 p,vec3 c){
 vec3 light=vec3(0.);
 if(p.x<405.)light=westernSun(p);
 if(p.x>1081.)light=easternSun(p);
 if(p.y>1001.){
    float f=ramp(1001.,1004.,p.y);
    light+=leafSun(p,T_SunCentral,f*ramp(390.,404.,p.x)*ramp(754.,735.,p.x));
    light+=leafSun(p,T_SunMiddle,f*ramp(735.,754.,p.x)*ramp(1103.,1080.,p.x));
 }
 return c+(light.x*vec3(.85,.79,.085)-light.y*c+light.z*(1.-c))/255.;
}

// Sunlit distant stems visible through the lower navigation glass.
// The selected navigation lens may move down in front of this view.
uniform float uSelectedY;
vec3 hillSun(vec2 p){
 float x=p.x,y=p.y;
 float face=ramp(34.,45.,x)*ramp(355.,348.,x)*ramp(620.,645.,y)*ramp(826.,822.,y);
 if(face<=0.)return vec3(0.);
 float edge=length(vec2(max(abs(x-192.)-106.,0.),y-770.35))-30.7;
 face*=ramp(2.,5.,edge);
 face*=ramp(15.,19.,length(p-vec2(87.7,702.3)))*ramp(14.,20.,length(p-vec2(88.,648.)));
 face*=ramp(15.,21.,length(p-vec2(279.,640.)));
 float lens=length(vec2(max(abs(x-196.)-118.,0.),y-uSelectedY));
 face*=ramp(24.,31.,lens);
 return leafSun(p,T_SunHorizon,face*ramp(760.,730.,y))+leafSun(p,T_SunHill,face*ramp(730.,760.,y));
}
vec3 clearDew(vec2 p){
 float x=p.x,y=p.y;
 float w=ramp(18.,39.,x)*ramp(357.,345.,x)*ramp(833.,837.,y)*ramp(886.,884.,y);
 w*=ramp(14.,18.,length(p-vec2(142.,849.)))*ramp(14.,18.,length(p-vec2(236.,863.)));
 float e=ramp(1485.,1492.,x)*ramp(724.,742.,y)*ramp(16.,19.,length(p-vec2(1514.,865.)));
 return leafSun(p,T_SunWater,w)+leafSun(p,T_SunCreek,e)+leafSun(p,T_SunDrops,ramp(1001.,1004.,y));
}
vec3 sunReturns(vec2 p,vec3 c){
 float x=p.x,y=p.y;
 vec3 light=vec3(0.);
 if(x<384.){
   light=hillSun(p);
   light+=leafSun(p,T_SunTrace,ramp(25.,19.,x)*ramp(532.,568.,y)*ramp(917.,882.,y));
   light+=leafSun(p,T_SunPass,ramp(362.,366.,x)*ramp(382.,377.,x)*ramp(511.,564.,y)*ramp(816.,792.,y));
 }
 if(y>724.)light+=clearDew(p);
 return c+(light.x*vec3(.85,.79,.085)-light.y*c+light.z*(1.-c))/255.;
}
