const vec4 outerBounds=vec4(383.02,24.94,1485.21,1001.62);
const vec4 navBounds=vec4(27.89,27.13,361.76,832.36);
const vec4 accountBounds=vec4(31.29,886.43,361.66,988.54);
vec3 navWall(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
      a=mix(a,c,sideWall*(.26*bend+.19*top*ramp(262.,351.,x)));
      a=mix(a,c,.39*gauss(d+.28,2.)*glow(p,vec2(36.,62.),vec2(9.,36.)));
      a=ink(a,band(d,1.46,.58)*(.18*right+.14*l+.059*bot));
      a=ink(a,band(e,.92,.55)*.114*right);
      a=shine(a,(.51*band(e,.27,.53)+.092*band(e,.8,.95))*l*gauss(y-450.,189.));
      a=shine(a,.147*right*band(e,-.22,.59)*gauss(y-657.,158.));
      a=ink(a,.17*bot*gauss(x-207.,68.)*band(d,-3.65,2.36));
      a=shine(a,.12*bot*band(e,-.14,.6)*gauss(x-78.,41.));
      a=shine(a,.38*top*band(d,-.4,.55)*gauss(x-113.,39.));
      a=mix(a,core,.25*sideWall*top*gauss(x-290.,48.));
 return a;
}
vec3 navCorners(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
      float lens=glow(p,vec2(44.,43.),vec2(24.,14.));
      a=shine(a,.89*band(d,-1.72,.49)*lens);
      a=ink(a,.17*band(d,-4.68,.78)*lens);
      a=shine(a,.48*band(e,.07,.64)*lens);
      a=shine(a,.37*band(d,-1.7,.5)*glow(p,vec2(332.,31.),vec2(22.,6.)));
      a=ink(a,.26*band(d,-3.22,.72)*glow(p,vec2(347.,41.),vec2(12.,14.)));
      a=shine(a,.91*glow(p,vec2(353.5,44.),vec2(1.62,2.53)));
      a=shine(a,.33*glow(p,vec2(357.,45.),vec2(6.,7.)));
#ifndef LIVE
      a=lights(a,p,T_aLight2);
#endif
      a=ink(a,.16*band(e,.62,.71)*glow(p,vec2(348.,48.),vec2(10.,10.)));
      a=shine(a,.51*glow(p,vec2(358.,76.),vec2(1.4,26.)));
      a=shine(a,.092*glow(p,vec2(344.,812.),vec2(9.,6.)));
      a=ink(a,.103*band(d,-1.14,.61)*bot);
      a=ink(a,.139*band(d,-3.9,.57)*bot*gauss(x-328.,35.));
      a=shine(a,.15*band(d,-1.83,.45)*bot*gauss(x-325.,31.));
      a=shine(a,.153*band(e,0.,.73)*gauss(x-229.,65.)*top);
 return a;
}
vec3 navRim(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
   a=shine(a,bend*(.08*band(d,-1.5,.54)+.11*band(d,-3.4,.53)+.23*band(e,.0,.65)));
    a=shine(a,.28*glow(p,vec2(353.,66.),vec2(4.3,15.)));
    a=shine(a,.27*glow(p,vec2(98.,27.),vec2(58.,1.29)));
    a=shine(a,.29*glow(p,vec2(320.,27.),vec2(28.,1.04)));
    a=shine(a,.29*glow(p,vec2(109.,829.),vec2(39.,1.87)));
    a=shine(a,.28*gauss(y-437.,117.)*band(e,-.1,.74));
    a=shine(a,.23*band(d,.0,.67)*right*gauss(y-381.,283.));
    a=shine(a,.30*glow(p,vec2(352.,43.),vec2(4.6,5.6)));
    float hot=glow(p,vec2(350.,45.),vec2(13.,11.));
    a=ink(a,.53*hot*band(d,-2.24,.6));
    a=shine(a,.61*hot*band(d,-4.14,.66));
    a=ink(a,.37*hot*band(e,-1.,.59));
    a=shine(a,.53*band(e,-.43,.57)*glow(p,vec2(53.,39.),vec2(12.,9.)));
    a=ink(a,.32*band(d,-.85,.45)*glow(p,vec2(41.,39.),vec2(12.,12.)));
    a=shine(a,.63*band(d,-2.35,.39)*glow(p,vec2(42.,39.),vec2(14.,12.)));
    a=shine(a,.21*reflection(p,vec2(348.,43.),vec2(8.,1.06),.89));
    a=shine(a,.26*band(d,-3.04,.5)*bot*gauss(x-309.,53.));
    a=ink(a,.12*band(e,.1,.75)*l*gauss(y-742.,95.));
#ifndef LIVE
    a=lights(a,p,T_aLight3);
#endif
 return a;
}
vec3 navLip(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
#ifndef LIVE
    // The curved narrow polished face at the top of the navigation pane.
    // The specular line climbs a fraction of a pixel toward the right.
    if (y<35.5 && x>50. && x<342.) {
      float slope=ramp(100.,320.,x);
      float sparkle=gauss(x-175.,11.);
      float lip=27.537-.693*slope+.452*gauss(x-66.,23.)+.029*gauss(x-232.,24.);
      float gloss=1.052-.387*slope-.16*gauss(x-205.,10.)+.10*sparkle
                 -.189*gauss(x-142.,21.)+.033*gauss(x-274.,17.)-.088*gauss(x-229.,14.);
      float spread=.590-.122*slope-.114*gauss(x-109.,20.);
      float tint=20.08-15.77*slope;
      vec3 faceColor=vec3(76.,170.,221.)+tint*vec3(1.,.37,.11);
      faceColor+=vec3(1.,.32,.08)*(21.2*gauss(x-187.,43.)-82.5*gauss(x-104.,45.));
      faceColor+=vec3(1.,.4,.12)*10.3*gauss(x-216.,25.);
      faceColor+=vec3(28.64,11.3,6.2)*gauss(y-28.15,.67);
      faceColor+=vec3(1.,.53,.29)*(28.5*gauss(x-93.,25.)+80.4*sparkle)*gauss(y-28.24,.65);
      faceColor+=vec3(40.74,18.92,17.82)*glow(p,vec2(314.28,31.237),vec2(17.,.72));
      faceColor-=vec3(1.,.68,.43)*(45.2+29.92*gauss(x-276.,24.))*gauss(y-32.6,.45);
      faceColor=lights(faceColor,p,T_faceColorLight);
      vec3 skyEdge=vec3(30.3,113.26,181.3)+(x-177.)*vec3(.006,-.047,.034);
      vec3 strip=mix(skyEdge,faceColor,ramp(26.,28.8,y));
      strip=mix(strip,vec3(249.,253.,255.),gauss(y-lip,spread)*gloss);
      strip=mix(strip,vec3(161.,207.,241.)+(x-206.)*vec3(.18,.066,.039),ramp(33.,35.,y));
      float innerGloss=.788+.164*gauss(x-218.,39.)-.142*gauss(x-144.,19.);
      strip=mix(strip,vec3(247.,260.,257.),gauss(y-33.24-.102*slope,.527)*innerGloss);
      strip=mix(strip,vec3(248.,255.,255.),.91*gauss(x-65.,2.82)*gauss(y-28.8+.115*(x-64.),.65));
      strip=mix(strip,vec3(248.,255.,255.),.16*glow(p,vec2(170.,26.8),vec2(5.,1.3)));
      a=mix(a,strip/255.,ramp(53.,65.,x)*ramp(341.,330.,x)*ramp(25.5,26.5,y)*ramp(35.5,34.5,y));
    }

#else
    a=shine(a,.43*glow(p,vec2(166.,27.6),vec2(110.,.65)));
    a=shine(a,.41*glow(p,vec2(183.,33.4),vec2(99.,.59)));
#endif
 return a;
}
vec3 accountCorners(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
      a=mix(a,c,sideWall*(.49*bend+.22*top+.14*bot));
      a=ink(a,band(e,.98,.52)*(.16*right+.14*l+.081*bot));
      a=mix(a,c,.46*glow(p,vec2(34.,893.),vec2(12.,19.)));
      a=shine(a,.31*band(d,-1.9,.91)*glow(p,vec2(40.,901.),vec2(18.,18.)));
      a=shine(a,.39*glow(p,vec2(354.,899.),vec2(6.5,6.1)));
      a=shine(a,.32*glow(p,vec2(302.,981.),vec2(6.,5.5)));
      a=ink(a,.11*band(d,-3.,.69)*gauss(y-982.,14.));
      a=ink(a,.19*gauss(d+2.25,1.26)*top*gauss(x-255.,88.));
      a=shine(a,.15*bot*band(d,-.1,.53)*gauss(x-196.,42.));
      a=shine(a,.73*glow(p,vec2(344.,983.),vec2(4.,2.)));
      a=shine(a,.41*glow(p,vec2(44.,981.),vec2(3.2,2.8)));
      a=shine(a,.42*glow(p,vec2(353.,898.),vec2(4.8,3.9)));
 return a;
}
vec3 accountLip(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
   a=shine(a,bend*(.08*band(d,-1.5,.54)+.11*band(d,-3.4,.53)+.23*band(e,.0,.65)));
    a=shine(a,.30*glow(p,vec2(349.,897.),vec2(10.,9.)));
    a=ink(a,.21*glow(p,vec2(344.,901.),vec2(9.,8.)));
    a=shine(a,.44*glow(p,vec2(354.,899.),vec2(2.4,3.5)));
    a=shine(a,.28*glow(p,vec2(116.,887.),vec2(72.,1.68)));
    // Two fine glancing rays separated by the dark face of the bevel.
    a=shine(a,.25*bot*band(e,.03,.41)*gauss(x-261.,68.));
    a=shine(a,.20*bot*band(d,-3.40,1.18)*gauss(x-195.,56.));
    a=shine(a,.38*bot*band(d,-3.19,.57)*gauss(x-74.,22.));
    a=shine(a,.28*bot*band(d,-3.03,.76)*gauss(x-336.,14.));
    a=ink(a,.14*bot*band(d,-.11,.6)*gauss(x-83.,35.));
    a=ink(a,.16*bot*band(d,-.15,.57)*gauss(x-321.,33.));
    a=shine(a,.21*bot*band(d,-.01,.48)*gauss(x-151.,57.));
    a=ink(a,.28*bot*band(d,-1.16,.47)*gauss(x-52.,32.));
    a=shine(a,.45*band(d,-.24,.52)*glow(p,vec2(349.,979.),vec2(9.,6.)));
    a=shine(a,.25*band(d,-2.83,.5)*glow(p,vec2(351.,977.),vec2(7.,6.)));
    a=shine(a,.34*band(d,-.15,.51)*glow(p,vec2(48.,984.),vec2(9.,4.)));
    a=ink(a,.25*band(d,-1.44,.53)*glow(p,vec2(337.,986.),vec2(13.,4.)));
 return a;
}
vec3 frameRim(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
#ifndef LIVE
   // The lower left frame recedes into the green behind the feed.
   float fade=ramp(630.,921.,y)*ramp(431.,391.,x);
   a=mix(a,mix(c,core,.64*ramp(4.,-5.,d)),.986*fade);
#else
   float fade=0.;
#endif
   a=mix(a,c,gauss(d+2.7,2.)*bend*(.56-.45*top*right));
   a=shine(a,.51*band(d,-.09,.54)*bend*(1.-fade));
   a=ink(a,.14*band(d,1.68,.63)*right);
   a=shine(a,.20*band(d,.12,.61)*right*gauss(y-743.,123.));
   a=shine(a,.17*glow(p,vec2(1475.,717.),vec2(7.,9.)));
   a=shine(a,.12*glow(p,vec2(1479.,842.),vec2(5.,13.)));
   a=shine(a,.78*gauss(d+1.98,.63)*glow(p,vec2(1478.,986.),vec2(8.6,8.4)));
   a=shine(a,.26*glow(p,vec2(1479.,984.),vec2(3.73,6.1)));
   a=shine(a,.16*glow(p,vec2(1098.,650.),vec2(9.,14.)));
   a=shine(a,.26*glow(p,vec2(865.,268.),vec2(16.,8.)));
   a=shine(a,.32*glow(p,vec2(1085.,268.),vec2(10.,8.)));
   a=shine(a,.13*band(e,.33,.58)*right*gauss(y-142.,67.));
   a=ink(a,.096*top*band(d,-4.48,.48));
   a=shine(a,.41*band(e,.1,.59)*glow(p,vec2(440.,30.),vec2(58.,55.)));
   a=shine(a,(.36*band(d,.0,.64)+.24*band(e,-.05,.54)+.07*band(d,-2.,.7))*bend*(1.-fade));
   a=shine(a,.15*glow(p,vec2(426.,30.),vec2(24.,2.8)));
 return a;
}
vec3 frameCrown(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
   if(y<98.){
     a=ink(a,.23*band(d,-4.39,.51)*ramp(1237.,1122.,x)*ramp(412.,495.,x));
     a=mix(a,c,.41*gauss(x-413.,23.)*gauss(d+2.5,1.6));
     a=shine(a,.62*band(d,.0,.58)*gauss(x-417.,23.));
     a=ink(a,.115*band(d,-2.57,.76)*gauss(x-515.,28.));
     a=shine(a,.24*glow(p,vec2(1373.,28.),vec2(13.,1.18)));
     a=shine(a,.21*gauss(x-810.,146.)*band(d,-.1,.57));
     a=ink(a,.09*band(d,-2.88,.67)*gauss(x-585.,88.));
     a=shine(a,.39*glow(p,vec2(670.,25.),vec2(32.,.89)));
     a=shine(a,.22*glow(p,vec2(1005.,25.4),vec2(33.,.9)));
     a=ink(a,.19*glow(p,vec2(1289.,30.7),vec2(86.,.65)));
     a+=vec3(-.105,-.034,.002)*glow(p,vec2(1461.,61.),vec2(8.,18.));
     a=shine(a,.18*glow(p,vec2(1475.,58.),vec2(7.,21.)));
     a+=vec3(.018,-.013,-.02)*glow(p,vec2(1007.,41.),vec2(76.,14.));
   }
 return a;
}
vec3 frameFacet(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
#ifndef LIVE
   if(p.x>1068. && p.y>733.){
      a+=vec3(.012,.008,.017)*vapor(p*1.51)*gauss(y-843.,22.);
      a=lights(a,p,T_aLight4);
      a=shine(a,.22*band(d,0.,.54)*gauss(x-1170.,51.));
   }
   a-=vec3(.053,.024,.034)*glow(p,vec2(1308.,837.),vec2(105.,27.));
#endif
   if(y>28. && y<43.){
     // Small triangular reflection off the far face of the bevel.
     float cut=1387.28-.72*(y-31.);
     float wedge=ramp(28.,31.,y)*ramp(43.,36.,y);
     a+=wedge*glow(p,vec2(1381.,30.3),vec2(9.8,5.2))*
       mix(vec3(-.076,-.055,-.026),vec3(.079,.04,.02),ramp(cut+1.5,cut-1.,x));
   }
 return a;
}
vec3 frameLip(vec2 p,vec3 a,vec3 c,vec3 core,vec2 n,float d,float e,float bend,float sideWall){
 float x=p.x,y=p.y;
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);
#ifndef LIVE
   // Polished upper edge. Three different facets carry the sky, the
   // broken blue streak and the narrow caustic just above the inner face.
   if(y<43. && x>399. && x<1472.) {
      float along=ramp(407.,419.,x)*ramp(1457.,1408.,x);
      vec3 extinction=along*gauss(y-24.37,.55)*vec3(14.,9.,4.);
      extinction+=along*gauss(y-23.72,.5)*vec3(0.,8.,12.);
      extinction+=vec3(41.,24.,14.)*(
         1.14*glow(p,vec2(429.,24.26),vec2(23.,.53))+
         .61*glow(p,vec2(507.,24.48),vec2(39.,.52))+
         glow(p,vec2(676.,24.1),vec2(29.,.68))+
         glow(p,vec2(945.,24.41),vec2(34.,.47)));
      extinction=lights(extinction,p,T_extinctionLight);
      extinction+=vec3(98.,35.,6.)*(glow(p,vec2(1232.,25.),vec2(53.,.57))+
                              .70*glow(p,vec2(1383.,25.),vec2(32.,.57)));
      extinction=lights(extinction,p,T_extinctionLight2);

      // Blue channel stays bright within the concave shadow.
      extinction=lights(extinction,p,T_extinctionLight3);
      extinction+=vec3(38.,4.,0.)*(glow(p,vec2(1226.,30.46),vec2(58.,.54))+
                          glow(p,vec2(1384.,30.6),vec2(39.,.59)));
      extinction=lights(extinction,p,T_extinctionLight4);
      extinction+=vec3(0.,12.,18.)*(glow(p,vec2(1080.,31.5),vec2(18.,3.27))+
          .50*glow(p,vec2(1006.,31.),vec2(18.,2.6))+.5*glow(p,vec2(673.,31.6),vec2(18.,2.7))+
          .4*glow(p,vec2(443.,31.7),vec2(15.,1.9)));

      vec3 caustic=vec3(128.,39.,4.)*glow(p,vec2(447.,26.08),vec2(26.,.54));
      caustic=lights(caustic,p,T_causticLight);
      caustic+=vec3(10.,74.,34.)*(glow(p,vec2(1225.,27.39),vec2(20.,.74))+
                    .62*glow(p,vec2(1262.,27.43),vec2(13.,.95)));
      caustic=lights(caustic,p,T_causticLight2);

      vec3 bounce=vec3(0.,17.,23.)*along*gauss(y-29.32,.64)*ramp(480.,690.,x)*ramp(1295.,1063.,x);
      bounce=lights(bounce,p,T_bounceLight);
      a+=(caustic+bounce-extinction)*(ramp(401.,418.,x)*ramp(1471.,1458.,x)/255.);
   }
#else
    a=shine(a,.19*band(e,.01,.55)*gauss(x-842.,384.));
    a=shine(a,.34*glow(p,vec2(937.,25.2),vec2(183.,.67)));
#endif
 return a;
}
vec3 leftFrame(vec2 p,vec4 b,vec3 c,vec2 n,float d,vec3 t,float bend,bool nav,bool account){
   float y=p.y;
   vec3 a;
#ifndef LIVE
   if(nav){
     float edge=glow(p,vec2(246.,505.),vec2(84.,46.));
     vec3 detail=scene(p);
     t+=.73*edge*(detail-t);
     t+=(t-vec3(.314,.739,.98))*.51*edge;
     a=skyInNav(p,navLight(p,t));
     a+=lights(vec3(0.),p,T_GlazeLight)*ramp(-3.,-14.,d)/255.;
     a=highMist(p,a);
     a+=vec3(.022,.014,.009)*ramp(624.,748.,y)*vapor(p*1.12);
     // The low angle sunlight is refracted onto the flash at the foot.
     a=shine(a,.16*glow(p,vec2(338.,806.),vec2(5.9,5.2)));
     a=shine(a,.39*glow(p,vec2(341.,804.),vec2(2.6,2.6)));
     a=shine(a,.081*reflection(p,vec2(93.,815.),vec2(9.4,3.1),1.07));
   }else{
     a=accountLight(p,t);
     a=lights(a,p,T_aLight);
     a+=reedBank(p,T_Reeds5)*ramp(-4.,-14.,d);
     a+=.012*vapor(p*1.21)+.043*(scene(p)-t);
   }
#else
   a=liveFrame(p,n,d,nav,account);
#endif
   #ifdef FLAT
   return a;
   #endif
   vec4 inner=nav?vec4(33.94,33.48,356.12,826.43):vec4(37.44,891.34,355.49,982.66);
   float e=rr(p,inner,roundCorner(p,inner,nav?vec4(31.36,26.46,25.12,24.8):vec4(23.4,21.08,23.7,23.44)));

#ifdef LIVE
   if(d < -54.)return a;
#endif
   vec3 core=a;
   a=bevel(nav?1:2,c,a,n,d,e,p);
   float sideWall=cover(d+.79)*cover(.8-e);

   for(int layer=0;layer<uLayers;++layer){
    if(nav){
     if(layer==0) a=navWall(p,a,c,core,n,d,e,bend,sideWall);
     if(layer==1) a=navCorners(p,a,c,core,n,d,e,bend,sideWall);
     if(layer==2) a=navRim(p,a,c,core,n,d,e,bend,sideWall);
     if(layer==3) a=navLip(p,a,c,core,n,d,e,bend,sideWall);
    }else{
     if(layer==0) a=accountCorners(p,a,c,core,n,d,e,bend,sideWall);
     if(layer==1) a=accountLip(p,a,c,core,n,d,e,bend,sideWall);
    }
   }
   return mix(c,a,ramp(2.34,.5,d));
}
vec3 mainFrame(vec2 p,vec4 b,vec3 c,vec2 n,float d,vec3 t,float bend){
   float y=p.y;
   vec3 a;
#ifndef LIVE
   // Grass texture resolves through the clear bottom of the frame.
   t=mix(t,scene(p),.89*ramp(741.,867.,p.y));
   a=prism(p,t);
   if(p.y<140.)a+=lights(vec3(0.),p,T_HeaderLight)*ramp(143.,114.,p.y)/255.;
   float face=ramp(393.,447.,p.x)*ramp(1096.,1056.,p.x)*ramp(282.,336.,p.y)*ramp(991.,931.,p.y);
   float wing=ramp(1111.,1146.,p.x)*ramp(1465.,1427.,p.x)*ramp(106.,139.,p.y)*ramp(830.,788.,p.y);
   a=mix(a,t,max(face,wing)*.82);
   a=shine(a,.16*glow(p,vec2(390.,651.),vec2(31.,16.)));
#else
   a=liveFrame(p,n,d,false,false);
#endif
   #ifdef FLAT
   return a;
   #endif
   float e=rr(p,vec4(388.2,30.42,1480.67,996.1),roundCorner(p,b,vec4(28.05,26.27,26.5,23.94)));
#ifdef LIVE
   if(d < -54.)return a;
#endif
   vec3 core=a;
   a=bevel(0,c,a,n,d,e,p);
   float sideWall=0.;
   for(int layer=0;layer<uLayers;++layer){
     if(layer==0) a=frameRim(p,a,c,core,n,d,e,bend,sideWall);
     if(layer==1) a=frameCrown(p,a,c,core,n,d,e,bend,sideWall);
     if(layer==2) a=frameFacet(p,a,c,core,n,d,e,bend,sideWall);
     if(layer==3) a=frameLip(p,a,c,core,n,d,e,bend,sideWall);
   }

#ifndef LIVE
   a=lights(a,p,T_aLight5);
   if(p.y>813.)a=mix(a,t,.09*ramp(829.,889.,y));
#endif
   return mix(c,a,ramp(2.34,.5,d));
}
vec3 frame(vec2 p){
 float x=p.x,y=p.y;
 vec3 c=scene(p);
 vec4 b=x>372.?outerBounds:(y<860.?navBounds:accountBounds);
 bool nav=x<=372.&&y<860.;
 bool account=x<=372.&&!nav;
 float rad=roundCorner(p,b,x>372.?vec4(32.53,30.88,32.,32.2):nav?vec4(37.35,29.29,28.9,28.36):vec4(26.94,25.6,27.78,28.19));
 float d=rr(p,b,rad);
 if(d>22.)return c;
 vec2 n=normalAt(p,b,rad);
 float top=max(0.,-n.y),bot=max(0.,n.y),right=max(0.,n.x),l=max(0.,-n.x);

 if(d>7.)return c;
 vec3 t=soft(p+n*(1.2*band(d,-4.,3.5)-2.*band(d,0.,1.45)));
 float bend=abs(n.x*n.y)*2.;
 if(nav||account)return leftFrame(p,b,c,n,d,t,bend,nav,account);
 return mainFrame(p,b,c,n,d,t,bend);
}
