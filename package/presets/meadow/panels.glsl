vec3 plateRim(vec2 p,vec3 c,vec3 a,vec2 n,float d,float e,float bend,int kind){
 if(kind==0){
   a=shine(a,.35*glow(p,vec2(1085.,103.),vec2(6.,3.)));
   a=shine(a,.31*glow(p,vec2(418.,98.),vec2(15.,2.)));
 }
 if(kind==1) {
   a=shine(a,.184*band(d,.25,.64)*gauss(p.x-422.,85.));
   a=shine(a,.24*band(e,-.11,.64)*gauss(p.x-1064.,61.));
 }
 if(kind==2) {
   a=mix(a,c,.18*band(d,-4.,2.2)*ramp(0.,1.,n.x));
   a=shine(a,.48*glow(p,vec2(1123.,110.),vec2(15.,4.5)));
   a=shine(a,.29*glow(p,vec2(1456.,821.),vec2(8.5,7.)));
   a=shine(a,.19*glow(p,vec2(1457.,786.),vec2(5.,35.)));
   a=shine(a,.48*band(d,-2.,.54)*bend*gauss(p.y-821.,18.));
   a=shine(a,.18*band(d,-3.2,.68)*bend);
   a=shine(a,.26*band(e,-.42,.5)*gauss(p.x-1124.,19.));
   a=shine(a,.51*glow(p,vec2(1447.,107.),vec2(5.,2.6)));
 }
 if(kind==3) {
   a=mix(a,c,.36*bend*gauss(d+2.,1.13));
   a=shine(a,.24*band(d,-.08,.45)*bend);
   a=ink(a,.13*band(d,-2.48,.55)*bend);
   a=shine(a,.49*band(e,-.47,.56)*glow(p,vec2(1450.,970.),vec2(6.,3.)));
   a=shine(a,.43*glow(p,vec2(1451.,851.),vec2(3.,1.)));
   a=shine(a,.42*glow(p,vec2(1450.,973.),vec2(4.,2.)));
 }
 return a;
}
vec3 plateLight(vec2 p,vec3 a,float e,int kind){
 if(kind==1){
   a=shine(a,.44*glow(p,vec2(1083.,275.),vec2(11.,5.)));
   a=shine(a,.17*glow(p,vec2(401.,298.),vec2(5.,13.)));
#ifndef LIVE
   vec3 grass=scene(p)-soft(p);
   float fleck=vapor(p);
   a+=ramp(806.,969.,p.y)*(.038*grass+.004*fleck);
   if(p.y>798.)a=feedMeadow(p,a);
   else a=feedSky(p,a);
   a+=vec3(.011,.005,.003)*fleck*(glow(p,vec2(986.,596.),vec2(125.,105.))+.67*glow(p,vec2(500.,511.),vec2(152.,211.)));
#endif
 }
 if(kind==2){
#ifndef LIVE
   a=wingSky(p,a);
#endif
   a=shine(a,.68*glow(p,vec2(1461.,621.),vec2(3.7,2.2)));
   a=shine(a,.44*glow(p,vec2(1448.,108.),vec2(9.,3.2)));
   a=shine(a,.25*band(e,-1.,1.14)*glow(p,vec2(1121.,117.),vec2(19.,20.)));
   a=shine(a,.32*glow(p,vec2(1458.,116.),vec2(2.65,6.9)));
#ifndef LIVE
   a+=vec3(.012,.007,.006)*vapor(p)*glow(p,vec2(1348.,497.),vec2(205.,170.));
#endif
 }
 if(kind==3){
#ifndef LIVE
    a=wingMeadow(p,a);
#endif
    a=shine(a,.19*glow(p,vec2(1128.,852.),vec2(41.,13.)));
    a=shine(a,.08*glow(p,vec2(1119.,965.),vec2(32.,20.)));
    a=shine(a,.42*glow(p,vec2(1451.,852.),vec2(3.,1.28)));
    a=shine(a,.41*glow(p,vec2(1122.,970.),vec2(3.2,1.66)));
 }
 return a;
}
vec3 plate(vec2 p,vec3 c,vec4 b,vec4 ib,int kind){
 vec4 radii=kind==0?vec4(22.69,22.09,19.78,19.96):kind==1?vec4(19.79,19.85,24.65,24.54):kind==2?vec4(22.1,22.12,22.24,21.74):vec4(21.83,19.38,20.86,19.35);
 vec4 insetRadii=kind==0?vec4(18.69,18.7,16.36,16.87):kind==1?vec4(19.81,17.55,20.91,20.14):kind==2?vec4(18.2,17.7,18.56,17.87):vec4(16.9,15.64,16.6,16.61);
 float r=roundCorner(p,b,radii),ir=roundCorner(p,ib,insetRadii);
 float d=rr(p,b,r);
 if(d>20.)return c;
 vec2 n=normalAt(p,b,r);
 float bend=abs(n.x*n.y)*2.;

 if(d>7.)return c;
 float e=rr(p,ib,ir);
#ifndef LIVE
 vec3 t=soft(p+n*band(d,-3.,3.)*1.4);
 if(kind==1||kind==2||kind==3)t=mix(t,scene(p),.83*ramp(729.,857.,p.y));
 vec3 a=kind==0?composerLight(p,t):kind==1?feedLight(p,t):kind==2?sideLight(p,t):lowerLight(p,t);
#else
 vec3 a=livePanel(p,n,d,kind);
#endif
 #ifdef FLAT
 return a;
 #endif
#ifdef LIVE
 if(d < -45.)return a;
#endif
#ifndef LIVE
 if(kind<3 && d < -6.){
  int light=kind==0?T_FrostLight:kind==1?T_FrostLight2:T_FrostLight3;
  a+=lights(vec3(0.),p,light)*ramp(-6.,-18.,d)/255.;
 }
#endif
 a=bevel(3+kind,c,a,n,d,e,p);
#ifndef LIVE
 float low=ramp(760.,1000.,p.y);
#else
 float low=0.;
#endif
 a=shine(a,(.16*band(d,-1.,1.1)+.27*band(e,-.59,.73)+.16*band(d,-3.3,.65))*bend);
 a=ink(a,.045*band(d,.98,.57)*(1.-low*.5));
 a=plateRim(p,c,a,n,d,e,bend,kind);
 a=plateLight(p,a,e,kind);
 return mix(c,a,ramp(3.64,.4,d));
}
vec3 panels(vec2 p){
#ifdef LIVE
 vec3 c=scene(p);
#else
 vec3 c=ridgeMist(p,scene(p+skyDrift(p)));
#endif
 if(p.x<375.)return c;
 int stop=last(T_Panels);
 int kind=0;
 for(int i=T_Panels+1;i<stop;i+=2,++kind){
   vec4 b=param(i);
   if(any(lessThan(p,b.xy-7.))||any(greaterThan(p,b.zw+7.)))continue;
   c=plate(p,c,b,param(i+1),kind);
 }
 return c;
}
