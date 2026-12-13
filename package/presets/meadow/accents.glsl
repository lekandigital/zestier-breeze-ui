// Local optical effects, evaluated after the interface is composited.
// Distances are in artboard pixels except for normalized bubble optics.
float acG(vec2 d, vec2 widths) {
    vec2 u = d / widths;
    return exp(-0.5 * dot(u,u));
}
float acG(vec2 d, float radius) { return acG(d,vec2(radius)); }
float acBand(float d, float w) { return exp(-0.5*d*d/(w*w)); }
vec2 acRotate(vec2 d, vec2 axis){
    vec2 u = normalize(axis);
    return vec2(dot(d,u),dot(d,vec2(-u.y,u.x)));
}
float acRay(vec2 d, vec2 axis, float reach, float width, float spread){
    vec2 uv = acRotate(d,axis);
    float w = width + spread*abs(uv.x);
    return acG(uv,vec2(reach,w)) * smoothstep(-width*2.,0.,uv.x);
}
float starRays(vec2 d,int row){
    int end=last(row);
    float sum=0.;
    for(int i=row+1;i<end;i+=2){
        vec4 a=param(i),b=param(i+1);
        sum+=a.x*acRay(d,a.yz,a.w,b.x,b.y);
    }
    return sum;
}
float acGlint(vec2 d, float size, vec2 axis){
    vec2 u = acRotate(d/size, axis);
    return .31*acG(u,1.58) + .38*acG(u,4.1) + .22*acG(u,7.8)
         + .096*acG(u,vec2(9.,.74)) + .079*acG(u,vec2(.83,8.));
}

// Each sphere samples the actual glass or landscape at a displaced location.
// A cool internal caustic wraps about the bottom of the sphere, opposed
// by a dark grazing reflection on the side walls.
uniform int uCoats;
vec3 caustics(vec3 bubble,vec2 u,vec2 sun,float r,float south,float grass,float frost,float pale,float large){
    // Side caustics turn in toward the center as the rim leaves the sun.
    float blue=1.-min(1.,frost+grass);
    float curve=large*blue;
    float edgeGlow=acBand(r-.914,.062);
    bubble+=vec3(.0,.067,.048)*edgeGlow*curve*south;
    bubble+=vec3(.0,.046,.031)*edgeGlow*curve*pale;
    bubble-=vec3(.052,.023,.0)*edgeGlow*curve*(1.-south);
    bubble+=vec3(.12,.089,.053)*acG(acRotate(u-vec2(.602,-.408),vec2(.61,-.75)),vec2(.166,.027))*curve;
    bubble+=vec3(.057,.032,.023)*acG(u-vec2(.64,.16),.083)*curve;
    bubble-=vec3(.074,.041,.012)*acG(u-vec2(-.18,.49),vec2(.26,.118))*curve*(1.-pale);
    float sunlet=acG(acRotate(u-sun,vec2(1.,.55)),vec2(.066,.029));
    bubble=mix(bubble,vec3(1.),min(.83,sunlet)*.74);
    if(grass>.5 && frost<.5){
       bubble-=vec3(.009,.009,.107)*acBand(r-.916,.066)*(1.-south);
       bubble+=vec3(.038,.044,.075)*acBand(r-.989,.041)*south;
       bubble=mix(bubble,vec3(.97,.99,.97),.54*acG(acRotate(u-vec2(.445,.626),vec2(.74,-.65)),vec2(.084,.042)));
       bubble+=vec3(.005,.024,.046)*acG(u-vec2(-.16,.43),vec2(.45,.21));
       bubble-=vec3(.058,.066,.029)*acG(u-vec2(.12,.16),vec2(.21,.26));
    }
    return bubble;
}

float glints(vec2 u,float a,float hot,float left,float bounce,float right,
             vec2 sun,vec2 fleck,vec2 glimmer,vec2 secondaryPos,float large,float grass){
    vec2 q = acRotate(u-sun,vec2(.85,.53));
    float primary = .68*acG(q,vec2(.104,.084))+.45*acG(q,vec2(.215,.137));
    vec2 l = acRotate(u-fleck,vec2(.79,-.61));
    float secondary = .93*acG(l,vec2(.094,.03+.28*a))+.10*acG(l,.16);
    vec2 z = acRotate(u-glimmer,vec2(.73,.68));
    float bounceL = .97*acG(z,vec2(.106,.052+.14*a))+.29*acG(z,vec2(.177,.12));
    float bounceR = .96*acG(acRotate(u-secondaryPos,vec2(.7,-.7)),vec2(.095,.043+.21*a));
    float shine = hot*primary + left*secondary + bounce*bounceL + right*bounceR;
    shine += .42*large*(1.-grass)*acG(u-vec2(-.09,.89),vec2(.20,.039));
    shine += .19*large*(1.-grass)*acG(u-vec2(.725,.128),vec2(.051,.097));
    return shine;
}
// Construct the rim and the two sets of reflections separately. The
// compositor reads their count at runtime to keep Metal's dependency chain short.
void sphereWall(inout vec4 layers[13], vec2 u, float r, float a, float large,
                float pale, float grass, float wall, float falloff) {
    float halo = .12*acBand(r-.84,.13)+.10*acBand(r-.95,.048);
    layers[0]=vec4(vec3(.55,.85,1.),halo*(.64+.36*grass));
    float edge = acBand(r-(.924+.029*pale),.029+.29*a);
    float side = .61+.39*abs(u.x)-.28*u.y;
    float dark = side*(edge*(.22+.46*large+.15*pale)+.13*acBand(r-.84,.10));
    dark += .43*acG(u-vec2(-.66,-.59),.28)*acBand(r-.926,.049);
    dark += .21*pale*acBand(r-.901,.064)*smoothstep(.4,1.,u.y);
    layers[1]=vec4(mix(vec3(.0,.245,.584),vec3(.055,.22,.19),grass),
              min(.95,dark*wall)*(1.-.47*grass));
    dark=large*(1.-grass)*(.28*acBand(r-.97,.035)+.12*acBand(r-.87,.065));
    layers[2]=vec4(vec3(.016,.28,.685),dark);
    float sparkle=.53+.47*cos(6.*atan(u.y,u.x)+1.57);
    float rim=(1.-.40*grass)*(.26+.28*large)*acBand(r-.982,.39*a+.011)*sparkle;
    rim+=.62*(1.-grass)*(1.-pale)*large*acBand(r-.98,.030)*smoothstep(.42,.75,u.y);
    rim+=.20*(1.-grass)*(1.-pale)*large*acBand(r-.927,.029)*smoothstep(.38,.88,u.y);
    layers[3]=vec4(vec3(.79,.94,1.),rim);
    float bottom = acG(u-vec2(-.14,.62),vec2(.52,.225));
    layers[4]=vec4(mix(vec3(.81,.965,1.),vec3(.81,.90,.50),grass),
               bottom*falloff*(.57-.43*grass)*(.43+.57*large));
    float cap = acG(u-vec2(.13,-.76),vec2(.44,.16));
    layers[5]=vec4(vec3(.83,.92,1.),cap*(.50-.14*pale-.09*grass));
}
void sphereLip(inout vec4 layers[13], vec2 u, vec3 bg, float r, float large,
               float grass, float pale, float frost, float shine, float south){
    float rim=layers[3].a;
    float bottom=acG(u-vec2(-.14,.62),vec2(.52,.225));
    // The lower lip is a thin blue meniscus. The rim exposed to daylight
    // catches a second, much smaller white reflection at grazing angles.
    float cloudRim=.64*acBand(r-.949,.037)*(.56+.44*south)+.18*acBand(r-.85,.064)*(1.-south);
    float deepRim=.76*acBand(r-.965,.029)*south*(1.-acBand(u.x,.20));
    float meniscus=large*(1.-grass)*mix(deepRim,cloudRim,pale);
    layers[8]=vec4(vec3(.012,.404,.795),meniscus);
    float opposite=.55*acG(u-vec2(.80,-.52),vec2(.084,.172))*acBand(r-.90,.081);
    float bow=.19*acG(u-vec2(.13,-.74),vec2(.31,.081))
             +.18*acG(u-vec2(-.51,.53),vec2(.22,.13));
    layers[9]=vec4(vec3(.82,.98,1.),(opposite+bow)*large*(1.-grass));
    // Frosted glass nearly eliminates blue transmission in the faint pair above the inset.
    layers[10]=vec4(mix(bg,vec3(1.),clamp(.69*shine+.19*bottom+.19*rim+.22*acBand(r-.91,.084),0.,.92)),frost);
    layers[11]=vec4(vec3(.013,.244,.546),.21*large*acBand(r-.935,.028)*(1.-frost));
    layers[12]=vec4(vec3(1.),.51*large*acBand(r-.963,.024)*acG(u-vec2(.46,-.8),.39)*(1.-frost));
}
#ifndef LIVE
// Each droplet catches the same lights at different angles.
// A compact white core is surrounded by a softer reflected halo.
float dewSpark(vec2 u,int index){
 int stride=(last(T_DewSpark)-T_DewSpark-1)/int(param(T_Bubbles).z);
 int first=T_DewSpark+1+stride*index;
 float intensity=0.;
 for(int i=first;i<first+stride;i+=2){
   vec4 lens=param(i),light=param(i+1);
   vec2 d=u-lens.xy;
   vec2 v=vec2(dot(d,light.yx),dot(d,vec2(-light.x,light.y)))/lens.zw;
   float radius=dot(v,v);
   intensity+=dot(light.zw,exp(vec2(-.5,-.125)*radius));
 }
 return clamp(intensity,0.,1.);
}
#endif
vec3 acBubble(int index,vec3 bg,vec2 p,vec2 center,vec2 axes,float strength,float grass,
              float hot,float left,float bounce,float right,
              vec3 tint,float wall, float falloff, vec2 sun,vec2 fleck,
              vec2 glimmer,vec2 secondaryPos){
    vec2 d=p-center;
    float radius=(axes.x+axes.y)*.5;
    if (dot(d,d) > (radius+2.)*(radius+2.)) return bg;
    vec2 u = d/axes;
    float rr = dot(u,u);
    float r = sqrt(rr);
    float a = 1./radius;
    float outer = 1.-smoothstep(1.-.7*a,1.+.86*a,r);
    float large = smoothstep(8.,15.,radius);
    float pale = smoothstep(.69,.80,bg.g)*(1.-min(1.,grass));
    float frost = step(1.5,grass);
    grass=min(1.,grass);
    vec3 refracted = scene(center + d*(.61-.50*rr)
                           + radius*vec2(.09,-.12)*rr);
    vec3 b = mix(bg,refracted,.64);
    #ifdef LIVE
    grass=0.;
    vec3 body=b*vec3(.83,.92,.99)+vec3(.015,.05,.088);
    #else
    vec3 sky = b*vec3(.75,.95,.97)+vec3(0.,.085,.043)*(1.-smoothstep(.43,.80,b.g));
    sky = mix(sky,b*(vec3(1.)-large*vec3(.28,.07,.02)),pale);
    vec3 meadow = mix(b,vec3(.18,.51,.32),.34)+vec3(.005,.024,.035);
    vec3 body = mix(sky,meadow,grass)+tint/255.;
    #endif
    // Calculate independent color/coverage pairs, then composite in order.
    vec4 layers[13];
    sphereWall(layers,u,r,a,large,pale,grass,wall,falloff);
#ifdef LIVE
    float shine=glints(u,a,hot,left,bounce,right,sun,fleck,glimmer,secondaryPos,large,grass);
#else
    float shine=dewSpark(u,index);
#endif
    layers[6]=vec4(vec3(1.),min(1.,shine));
    // Fine, opposed glints where the sphere catches a direct source.
    float pin=acG(u-sun,vec2(.064,.059))+.62*acG(u-glimmer,vec2(.067,.06));
    layers[7]=vec4(vec3(1.),.46*pin*large);
    float south=smoothstep(.10,.55,u.y);
    sphereLip(layers,u,bg,r,large,grass,pale,frost,shine,south);
    for(int i=0;i<uCoats;i++)body=mix(body,layers[i].rgb,layers[i].a);
    vec3 bubble=mix(bg,body,outer*strength);
    float fringe=large*(1.-grass)*(1.-pale)*acBand(r-1.012,.019);
    bubble=mix(bubble,vec3(.95,.97,1.),fringe*(.05+.014*south)*strength);
    return caustics(bubble,u,sun,r,south,grass,frost,pale,large);
}

float acShoulder(float x){
    return x<.74?x:1.-.26*exp(-3.846*(x-.74));
}
// Long diffraction rays share their origin with a softer two-lobe halo.
// The top of the frame masks the crown light above its polished edge.
vec3 crownStar(vec2 p,vec3 bg,vec3 white){
    vec2 d=p-vec2(935.619,28.90);
    float above=1.-smoothstep(23.,27.,p.y);
    bg+=vec3(.0,.10893,.09741)*acG(d,vec2(58.62,12.38))*above;
    float bloom=.96774*acG(d,vec2(4.033,6.590))+.68039*acG(d,vec2(13.198,6.863))
               +.24553*acG(d,vec2(21.122,6.370));
    float beams=starRays(d,T_Rays);
    return mix(bg,white,acShoulder((bloom+beams)*(1.-.58632*above)));
}
vec3 cornerStar(vec2 p,vec3 bg,vec3 white){
    vec2 d=p-vec2(1471.231,30.517);
    float aura=.37585*acG(d,vec2(13.620,9.908))+.22914*acG(d,vec2(18.399,12.949));
    bg=mix(bg,vec3(.91066,.71842,1.),aura);
    float rays=starRays(d,T_Rays2);
    float core=.42519*acG(acRotate(d,vec2(.54061,.84128)),vec2(6.862,4.844))
              +.50484*acG(d,vec2(7.581,5.526));
    return mix(bg,white,acShoulder(core+rays));
}
#ifndef LIVE
// Grazing studio lights around the upper rims and the inset card. Fitted
// in the original illumination, after projecting the two starbursts.
vec3 crownGlints(vec2 p,vec3 c){
    if(p.x<200.)return lights(c,p,T_LeftLipLight);
    if(p.x<374.)return lights(c,p,T_RightLipLight);
    if(p.x<599.)return lights(c,p,T_WestCrownLight);
    if(p.x<1024.){
        c=lights(c,p,T_DawnLight);
        if(p.x>868. && p.y<61.)c=lights(c,p,T_StarLipLight);
        return c;
    }
    if(p.x<1370.)return lights(c,p,T_CenterLipLight);
    // Skip the gear face and the search rim. Taper the reflection around
    // the actual bevel to keep the light continuous outside the lens.
    float radius=length((p-vec2(1435.22,63.07))*vec2(1.,1.045));
    float mask=ramp(22.6,24.7,radius)*max(ramp(1396.,1405.,p.x),ramp(42.,37.,p.y));
    return mix(c,lights(c,p,T_EastCrownLight),mask);
}
vec3 edgeGlint(vec2 p,vec3 c,int row,float coordinate,vec2 extent,float radius){
    float end=min(coordinate-extent.x,extent.y-coordinate);
    return mix(c,lights(c,p,row),ramp(radius*.43,radius,end));
}
vec3 cardGlints(vec2 p,vec3 c){
    const vec4 card=vec4(1131.08,177.68,1442.53,308.84);
    const vec4 square=vec4(1141.33,190.63,1245.83,297.66);
    float d=rr(p,card,21.28);
    if(d>=9.)return c;
    vec3 a=lights(c,p,T_CardLight);
    a=edgeGlint(p,a,T_SideLight,p.y,card.yw,21.28);
    a=edgeGlint(p,a,T_BaseLight,p.x,card.xz,21.28);
    c=mix(c,a,ramp(9.,1.,d));
    float e=rr(p,square,13.57);
    if(e>=2.)return c;
    a=edgeGlint(p,c,T_InsetSideLight,p.y,square.yw,13.57);
    a=edgeGlint(p,a,T_InsetBaseLight,p.x,square.xz,13.57);
    return mix(c,a,ramp(2.,.2,e));
}
// Three pin lights have directional diffraction streaks. Separate the
// white spark from its slightly warmer halo, reflected by the glass.
vec3 pinStar(vec3 c,vec2 p,int id){
    int i=T_PinStar+1+5*id;
    vec4 shape=param(i);
    vec2 d=p-shape.xy;
    if(dot(d,d)>400.)return c;
    vec4 core=param(i+1),ray=param(i+2),crossRay=param(i+3),tone=param(i+4);
    vec2 u=acRotate(d,vec2(cos(core.x),sin(core.x)));
    vec2 q=acRotate(d,vec2(cos(ray.x),sin(ray.x)));
    float intensity=core.y*acG(u,shape.zw);
    float haze=core.w*acG(d,core.z)+ray.w*acG(q,ray.yz)+crossRay.z*acG(q.yx,crossRay.xy);
    return c+(vec3(1.,tone.xy)-c)*intensity+(vec3(1.,tone.zw)-c)*haze;
}
vec3 upperFinish(vec2 p,vec3 c){
    if(p.x>378. && p.x<452. && p.y>235. && p.y<293.)
        c+=lights(vec3(0.),p,T_GapFlashLight)/255.;
    if(p.y<119.)c=mix(c,crownGlints(p,c),ramp(119.,94.,p.y));
    if(p.x>1116. && p.x<1457. && p.y>165. && p.y<333.)c=cardGlints(p,c);
    return c;
}
#endif
vec3 acTop(vec2 p,vec3 bg){
    vec2 d;
    vec3 white = vec3(1.,.997,1.);
    if(p.x < 394.){
        d=p-vec2(354.9,40.5);
        bg+=vec3(.01,.13,.20)*acG(d,7.0);
        bg=mix(bg,white,.90*acG(acRotate(d,vec2(.6,.8)),vec2(4.,2.1)));
        bg=mix(bg,white,.70*acG(acRotate(p-vec2(358.,49.),vec2(.4,1.)),vec2(3.9,1.16)));
        bg+=vec3(.076,.051,.024)*acG(p-vec2(54.,67.),vec2(15.,16.));
        d=p-vec2(62.,55.);
        bg=mix(bg,white,.40*acG(acRotate(d,vec2(1.,1.)),vec2(9.,2.1)));
    } else if (p.x < 815.){
        d=p-vec2(449.5,26.15);
        bg+=vec3(0.,.12,.156)*acG(d,vec2(19.6,6.9));
        bg=mix(bg,vec3(1.035,.96,1.),min(1.,.60*acG(d,vec2(6.84,2.61))+.55*acG(d,vec2(3.55,1.91))));
        d=p-vec2(675.5,25.56);
        bg+=vec3(.0,.054,.207)*acG(d,vec2(20.6,7.34));
        bg=mix(bg,vec3(1.04,1.02,1.),.31*acG(d,vec2(17.3,1.33))+.40*acG(d,vec2(5.7,.44)));
    } else if(p.x < 1180.) {
        bg=crownStar(p,bg,white);
        d=p-vec2(1007.5,24.1);
        bg+=vec3(.0,.105,.179)*acG(d,vec2(27.,8.5));
        bg=mix(bg,vec3(1.04,.96,1.),.29*acG(d,vec2(6.42,1.29))+.08*acG(d,vec2(3.5,.84)));
        d=p-vec2(1083.35,24.88);
        bg+=vec3(0.,.128,.207)*acG(d,vec2(15.,8.96));
        bg=mix(bg,vec3(1.04,.95,1.),min(1.,.54*acG(d,vec2(3.1,1.7))+.42*acG(d,vec2(4.75,2.34))));
    } else if(p.x>1360.) {
        bg=cornerStar(p,bg,white);
#ifdef LIVE
        d=p-vec2(1519.,36.4);
        bg=mix(bg,white,.64*acG(d,vec2(.65,.88))+.09*acG(d,2.4));
#else
        bg=pinStar(bg,p,0);
        bg+=ramp(1486.,1491.,p.x)*lights(vec3(0.),p,T_PinGlassLight)/255.;
#endif
    }
    return bg;
}

#ifndef LIVE
// Narrow reflections on the curved foreground grass. The spine follows a
// quadratic arc. A softer lobe catches the sky along each blade's edge.
float acBlade(vec2 p,vec2 start,vec2 end,float bow,float breadth, float peak){
    vec2 v=end-start;
    vec2 q=acRotate(p-start,v);
    float t=q.x/length(v);
    float envelope=smoothstep(0.,.18,t)*(1.-smoothstep(.83,1.,t));
    float d=q.y-4.*bow*t*(1.-t);
    float w=breadth*(.29+.93*clamp(t,0.,1.));
    return envelope*(.33+.73*acBand(t-peak,.076))*
           (.51*acBand(d,w)+.34*acBand(d,w*.67)+.15*acBand(d,2.*w));
}
float dewLines(float v,vec2 p,int row){
    int end=last(row);
    for(int i=row+1;i<end;i+=2){
        vec4 a=param(i),b=param(i+1);
        v+=a.x*acBlade(p,a.yz,vec2(a.w,b.x),b.y,b.z,b.w);
    }
    return v;
}
vec3 accountGlints(vec2 p,vec3 bg,vec3 light){
    if(p.y>802. && p.x<401.){
       float gleam=.39*acG(acRotate(p-vec2(51.6,985.5),vec2(1.,.36)),vec2(1.82,.74))
                  +.38*acG(acRotate(p-vec2(64.7,834.6),vec2(.31,1.)),vec2(3.77,.98))
                  +.25*acG(acRotate(p-vec2(384.35,850.1),vec2(.65,.77)),vec2(6.7,1.17))
                  +.19*acG(acRotate(p-vec2(385.2,850.),vec2(.52,.76)),vec2(4.1,2.26));
       float lit=clamp((p.x-352.)*.78-(p.y-890.)+.55,0.,1.);
       gleam+=.56*acG(acRotate(p-vec2(355.,890.),vec2(1.,.79)),vec2(7.8,3.9))*(.39+.61*lit);
       bg=mix(bg,light,gleam);
    }
    if(p.y>810. && p.x<363. && p.y<920.){
        float flecks=acG(acRotate(p-vec2(92.2,874.2),vec2(.812,.68)),vec2(9.2,1.26))*.21
             +acG(acRotate(p-vec2(101.3,881.2),vec2(.5,.72)),vec2(6.,2.12))*.25
             +.27*acG(p-vec2(86.3,868.6),1.13);
        bg=mix(bg,light,flecks);
        bg-=vec3(.073,.038,.003)*acG(p-vec2(140.,872.),vec2(14.2,11.7));
        bg-=vec3(.071,.054,.014)*acG(acRotate(p-vec2(299.,857.),vec2(.45,1.)),vec2(21.,5.1));
        bg+=vec3(.064,.048,.002)*acG(acRotate(p-vec2(260.,842.),vec2(.73,1.)),vec2(17.,3.3));
        bg+=vec3(.05,.021,.009)*acG(p-vec2(54.,879.),vec2(11.6,10.8));
        bg+=vec3(.079,.072,.073)*acG(p-vec2(342.,883.),vec2(7.9,6.3));
    }
    if(p.y>824. && p.y<895. && p.x<389.){
        vec3 leaf=vec3(.54,.72,.086);
        float mask=smoothstep(828.,836.,p.y)*(1.-smoothstep(882.,887.,p.y));
        float lightPatch=.095*acG(p-vec2(251.,854.),vec2(41.,24.));
        bg=mix(bg,vec3(.84,.91,.59),mask*lightPatch);
        float lines=.46*acBlade(p,vec2(61.733,826.394),vec2(79.015,913.124),-2.4002,3.3277,0.6647)
                   +.44*acBlade(p,vec2(141.080,811.767),vec2(159.246,917.220),4.5690,3.9924,0.4777)
                   +.41*acBlade(p,vec2(222.755,827.127),vec2(235.260,902.587),-6.4859,2.7099,0.8142)
                   +.52*acBlade(p,vec2(303.278,799.500),vec2(323.030,893.537),-1.4923,4.5576,0.2200);
        bg=mix(bg,leaf,mask*lines);
        float gleam=.15*acBlade(p,vec2(176.036,889.962),vec2(230.906,860.255),-4.9305,2.3963,0.8378)
                   +.25*acBlade(p,vec2(203.536,840.918),vec2(232.651,872.483),-0.7900,0.6651,0.8339)
                   +.12*acBlade(p,vec2(240.000,836.500),vec2(282.525,868.500),-4.2761,1.8649,0.5756);
        bg=mix(bg,light,mask*gleam);
    }
    return bg;
}
vec3 acDew(vec2 p,vec3 bg){
    vec3 light=vec3(.99,1.,.949);
    if (p.x<420. && p.y>763.){
        float v=0.;
        if(p.y>930.){
            v=dewLines(v,p,T_Dew);
        } else {
            v+=.51*acBlade(p,vec2(-13.668,778.180),vec2(30.472,812.419),-2.3423,0.7571,0.7751);
            v+=.33*acG(acRotate(p-vec2(18.4,804.1),vec2(.22,1.)),vec2(2.1,1.02));
            v+=.26*acG(p-vec2(18.4,804.13),.93);
            v+=.16*acG(acRotate(p-vec2(10.4,801.1),vec2(-.34,1.)),vec2(3.7,.61));
            v+=.28*acG(p-vec2(1.4,787.36),2.67);
            v=dewLines(v,p,T_Dew2);
            v+=.46*acG(p-vec2(354.,896.),4.);
        }
        bg=mix(bg,light,min(.82,v));
    }
    bg=accountGlints(p,bg,light);
    if(p.x>1290. && p.x<1360. && p.y>831. && p.y<896.){
        bg=mix(bg,light,.25*acG(acRotate(p-vec2(1326.,862.),vec2(.77,-.64)),vec2(6.4,2.2)));
    }
    if(p.x>1482. && p.y>841.){
        vec3 blade=vec3(.54,.76,.05);
        float glow=.85*acBlade(p,vec2(1482.740,854.642),vec2(1533.533,920.788),-5.8053,3.6644,0.3497);
        bg=mix(bg,blade,min(.95,glow));
    }
    if (p.x>1340. && p.y>918.){
        float v=.45*acBlade(p,vec2(1389.689,1010.500),vec2(1474.000,973.261),-3.7013,2.7824,0.5116)
               +.09*acBlade(p,vec2(1402.000,988.158),vec2(1474.000,1005.500),-12.3579,4.3742,0.6541);
        bg=mix(bg,light,v);
    }
    return bg;
}

#endif
#ifndef LIVE
// Light bending along a spherical meniscus. Each record describes one
// reflection by radius, width, direction, angular spread and light levels.
// The same optics apply to every sphere, scaled by its own two radii.
vec3 sphereRim(vec3 c,vec2 u,int index){
    vec2 range=param(T_SphereArcs+1+index).xy;
    int end=T_SphereCaustics+1+2*int(range.y);
    float r=length(u);
    vec2 direction=u/max(r,1.e-5);
    vec3 energy=vec3(0.);
    for(int i=T_SphereCaustics+1+2*int(range.x);i<end;i+=2){
        vec4 beam=param(i),source=param(i+1);
        float spread=(dot(direction,beam.zw)-1.)*source.x;
        energy+=source.yzw*exp(spread-.5*sq((r-beam.x)/beam.y));
    }
    energy*=ramp(1.14,1.04,r);
    c+=max(energy.x,0.)*(1.-c)+min(energy.x,0.)*c;
    return c+energy.y*vec3(1.,.285,-.24)+energy.z*vec3(.08,.31,1.);
}
// These small lenses share the same angular glare as the spheres.
vec3 jewelRim(vec2 p,vec3 c,vec4 lens,int row,int index){
    lens+=param(row+1);
    vec2 u=(p-lens.xy)/lens.zw;
    if(dot(u,u)>1.30)return c;
    return sphereRim(c,u,int(param(T_Bubbles).z)+index);
}
vec3 jewelReflections(vec2 p,vec3 c){
    if(p.x>1399. && p.y<93.)return jewelRim(p,c,vec4(1435.39,63.17,22.72,21.64),T_Gear,0);
    if(p.x>1399. && p.y>772.)return jewelRim(p,c,vec4(1421.12,793.35,18.13,17.63),T_Down,1);
    if(p.x<124. && p.y>898.)return jewelRim(p,c,vec4(87.02,936.34,30.65,30.63),T_Profile,2);
    if(p.x<330. && p.y<276.)return jewelRim(p,c,vec4(309.52,257.61,13.83,13.48),T_Dot,3);
    return c;
}
#endif
vec3 sphereAt(vec3 bg,vec2 p,int i){
    vec4 h=param(i);
    vec4 a=param(i+1),b=param(i+2),c=param(i+3),d=param(i+4),e=param(i+5);
    vec3 sphere=acBubble((i-T_Bubbles-1)/6,bg,p,h.xy,h.zw,a.x,a.y,a.z,a.w,b.x,b.y,
             vec3(b.zw,c.x),c.y,c.z,vec2(c.w,d.x),d.yz,vec2(d.w,e.x),e.yz);
#ifndef LIVE
    sphere=sphereRim(sphere,(p-h.xy)/h.zw,(i-T_Bubbles-1)/6);
    // The pinhead bubble carries a soft image of the sky with only
    // two distinct reflections. Its main glint is in rightGlints().
    if(h.z<5.){
        vec2 d=p-h.xy;
        float left=acG(acRotate(d-vec2(-2.45,-2.62),vec2(1.,-.9)),vec2(.94,.46));
        float foot=acG(acRotate(d-vec2(-1.7,3.13),vec2(1.,.61)),vec2(.98,.53));
        sphere=mix(bg,sphere,.275);
        sphere=shine(sphere,.17*left+.096*foot);
        sphere=shine(sphere,.45*acG(d-vec2(.94,-2.69),vec2(.57,.65)));
    }
    if(h.z>17.){
        sphere=shine(sphere,.32*acG(acRotate(p-vec2(1517.,354.48),vec2(1.,-.2)),vec2(.77,.46)));
        sphere=shine(sphere,.53*acG(acRotate(p-vec2(1503.65,359.4),vec2(1.,-.68)),vec2(1.03,.64)));
        sphere=shine(sphere,.22*acG(p-vec2(1520.11,364.6),vec2(.8,1.26)));
    }
#endif
    return sphere;
}
vec3 leftGlints(vec2 p,vec3 bg,vec3 ivory){
    if(p.x<390.){
        if(p.y<550. && p.y>420.){
            vec2 d=p-vec2(326.25,490.);
            vec2 u=acRotate(d,vec2(1.,-.38));
            float glow=.98*acG(u,1.31)+.19*acG(u,4.2)+.072*acG(u,vec2(20.,.49))+
                       .097*acG(u,vec2(.61,8.5))+.094*acG(acRotate(d,vec2(.97,.46)),vec2(9.,.5));
            bg=mix(bg,vec3(1.,.99,1.),min(.995,glow));
        } else if(p.y>680. && p.y<740.){
            float r=length(p-vec2(299.,705.));
            bg=mix(bg,ivory,.068*(1.-smoothstep(21.,24.,r))+.021*acBand(r-22.,.88));
            bg=mix(bg,ivory,.84*acGlint(p-vec2(213.33,735.54),1.14,vec2(1.,.49)));
        } else if(p.y>799. && p.y<898.){
            bg=mix(bg,ivory,min(.985,1.08*acGlint(p-vec2(138.7,813.9),1.10,vec2(.89,.74))));
            bg=mix(bg,ivory,.44*acGlint(p-vec2(81.25,825.),1.41,vec2(.30,1.)));
            bg=mix(bg,ivory,.82*acGlint(p-vec2(51.96,881.52),1.23,vec2(.048,1.)));

        } else if(p.y>936.){
            bg=mix(bg,ivory,min(.945,1.04*acGlint(p-vec2(299.45,983.58),1.36,vec2(-.16,-1.))));
            bg=mix(bg,vec3(.96,.95,1.),.51*acGlint(p-vec2(22.4,1010.6),.81,vec2(1.,.84)));
        }
    }
    return bg;
}
vec3 rightGlints(vec2 p,vec3 bg){
    if (p.x > 1360.) {
        if(p.y<250.){

            vec2 d=acRotate(p-vec2(1406.,191.),vec2(1.,.86));
            vec2 e=acRotate(p-vec2(1427.8,213.3),vec2(.94,1.));
            float g=.60*acG(d,vec2(5.3,3.3))+.54*acG(d,vec2(15.,9.6))+
                    .15*acG(e,vec2(16.,2.3))+.44*acG(e,vec2(9.,5.))+.58*acG(e,vec2(3.1,1.7));
            bg=mix(bg,vec3(1.),min(.992,g));
        } else if(p.y<485.){

            float caustic=acBand(length((p-vec2(1510.45,369.06))*vec2(.97,1.))-16.12,.43);
            bg=mix(bg,vec3(.943,.99,1.),.57*caustic*acG(p-vec2(1504.5,383.7),3.61));
            bg=mix(bg,vec3(.936,.973,1.),.46*acG(p-vec2(1500.32,447.14),.87));
            bg=mix(bg,vec3(.85,.968,1.),.084*acG(p-vec2(1500.,449.5),3.82));
#ifdef LIVE
            bg=mix(bg,vec3(1.),1.03*acGlint(p-vec2(1498.62,282.85),.25,vec2(.24,1.)));
            bg=mix(bg,vec3(1.),.94*acGlint(p-vec2(1499.21,321.31),.175,vec2(.33,1.)));
#else
            bg=pinStar(bg,p,p.y<302.?1:2);
#endif
        } else if (p.y>800.){
#ifndef LIVE
            vec2 blade=acRotate(p-vec2(1505.,879.),vec2(.63,.78));
            bg=mix(bg,vec3(.84,.93,.38),.53*acG(blade,vec2(8.4,1.27)));
            vec2 d=p-vec2(1447.,1007.);
            float arc=acBand(length(d)-56.,2.6)*acG(d+vec2(17.,45.),vec2(25.,30.));
            bg=mix(bg,vec3(.91,1.,.48),.16*arc);
#endif
        }
    }
    return bg;
}
#ifndef LIVE
// Tinted light returned at a grazing angle by the outer faces and the
// recessed card. Keep the small radius profiles in each local light pool.
float pool(vec2 p,vec4 bounds){
 vec2 d=min(p-bounds.xy,bounds.zw-p);
 return ramp(0.,3.,min(d.x,d.y));
}
vec3 glassCast(vec2 p,vec3 c){
 vec3 light=vec3(0.);
 if(p.x<57.){
   light=leafSun(p,T_SunRail,pool(p,vec4(12.,253.,44.,814.)));
   light+=leafSun(p,T_SunReturn,pool(p,vec4(15.,809.,57.,1002.)));
 }else if(p.x>384. && p.x<400.){
   light=leafSun(p,T_SunPassage,pool(p,vec4(384.,534.,400.,955.)));
 }else if(p.x>1091. && p.x<1111.){
   light=leafSun(p,T_SunSeam,pool(p,vec4(1091.,84.,1111.,958.)));
 }else if(p.x>1290. && p.x<1460.){
   light=leafSun(p,T_SunGlaze,pool(p,vec4(1381.,176.,1460.,316.)));
   float ring=ramp(19.,25.,length(p-vec2(1421.,793.)));
   light+=leafSun(p,T_SunStem,ring*pool(p,vec4(1290.,789.,1445.,896.)));
 }
 return c+(light.x*vec3(.96,.22,-.24)-light.y*c+light.z*(1.-c))/255.;
}
float groundSpark(vec2 p,int index){
 int i=T_GroundSparks+1+3*index;
 vec4 center=param(i),r=param(i+1),beam=param(i+2);
 vec2 d=p-center.xy;
 if(dot(d,d)>1024.)return 0.;
 vec2 u=acRotate(d/beam.y,vec2(cos(center.z),sin(center.z)));
 float spot=.31*acG(u,r.x)+.38*acG(u,r.y)+.22*acG(u,r.z);
 return center.w*(spot+r.w*acG(u,vec2(9.,.74))+beam.x*acG(u,vec2(.83,8.)));
}
#endif
vec3 lowerGlints(vec2 p,vec3 bg,vec3 ivory){
    if (p.x>=390. && p.x<1360. && p.y>800.) {
        float g=.62*acGlint(p-vec2(441.05,953.34),.86,vec2(1.,-.16))
               +.843*acGlint(p-vec2(841.66,984.76),1.58,vec2(1.,.285))
               +.457*acGlint(p-vec2(834.51,1000.26),1.47,vec2(.08,1.))
               +.80*acGlint(p-vec2(952.04,941.88),.61,vec2(.31,1.))
               +1.12*acGlint(p-vec2(959.12,858.22),.74,vec2(1.,.37))
               +.75*acGlint(p-vec2(1192.42,847.9),.61,vec2(.092,1.))
               +.23*acGlint(p-vec2(791.4,909.5),.68,vec2(.6,1.))
               +.31*acGlint(p-vec2(810.5,920.4),.81,vec2(1.,.16));
        g+=.062*acG(acRotate(p-vec2(841.66,984.76),vec2(1.,.27)),vec2(14.,2.1));
        g+=.051*acG(acRotate(p-vec2(834.51,1000.26),vec2(-.4,1.)),vec2(8.7,1.6));
        vec3 white=mix(ivory,vec3(1.,.991,.965),acG(p-vec2(841.,989.),34.));
        bg=mix(bg,white,min(.994,g));
    }
#ifndef LIVE
    if(p.x>1210. && p.x<1350. && p.y>928.){
       float glint=.24*acBlade(p,vec2(1260.413,1000.000),vec2(1285.000,980.000),0.4000,1.5600,0.3400)
                  +.16*acBlade(p,vec2(1227.182,1004.019),vec2(1258.227,1024.377),-1.1759,2.3556,0.5861);
       bg=mix(bg,ivory,glint);
    }
#endif
    if(p.y>998.){
#ifdef LIVE
       float glints=.76*acGlint(p-vec2(438.4,1013.3),.49,vec2(1.,.56))
                   +.29*acGlint(p-vec2(535.6,1015.1),.58,vec2(.54,.48))
#else
       float glints=groundSpark(p,0)+groundSpark(p,1)
#endif
                   +.46*acGlint(p-vec2(778.6,1012.4),.85,vec2(1.,.43))
                   +.46*acGlint(p-vec2(685.,1006.),.69,vec2(.37,1.));
       bg=mix(bg,ivory,glints);
#ifndef LIVE
       bg=mix(bg,vec3(.4,.64,.71),.175*acG(p-vec2(732.,1015.),vec2(95.,17.)));
       bg=mix(bg,vec3(.92,.99,.16),.55*acG(p-vec2(535.5,1015.),2.5));
#endif
       bg=mix(bg,vec3(.85,.82,1.),.41*acG(acRotate(p-vec2(778.,1012.7),vec2(1.,.54)),vec2(4.4,1.7)));
#ifndef LIVE
       bg=mix(bg,ivory,.22*acBlade(p,vec2(767.244,1002.382),vec2(795.853,1026.949),-2.7572,2.3820,0.2200)
              +.21*acBlade(p,vec2(695.810,989.178),vec2(691.616,1035.179),-0.9688,2.8578,0.6704)
              +.18*acBlade(p,vec2(392.584,994.486),vec2(427.649,1024.520),-1.2870,2.6158,0.4946));
#endif
    }
    return bg;
}
#ifndef LIVE
vec3 wisps(vec2 p,vec3 c,int row){
    vec4 sky=param(row+1);
    vec3 air=sky.rgb+(p.y-sky.a)*param(row+2).rgb;
    vec3 sun=param(row+3).rgb,shade=param(row+4).rgb;
    int end=last(row);
    for(int i=row+5;i<end;i+=2){
        vec4 arc=param(i),tilt=param(i+1);
        vec2 d=p-arc.xy;
        vec2 v=vec2(dot(d,tilt.yx),dot(d,vec2(-tilt.x,tilt.y)))/arc.zw;
        vec3 mist=tilt.z<0.?air:mix(sun,shade,tilt.w);
        c=mix(c,mist,abs(tilt.z)*exp(-.5*dot(v,v)));
    }
    return c;
}
// The curved corner splits the thin reflected line into a pair of highlights.
vec3 splitRim(vec2 p,vec3 c){
    vec2 d=p-vec2(359.,55.);
    float rail=acG(acRotate(d-vec2(.26,2.3),vec2(.09,1.)),vec2(3.19,.77));
    float turn=acG(acRotate(d-vec2(-1.78,-1.3),vec2(-.14,1.)),vec2(2.2,1.38));
    float outer=acG(d-vec2(2.82,.29),vec2(.61,2.18));
    float dark=acG(d-vec2(-.46,-7.54),vec2(1.2,1.81));
    float edge=acG(d-vec2(2.65,-4.75),vec2(.54,1.05));
    c=ink(c,.24*edge+.17*dark);
    return shine(c,.49*rail+.25*turn+.27*outer);
}
// Haze and narrow cloud streaks over the far-right landscape. Let each
// sphere render its own sky and rim at the boundary of the refraction.
vec3 offshore(vec2 p,vec3 c){
 float w=ramp(1485.,1489.,p.x)*ramp(172.,213.,p.y)*ramp(708.,686.,p.y)*
         ramp(1592.,1535.,p.x);
 if(w<=0.)return c;
 int index=p.y<280.?5:p.y<410.?8:9;
 vec4 lens=param(T_Bubbles+1+6*index);
 float r=length((p-lens.xy)/lens.zw);
 w*=ramp(1.14,1.26,r);
 vec3 sky=wisps(p,c,T_Seabank)+lights(vec3(0.),p,T_ShoreSkyLight)/255.;
 return mix(c,sky,w);
}
vec3 sunlitMist(vec2 p,vec3 c){
    if(p.x>338. && p.x<370. && p.y>24. && p.y<78.)return splitRim(p,c);
    if(p.x>1479. && p.y>453. && p.y<698.)
        return mix(c,wisps(p,c,T_SunSpume),ramp(1483.,1489.,p.x));
    if(p.x>150. && p.x<342. && p.y>332. && p.y<572.)
        return wisps(p,c,p.y>440.?T_SunCrest:T_SunVeil);
    return c;
}
// A narrow curved wedge follows the lit rib of the far-right leaf.
vec3 leafFace(vec2 p,vec3 c) {
    vec2 q=p-vec2(1430.,988.068);
    float v=q.y+.37012*q.x-.0035*q.x*q.x;
    float face=2.843+.04035*q.x;
    float t=ramp(-32.,-9.,q.x)*ramp(18.,6.,q.x)*ramp(978.,981.,p.y);
    float border=ramp(face+.929,face-.929,abs(v));
    float sky=t*border*(.02+.33572*gauss(q.x-1.71,10.));
    float shade=gauss(q.x+.45,9.675)*gauss(v+.086,1.895)*ramp(978.,982.,p.y)*ramp(1002.,999.,p.y);
    vec3 grass=c-vec3(.21,.202,.219)*shade;
    return mix(grass,vec3(.85,.924,.901),sky);
}
vec3 farDew(vec2 p,vec3 c){
    if(p.y>1002. && p.x>390. && p.x<1492.)c+=lights(vec3(0.),p,T_FootLight)/255.;
    if(p.x<27. && p.y>740. && p.y<840.)c+=lights(vec3(0.),p,T_ShoreLight)/255.;
    if(p.x>1490. && p.y>736.)c+=lights(vec3(0.),p,T_BankSunLight)/255.;
    if(p.x<356. && p.y>833. && p.y<886.)c+=lights(vec3(0.),p,T_GapSunLight)/255.;
    if(p.x>1390. && p.x<1475. && p.y>978. && p.y<1002.)c=leafFace(p,c);
    return c;
}
// A grass tip in the gap above the account panel. The narrow upper
// lip catches a hard reflection and the broad underside sees diffuse sky.
vec3 crossingTip(vec2 p,vec3 c) {
    vec2 q=p-vec2(92.,872.);
    float distance=q.y-.714*q.x-.0153*q.x*q.x;
    float span=ramp(71.,79.,p.x)*ramp(105.,102.,p.x)*ramp(886.,884.,p.y);
    float shine=gauss(distance-.35,.86)*gauss(q.x-.65,3.05);
    float upper=gauss(distance+1.55,1.36)*gauss(q.x+2.7,9.4);
    float shadow=gauss(distance-1.95,1.1)*gauss(q.x+6.,2.3);
    float rim=gauss(distance-.09,.72)*ramp(96.,101.,p.x);
    vec3 light=vec3(.24,.161,.252)*shine+vec3(.112,.083,.12)*rim;
    return c+span*(light-upper*vec3(.096,.066,.089)-shadow*vec3(.138,.084,.142));
}
vec3 fieldGlints(vec2 p,vec3 c){
    if(p.x>1390. && p.y>641. && p.y<819.)
        c+=lights(vec3(0.),p,T_GleamLight4)/255.;
    if(p.y<800.)return c;
    if(p.x<393.){
        if(p.x<105. && p.x>71. && p.y>855. && p.y<886.)c=crossingTip(p,c);
        if(p.y<945.)c+=lights(vec3(0.),p,T_GleamLight)/255.;
        if(p.y>915.)c+=lights(vec3(0.),p,T_GleamLight2)/255.;
        if(p.y<900. && p.x>110. && p.x<264.)c+=lights(vec3(0.),p,T_BubbleLight2)/255.;
    }
    if(p.x>1484. && p.y>823. && p.y<927.)
        c+=lights(vec3(0.),p,T_BubbleLight)/255.;
    if(p.x>1104. && p.x<1470. && p.y<886.)
        c+=lights(vec3(0.),p,T_GleamLight3)/255.;
    return c;
}
#endif
vec3 suspendedDrops(vec2 p,vec3 bg){
    if(p.x<350. || p.x>1410.){
        int end=last(T_Bubbles);
        for(int i=T_Bubbles+1;i<end;i+=6){
            vec4 h=param(i);
            if(all(lessThan(abs(p-h.xy),h.zw+3.))){
                bg=sphereAt(bg,p,i);
                break;
            }
        }
    }
#ifndef LIVE
    // The two lower left spheres sit in front of three glints and behind
    // this single illuminated blade.
    if(p.x<390. && p.y>799. && p.y<898.){
        vec2 blade=acRotate(p-vec2(231.,866.),vec2(.22,1.));
        bg=mix(bg,vec3(.61,.77,.078),.54*acG(blade,vec2(10.2,1.63)));
    }
#endif
    return bg;
}
#ifndef LIVE
vec3 lensFinish(vec2 p,vec3 bg){
    if(p.y>640.)bg=farDew(p,fieldGlints(p,bg));
    if(p.y>640.)bg=lowSun(p,bg);
    bg=polishedPane(p,clamp(bg,0.,1.));
    if(p.y>500.)bg=sunReturns(p,bg);
    bg=cornerReturns(p,clamp(bg,0.,1.));
    bg=polishedKeys(p,clamp(bg,0.,1.));
    bg=glassCast(p,clamp(bg,0.,1.));
    return bg;
}
#endif
vec3 accents(vec2 p,vec3 bg){
#ifndef LIVE
    bg=offshore(p,sunlitMist(p,acDew(p,bg)));
#endif
    if(p.y<133.) bg=acTop(p,bg);
#ifndef LIVE
    if(p.y<333.)bg=upperFinish(p,bg);
    bg=jewelReflections(p,bg);
#endif
    vec3 ivory=vec3(1.,.991,.94);
    if(p.x<390.)bg=leftGlints(p,bg,ivory);
    bg=suspendedDrops(p,bg);
    if(p.x>1360.)bg=rightGlints(p,bg);
    if(p.y>800.)bg=lowerGlints(p,bg,ivory);
#ifndef LIVE
    bg=lensFinish(p,bg);
#endif
    return clamp(bg,0.,1.);
}
