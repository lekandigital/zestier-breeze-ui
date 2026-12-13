// A few foreground blades seen beyond the bottom and sides of the left panes.
// Each blade has a bowed centerline, a taper from tip to root, a lit face
// and a softer shadow on the unlit edge. Coordinates are in CSS pixels.
vec3 mdBlade(vec3 c, vec2 p, vec2 tip, vec2 root, float bend, float breadth,
             float focus, vec3 pigment, float opacity) {
    vec2 axis=root-tip;
    vec2 d=p-tip;
    float t=dot(axis,d)/dot(axis,axis);
    if(t<-.06 || t>1.07) return c;
    float w=breadth*(.074+.98*smoothstep(-.14,1.13,t));
    float v=(axis.x*d.y-axis.y*d.x)/length(axis)-4.*bend*t*(1.-t);
    float f=focus+.07*w;
    float coverage=1.-smoothstep(w-f,w+f,abs(v));
    float envelope=smoothstep(-.06,.16,t)*(1.-smoothstep(.83,1.07,t));
    float edge=gauss(v-.53*w,.43*w+f);
    float spine=gauss(v+.14*w,.14*w+.57*f);
    vec3 light=pigment*(1.115-.18*t+.083*edge-.062*spine);
    float shade=gauss(v+w+2.5,f+2.)*(1.-coverage);
    return mix(c*(1.-.15*shade*envelope*opacity),light,opacity*coverage*envelope);
}
// The blade tip and root, curvature, radius, focus, opacity, albedo and
// optional depth envelope are authored independently in materials.json.
vec3 blades(vec3 c,vec2 p,int row){
 int end=last(row);
 for(int i=row+1;i<end;i+=4){
   vec4 a=param(i),b=param(i+1),fade=param(i+3);
   float opacity=b.w;
   if(fade.x!=fade.y) opacity*=ramp(fade.x,fade.y,p.y);
   c=mdBlade(c,p,a.xy,a.zw,b.x,b.y,b.z,param(i+2).xyz,opacity);
 }
 return c;
}
vec3 shadedLeaves(vec2 p,vec3 c){
    if(p.x<303. && p.y>805. && p.y<910.){
        vec3 previous=c;
        // The darker pocket behind the two free-floating bubbles.
        c=mix(c,vec3(.085,.31,.045),.64*glow(p,vec2(210.,855.),vec2(20.,32.)));
        c=mix(c,vec3(.082,.306,.009),.52*glow(p,vec2(134.,878.),vec2(16.,23.)));
        c=blades(c,p,T_Blades2);
        c=mix(c,vec3(.104,.315,.021),.75*glow(p,vec2(83.,878.),vec2(11.,10.)));
        c=blades(c,p,T_Blades3);
        c=lights(c,p,T_cLight5);
        c=c-vec3(.089,.053,.015)*glow(p,vec2(227.,876.),vec2(18.,11.));
        c=mix(previous,c,(1.-smoothstep(273.,303.,p.x))*smoothstep(805.,829.,p.y)*(1.-smoothstep(885.,910.,p.y)));
    }
 return c;
}
vec3 leftLeaves(vec2 p,vec3 c){
    if(p.x<40.){
        vec3 previous=c;
        c.b=max(.013,c.b-.018);
        c=mdBlade(c,p,vec2(6.093,816.985),vec2(21.879,894.970),0.361,2.099,2.019,vec3(0.2730,0.5640,0.0350),0.4885);
        c=mdBlade(c,p,vec2(29.,862.),vec2(10.,998.),7.4,10.7,1.6,
                  mix(vec3(.314,.626,.013),vec3(.091,.36,.007),smoothstep(874.,977.,p.y)),.96);
        c=mdBlade(c,p,vec2(-5.000,900.000),vec2(27.000,1008.000),-5.000,8.500,4.000,vec3(0.1220,0.4290,0.0030),0.8400);
        c=mix(c,previous,smoothstep(30.,40.,p.x));
    }
 return c;
}
vec3 footLeaves(vec2 p,vec3 c){
    // Broad dark leaves closest to the lens along the bottom edge.
    if(p.y>967.){
        vec3 previous=c;
        float floorLight=smoothstep(975.,995.,p.y);
        c=mix(c,vec3(.062,.349,.003),.37*floorLight);
        c=blades(c,p,T_Blades4);
        c+=vec3(.005,.012,-.006)*floorLight;
        c=lights(c,p,T_cLight6);
        c=c-vec3(.033,.025,.011)*glow(p,vec2(69.,1018.),vec2(20.,27.));
        c=c-vec3(.065,.067,.019)*glow(p,vec2(253.,1011.),vec2(9.,26.));
        c=mix(previous,c,smoothstep(967.,986.,p.y));
    }
 return c;
}
vec3 meadow(vec2 p,vec3 c){
    if(p.x>386. || p.y<777.) return c;
    float sideL=1.-smoothstep(27.,35.,p.x);
    float sideR=smoothstep(357.,365.,p.x);
    float bandTop=smoothstep(822.,838.,p.y)*(1.-smoothstep(884.,898.,p.y));
    float bandBottom=smoothstep(978.,990.,p.y);
    float openArea=max(max(sideL,sideR),max(bandTop,bandBottom));
    float mask=openArea*smoothstep(777.,795.,p.y)*(1.-smoothstep(379.,386.,p.x));
    if(mask<.0001)return c;
    vec3 paper=c;
    // Diffuse ambient illumination above and behind the lower plate.
    if(p.y<952.){
        vec3 previous=c;
        c=lights(c,p,T_cLight4);
        c=mix(c,previous,smoothstep(916.,952.,p.y));
    }
    // Smooth the bright rear field through a shallow depth of focus.
    if(p.x>232. && p.y<968.){
        vec3 previous=c;
        float haze=glow(p,vec2(338.,879.),vec2(67.,39.));
        c=mix(c,vec3(.306,.576,.146),.36*haze);
        c=blades(c,p,T_Blades);
        c+=vec3(.029,.045,.008)*glow(p,vec2(378.,891.),vec2(17.,42.));
        c=mix(previous,c,smoothstep(232.,265.,p.x)*(1.-smoothstep(934.,968.,p.y)));
    }
    c=shadedLeaves(p,c);
    c=leftLeaves(p,c);
    c=footLeaves(p,c);
    return mix(paper,c,mask);
}
// The near ground is outside the focal plane of the glass. Broad grass
// leaves eclipse the smaller tufts in the background near the bottom edge.
vec3 hazeBands(vec3 c,float y,int row){
 int end=last(row);
 for(int i=row+1;i<end;i+=2){
   vec4 l=param(i);
   c+=param(i+1).rgb*gauss(y-l.x,l.y);
 }
 return c;
}
vec3 ridge(vec2 p,vec3 grass){
   float x=p.x,y=p.y;
   // The distant ridge appears through a soft veil of green light.
   float haze=ramp(690.,728.,y)*ramp(885.,824.,y);
   vec2 base=p-vec2(1.,2.8);
   vec3 field=soft(base)*.16;
   for(int i=0;i<8;i++){
     float phi=float(i)*.7853982;
     field+=.105*soft(base+vec2(5.1*cos(phi),5.8*sin(phi)));
   }
   grass=mix(grass,field,.82*haze);
   grass=hazeBands(grass,y,T_Haze);
   grass-=vec3(.01,.01,.031)*ramp(821.,857.,y);
   return grass;
}
vec3 fieldLight(vec2 p,vec3 grass){
   float x=p.x,y=p.y;
   float softlight=reflection(p,vec2(1499.,749.),vec2(8.3,3.3),.45)
       +reflection(p,vec2(1513.,768.),vec2(5.4,3.32),1.23);
   grass+=vec3(.096,.068,.079)*softlight;
   grass=shine(grass,.34*glow(p,vec2(1502.7,750.5),vec2(1.12,.84))
        +.15*reflection(p,vec2(1515.,770.),vec2(2.28,.79),.68)
        +.092*reflection(p,vec2(1510.,813.),vec2(4.4,1.2),-.7));
   grass=lights(grass,p,T_grassLight);
   float weave=cos(x*1.71+y*1.55)+cos(x*1.66-y*1.49);
   grass+=gauss(y-810.,42.)*(.010*weave+.023*grainAt(p)+.023*vapor(p*.75));
   return grass;
}
vec3 meadowRows(vec2 p,vec3 grass){
   float x=p.x,y=p.y;
   // Two staggered ranks of blades, one silhouetted by the dew bubble.
   float ground=ramp(833.,889.,y);
   vec3 shade=mix(vec3(.10,.362,.009),vec3(.052,.262,.003),ramp(899.,1007.,y));
   grass=mix(grass,shade,.78*ground);
   grass=blades(grass,p,T_Blades5);
   grass=lights(grass,p,T_grassLight2);
   grass=mdBlade(grass,p,vec2(1531.,862.),vec2(1515.,915.),-1.,8.4,5.1,vec3(.204,.532,.007),.82);
   grass=lights(grass,p,T_grassLight3);
   grass=blades(grass,p,T_Blades6);
   grass=lights(grass,p,T_grassLight4);
   grass=shine(grass,.31*glow(p,vec2(1498.5,996.8),vec2(.76,.79)));
   return grass;
}
vec3 arch(vec2 p,vec3 grass){
   float x=p.x,y=p.y;
   float s=y-894.;
   float reed=x-(1514.44+.537*s-.0052*s*s);
   vec3 leaf=mix(vec3(.315,.631,.019),vec3(.16,.459,.003),ramp(888.,910.,y));
   grass=mix(grass,leaf,ramp(856.,877.,y)*ramp(938.,914.,y)
         *ramp(4.22,2.91,abs(reed)+1.26*ramp(884.,868.,y)));
   grass+=vec3(.20,.085,.19)*glow(p,vec2(1509.,884.),vec2(2.5,3.4));
   // Foreground arch. The glossy upper face passes into shade near its root.
   float curve=max(0.,(991.-y)*.02);
   float axis=1517.29+curve*(1.8+curve*(10.60+curve*(-5.55+curve*3.425)));
   float edge=x-axis;
   float width=6.25-.52*ramp(959.,944.,y)+.56*gauss(y-951.,3.56);
   float focus=1.35-.45*ramp(945.,987.,y)+.89*ramp(982.,1018.,y);
   float sun=ramp(981.5,948.2,y);
   leaf=mix(vec3(.092,.43,.006),vec3(.40,.676,.006),sun);
   leaf+=vec3(.067,.064,.0)*gauss(y-937.76,3.01);
   leaf+=vec3(.047,.024,.001)*gauss(edge+4.,2.3)*ramp(942.,1008.,y);
   grass=mix(grass,leaf,ramp(width+focus,width-focus,abs(edge)));
   grass+=vec3(.004,.014,.003)*ramp(994.,1024.,y);
   return grass;
}
vec3 foreground(vec2 p,vec3 c){
 if(p.x<383. || p.y<685.) return c;
 float x=p.x,y=p.y;
 if(x>1466.){
   float outer=ramp(1472.,1494.,x);
   vec3 grass=c;
   // Keep each depth layer in a separate iteration. A compile-time
   // sequence of all the blade and light operations trips ANGLE/Metal.
   for(int layer=0;layer<uLayers;++layer){
     if(layer==0) grass=ridge(p,grass);
     if(layer==1) grass=fieldLight(p,grass);
     if(layer==2) grass=meadowRows(p,grass);
     if(layer==3) grass=arch(p,grass);
   }
   c=mix(c,grass,outer*ramp(688.,703.,y));
 }
 if(y>916.){
   float fade=ramp(928.,992.,y)*ramp(380.,450.,x)*ramp(1499.,1441.,x);
   vec3 distant=soft(vec2(880.,964.)+(p-vec2(811.,975.))*.64);
   c=mix(c,distant-vec3(.048,.033,.033),.40*fade);
   c=lights(c,p,T_cLight7);
   // At the base of the frame the glass ends in a scattering of
   // overlapping tufts. The sharpest blades are nearest to the viewer.
   if(y>973. && x<1100.){
     vec3 base=c;
     c=blades(c,p,T_Blades7);
     c=mix(base,c,ramp(973.,1002.,y));
   }
   if(x>1074.){
     c=blades(c,p,T_Blades8);
   }
 }
 return c;
}

// Narrow leaves close enough for a streak of reflected sky to trace
// part of a curved edge. Work in each leaf's own axial coordinates.
vec3 fieldLeaf(vec2 p,vec3 c,vec4 axis,vec4 profile,vec4 pigment,vec4 light){
 vec2 v=axis.zw-axis.xy;
 float span=length(v);
 vec2 t=v/span;
 vec2 d=p-axis.xy;
 float u=dot(d,t),s=clamp(u/span,0.,1.);
 float z=dot(d,vec2(-t.y,t.x))-4.*profile.x*s*(1.-s);
 float radius=profile.y*(1.-pigment.w*(1.-s));
 float reach=profile.z+.6*profile.y;
 if(abs(z)>radius+profile.z||u< -reach||u>span+reach)return c;
 float cap=ramp(-reach,reach,u)*ramp(-reach,reach,span-u);
 float cover=cap*ramp(radius+profile.z,radius-profile.z,abs(z));
 float glint=light.w*gauss(u/span-light.y,light.z);
 vec3 leaf=mix(pigment.rgb*(1.+(.5-s)*light.x),vec3(.923,.977,.935),glint);
 return mix(c,leaf,cover*profile.w);
}
vec3 tuft(vec2 p,vec3 c,int row,float density){
 if(density<=0.)return c;
 vec3 leaf=c;
 int end=last(row);
 for(int i=row+1;i<end;i+=4){
    leaf=fieldLeaf(p,leaf,param(i),param(i+1),param(i+2),param(i+3));
 }
 return mix(c,leaf,density);
}
vec3 openField(vec2 p,vec3 c){
 float x=p.x,y=p.y;
 if(y<708.) return c;
 if(x<395.){
   float foot=ramp(977.,990.,y)*ramp(398.,374.,x);
   c=tuft(p,c,T_TuftFoot,foot);
   float gap=ramp(821.,833.,y)*ramp(898.,884.,y)*ramp(16.,34.,x)*ramp(390.,374.,x);
   c=tuft(p,c,T_TuftGap,gap);
   c+=gap*(.009*grainAt(p)+.01*vapor(p));
 }
 if(x>=360.&&x<=1108.&&y>959.){
   float low=ramp(985.,1002.,y);
   c=tuft(p,c,T_TuftWest,ramp(956.,985.,y)*ramp(359.,380.,x)*ramp(450.,437.,x));
   c=tuft(p,c,T_TuftCentral,low*ramp(406.,426.,x)*ramp(760.,742.,x));
   c=tuft(p,c,T_TuftMiddle,low*ramp(736.,754.,x)*ramp(1105.,1090.,x));
 }
 if(x>1080.){
   c=tuft(p,c,T_TuftBank,ramp(1080.,1108.,x)*ramp(956.,979.,y)*ramp(1512.,1477.,x));
   c=tuft(p,c,T_TuftDawn,ramp(1471.,1492.,x)*ramp(714.,766.,y)*ramp(980.,946.,y));
   c+=ramp(1474.,1493.,x)*gauss(y-811.,32.)*(.019*grainAt(p)+.021*vapor(p));
   c=tuft(p,c,T_TuftDusk,ramp(1460.,1487.,x)*ramp(936.,973.,y));
 }
 return c;
}
// Upright stalks visible between the thicker panes.
vec3 seamLeaves(vec2 p,vec3 c){
 float x=p.x,y=p.y;
 if(y<701.)return c;
 if(x<43.){
    float density=ramp(738.,772.,y)*ramp(1002.,981.,y)*ramp(43.,25.,x);
    c=tuft(p,c,T_TuftShore,density);
    return c+density*gauss(y-805.,47.)*(.019*grainAt(p)+.014*vapor(p));
 }
 if(x>342.&&x<413.){
    float density=ramp(782.,803.,y)*ramp(991.,970.,y)*ramp(342.,367.,x)*ramp(413.,395.,x);
    c=tuft(p,c,T_TuftStrait,density);
    return c+density*gauss(y-845.,41.)*(.014*grainAt(p)+.012*vapor(p));
 }
 if(x>1088.&&x<1124.){
    float density=ramp(839.,859.,y)*ramp(997.,990.,y)*ramp(1088.,1099.,x)*ramp(1110.,1105.,x);
    return tuft(p,c,T_TuftStream,density);
 }
 if(x>1454.&&x<1494.){
    float density=ramp(728.,765.,y)*ramp(979.,964.,y)*ramp(1454.,1468.,x)*ramp(1487.,1478.,x);
    return tuft(p,c,T_TuftForest,density);
 }
 return c;
}
