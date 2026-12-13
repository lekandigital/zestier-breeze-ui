float vaporDensity(vec2 p,int row){
 float total=0.;
 int end=last(row);
 for(int i=row+1;i<end;i+=2){
   vec4 stroke=param(i),layer=param(i+1);
   total+=layer.y*reflection(p,stroke.xy,stroke.zw,layer.x);
 }
 return total;
}
// The edge of the far hill is visible in the gaps between the panes.
// Move the registered wallpaper sampling point, leaving the glass still.
float hillLine(vec2 p){
 if(p.y<565.||p.y>904.)return 0.;
 float west=-4.56*glow(p,vec2(5.,666.),vec2(44.,28.))
           +1.14*glow(p,vec2(157.,700.),vec2(69.,29.))
           +1.94*glow(p,vec2(233.,718.),vec2(21.,22.))
           +2.06*glow(p,vec2(375.,761.),vec2(37.,22.));
 float east=10.75*glow(p,vec2(1102.,805.),vec2(32.,25.))
           -.36*glow(p,vec2(1517.,699.),vec2(28.,23.));
 return west+east;
}
vec3 wetSlope(vec2 p,vec3 c){
 if(p.y<628.)return c;
 if(p.x<54.){
   c+=vec3(.072,.041,.061)*glow(p,vec2(12.,692.),vec2(18.,10.));
   c+=vec3(.09,.075,.098)*glow(p,vec2(.4,740.),vec2(11.,21.));
   c-=vec3(.06,.072,.031)*glow(p,vec2(6.,791.),vec2(12.,15.));
   c+=vec3(.029,.015,.071)*glow(p,vec2(19.,812.),vec2(11.,13.));
   c=shine(c,.19*glow(p,vec2(16.2,699.4),vec2(1.89,1.64)));
 }
 if(p.x>302.&&p.x<428.){
   c+=vec3(-.056,-.045,.052)*glow(p,vec2(374.,790.),vec2(15.,23.));
   float crest=reflection(p,vec2(389.,842.),vec2(9.,3.62),.42);
   c=shine(c,.32*crest+.19*glow(p,vec2(392.,840.),vec2(3.29,1.4)));
   c+=vec3(.012,.015,.072)*glow(p,vec2(389.,835.),vec2(13.,25.));
 }
 if(p.x>1083.&&p.x<1125.){
   c+=vec3(.083,.026,.042)*glow(p,vec2(1102.,786.),vec2(12.,11.));
   c+=vec3(.064,.029,.159)*glow(p,vec2(1100.,877.),vec2(10.,24.));
 }
 return c;
}
// A bank spans two tones of illuminated vapour, with gaps revealing the
// blue sky behind it. Each lobe has its own orientation, spread and depth.
vec3 cloudBank(vec2 p,vec3 c,int row,float veil){
 if(veil<=0.)return c;
 vec4 sky=param(row+1);
 vec3 clear=sky.rgb+(p.y-sky.w)*param(row+2).rgb;
 vec3 sun=param(row+3).rgb,shade=param(row+4).rgb;
 vec2 q=p+vec2(.47*fog(p/6.),.68*vapor(.97*p));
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
vec3 distantClouds(vec2 p,vec3 c){
 float x=p.x,y=p.y;
 if(x<45.){
    float mist=ramp(45.,21.,x)*ramp(235.,273.,y)*ramp(665.,648.,y);
    return cloudBank(p,c,T_CloudEdge,mist);
 }
 if(x>335.&&x<413.){
    float mist=ramp(338.,363.,x)*ramp(413.,391.,x)*ramp(226.,273.,y)*ramp(767.,737.,y);
    return cloudBank(p,c,T_CloudGap,mist);
 }
 if(x>1465.){
    float mist=ramp(1465.,1488.,x)*ramp(436.,466.,y)*ramp(699.,677.,y);
    return cloudBank(p,c,T_CloudSeaward,mist);
 }
 return c;
}
vec3 westSky(vec2 p,vec3 c){
 float x=p.x,y=p.y;
 // Remove the excess white light from cloud banks that only occur on the clean plate.
 if(x<541. && y<745.){
   float vignette=ramp(30.,78.,x)*ramp(365.,282.,y);
   float veil=ramp(20.,126.,x)*ramp(462.,330.,y);
   float skyR=clamp(-.22+.00107*y,.007,.8);
   vec3 sky=vec3(skyR, .365+.00073*y, .809+.00033*y);
   c=mix(c,min(c,sky),max(vignette,veil)*.91);
   float cloud=ramp(291.,350.,x)*ramp(495.,403.,x)*ramp(445.,533.,y)*ramp(688.,608.,y);
   c=mix(c,min(c,sky+vec3(.017,.004,0.)),.795*cloud);
   float light=glow(p,vec2(373.,391.),vec2(43.,119.))*.31
          +glow(p,vec2(374.,502.),vec2(35.,149.))*.077
          +glow(p,vec2(375.,669.),vec2(48.,24.))*.22;
   c=shine(c,light);
   c=shine(c,.18*glow(p,vec2(16.,295.),vec2(12.,16.)));
   c=shine(c,.13*glow(p,vec2(25.,328.),vec2(9.,13.)));
   c=shine(c,.12*glow(p,vec2(18.,666.),vec2(25.,8.)));
   c=shine(c,.11*glow(p,vec2(99.,462.),vec2(47.,48.)));
   float arc=length(p-vec2(414.,388.))-428.;
   c+=vec3(-.09,.015,-.003)*ramp(-1.,.35,arc)*gauss(y-487.,81.)*ramp(75.,28.,x);
 }
 if(x>1260. && y<498.){
    float wing=length(p-vec2(1304.,-157.))-364.;
    vec3 sky=vec3(.01,.318+.00084*y,.69+.00062*y);
    float fade=glow(p,vec2(1517.,127.),vec2(66.,52.));
    c=mix(c,sky,.86*fade);
    c+=vec3(.203,.195,.083)*ramp(.7,-1.,wing)*gauss(wing,13.)*fade;
    c=shine(c,.087*glow(p,vec2(1499.,98.),vec2(3.,3.)));
 }
 return c;
}
vec3 eastSky(vec2 p,vec3 c){
 float x=p.x,y=p.y;
 if(x>1450.){
    float sideSky=glow(p,vec2(1531.,514.),vec2(39.,51.));
    c-=vec3(.115,.054,.024)*sideSky;
    c=lights(c,p,T_cLight11);
    if(y>413. && y<730.){
      vec2 wisps=p+vec2(2.94*fog(p*.17),1.9*vapor(p));
      float flank=ramp(1469.,1497.,x);
      vec3 cloud=vec3(.933,.958,.987);
      vec3 sky=vec3(.333,.742,.926)+vec3(.00083,.00029,.00028)*(y-478.);
      float strokes=vaporDensity(wisps,T_EastStreak);
      float blueGap=vaporDensity(p,T_EastOpening);
      c=mix(c,sky,blueGap*flank);
      c=mix(c,cloud,strokes*flank*(.7+.22*vapor(p*1.3)));
      c+=vec3(.017,.009,.003)*vapor(p)*flank*gauss(y-553.,57.);
    }
    c+=vec3(.047,.034,.027)*glow(p,vec2(1512.,776.),vec2(48.,63.));
 }
 return c;
}
// A gentle draft carries the photographed strands of cloud towards the
// compass. Warp the photo before applying focus and sky attenuation.
vec2 loft(vec2 p){
 float w=ramp(45.,59.,p.x)*ramp(146.,122.,p.x)*
         ramp(256.,283.,p.y)*ramp(442.,410.,p.y);
 if(w<=0.)return vec2(0.);
 vec2 flow=vec2(0.);
 int end=last(T_Loft);
 for(int i=T_Loft+1;i<end;i+=2){
   vec4 lobe=param(i),drift=param(i+1);
   vec2 d=p-lobe.xy;
   vec2 v=vec2(dot(d,drift.yx),dot(d,vec2(-drift.x,drift.y)))/lobe.zw;
   flow+=drift.zw*exp(-.5*dot(v,v));
 }
 return flow*w;
}

// Native wallpaper with lens registration, haze and differential focus.
vec3 registeredWall(vec2 p) {
 float x=p.x,y=p.y;
 float grass=ramp(635.,855.,y);
 float left=glow(p,vec2(227.,480.),vec2(174.,139.));
 float right=glow(p,vec2(1450.,488.),vec2(240.,55.));
 vec2 offset=vec2(-3.1,-2.)*left+vec2(.25,3.)*right;
 offset+=vec2(-1.6,.5)*glow(p,vec2(0.,566.),vec2(67.,94.));
 offset.y+=3.9*glow(p,vec2(141.,713.),vec2(223.,39.));
 offset+=grass*vec2(2.-3.3*ramp(145.,408.,x),-2.84);
 offset.x-=1.9*ramp(878.,1004.,y)*ramp(337.,23.,x);
 offset.y+=2.2*ramp(1440.,1505.,x)*gauss(y-676.,137.);
 offset-=vec2(.8,1.)*glow(p,vec2(1502.,621.),vec2(56.,64.));
 offset.y+=hillLine(p);
 vec2 q=p+offset+loft(p);
 float focus=mix(.56,.92,grass)-.54*glow(p,vec2(1518.,915.),vec2(46.,72.));
 vec3 c=mix(scene(q),soft(q),focus);
 float side=ramp(265.,0.,x);
 c+=vec3(.0,-.028,-.038)*ramp(231.,10.,y);
 c=lights(c,p,T_cLight8);
 c.b-=.004;
 c=lights(c,p,T_cLight9);
 c+=vec3(.006,-.005,.017)*grass;
 c=lights(c,p,T_cLight10);
 return c;
}
vec3 wall(vec2 p){
 float x=p.x,y=p.y;
 vec3 c=westSky(p,registeredWall(p));
 // Darker, softer tufts behind the account plate, with the original field at the edges.
 if(y>727.&&x<411.){
   float deep=glow(p,vec2(198.,870.),vec2(123.,55.));
   vec3 tuft=soft(vec2(133.,937.)+(p-vec2(153.,853.))*.69);
   c=mix(c,tuft+vec3(.017,.041,.034),.61*deep);
   c+=vec3(-.042,-.037,-.023)*glow(p,vec2(132.,876.),vec2(115.,45.));
 }
 c=distantClouds(p,eastSky(p,c));
 if(x>1470.&&y>423.&&y<695.)c+=lights(vec3(0.),p,T_BankLight)*ramp(1470.,1491.,x)/255.;
 c=lights(c,p,T_cLight12);
 c+=vec3(.015,.015,.012)*vapor(p)*glow(p,vec2(382.,459.),vec2(29.,212.));
 if(x<36. && y>627.){
    float weave=cos(x*1.674+y*1.474)+cos(x*1.665-y*1.506);
    c+=ramp(36.,15.,x)*gauss(y-786.,61.)*(.015*weave+.029*grainAt(p)+.014*vapor(p));
    c+=ramp(30.,13.,x)*.060*gauss(y-786.,22.)*vec3(.71,1.,.46);
 }
 if(y<628.)return c;
 // Keep long pigment and lighting chains separated on ANGLE/Metal.
 for(int layer=0;layer<uLayers;++layer){
   if(layer==0)c=meadow(p,c);
   if(layer==1)c=foreground(p,c);
   if(layer==2)c=openField(p,c);
   if(layer==3)c=seamLeaves(p,wetSlope(p,c));
 }
 return c;
}
