uniform vec4 pnBody;   // front pane bounds (also declared in panels.glsl)
// Transport controls. All coordinates follow the design grid. Glass channels
// below are sRGB light levels in 0–255 units, normalized at composition time.
// From the page: the transport group (.zb-transport) and the round lens button (.zb-icon-button--lens).
uniform vec2 ctCenter;        // centre of the transport group
uniform vec2 ctOuter;         // half size of the transport group (the outer capsule)
uniform vec2 ctMiddle;        // half size of the middle capsule (--zb-dusk-transport-middle)
uniform vec2 ctRadii;         // corner radii of the outer and middle capsules
uniform vec2 ctMic;           // centre of the lens button
uniform vec2 ctSizes;         // radius of the play disc, radius of the lens button
uniform vec2 ctGlyphCenters[6];
uniform float ctHasMic;

// Face and edge swatches at five heights, ordered from crown to foot.
const vec3 ctStops[60] = vec3[60](
    vec3(57,268,265), vec3(60,236,244), vec3(71,187,230), vec3(67,118,182), vec3(4,42,112),
    vec3(229,256,255), vec3(223,252,255), vec3(167,252,248), vec3(140,249,260), vec3(89,169,202),
    vec3(93,253,255), vec3(71,248,253), vec3(49,226,241), vec3(43,185,229), vec3(28,120,186),
    vec3(159,256,254), vec3(114,255,255), vec3(89,254,258), vec3(74,273,258), vec3(51,218,234),
    vec3(69,250,256), vec3(63,250,250), vec3(44,188,238), vec3(38,142,210), vec3(23,105,158),
    vec3(141,257,254), vec3(104,252,258), vec3(75,272,254), vec3(58,251,257), vec3(46,195,234),
    vec3(96,267,253), vec3(82,219,248), vec3(65,166,228), vec3(57,138,187), vec3(40,76,118),
    vec3(193,247,255), vec3(139,266,255), vec3(122,272,252), vec3(100,234,269), vec3(77,173,216),
    vec3(95,170,221), vec3(86,135,158), vec3(58,92,117), vec3(60,83,92), vec3(40,65,77),
    vec3(201,260,253), vec3(152,246,275), vec3(129,199,234), vec3(108,169,199), vec3(82,125,146),
    vec3(253,254,255), vec3(180,255,255), vec3(122,242,252), vec3(94,225,244), vec3(75,192,223),
    vec3(258,255,255), vec3(286,255,255), vec3(241,259,255), vec3(173,252,255), vec3(151,240,247));

uniform float uAccentTurn;   // degrees between --zb-accent and the default accent
vec3 ctTurn(vec3 c){
    if(uAccentTurn==0.)return c;
    // YIQ angles run opposite to CSS hue.
    float a=-radians(uAccentTurn), cs=cos(a), sn=sin(a);
    vec3 yiq=mat3(.299,.596,.211, .587,-.274,-.523, .114,-.322,.312)*c;
    yiq.yz=mat2(cs,sn,-sn,cs)*yiq.yz;
    return mat3(1.,1.,1., .956,-.272,-1.106, .621,-.647,1.703)*yiq;
}
vec3 ctPolish(int i, float y, float depth, vec2 occlusion){
    float v=y<-.7?(y+1.)/.3:y<-.3?1.+(y+.7)/.4:y<0.?2.+(y+.3)/.3:3.+y;
    v=clamp(v,0.,3.9999);
    int j=i*10+int(v);
    float t=fract(v);
    vec3 center=mix(ctStops[j],ctStops[j+1],t);
    vec3 lip=mix(ctStops[j+5],ctStops[j+6],t);
    float g=clamp(depth*.125,0.,1.);
    float softness=i==0?mix(occlusion.x,occlusion.y,.8):occlusion.x;
    float sharpness=i==0?.1:i==4?0.:i==5?.05:.20;
    float blend=mix(softness*2.-1.,mix(g,smoothstep(0.,1.,g),.46),sharpness);
    return clamp(mix(lip,center,blend),vec3(0.),vec3(255.));
}

float ctFeedback(int i){
    float key=float(i+1);
    return (uHover.x==key?1.:0.) - (uHover.y==key?2.1:0.);
}

vec3 ctIcon(vec2 p, vec3 c, int i){
    vec2 q=p-ctGlyphCenters[i];
    if(max(abs(q.x),abs(q.y))>63.)return c;
    float press=uHover.y==float(i+1)?1.:0.;
    q=(q-vec2(0.,press*1.35))*(1.+.058*press);
    float tile=(i==2 && uControl.x<.5)?6.:float(i);
    vec2 uv=clamp(q/128.+.5,.001,.999);
    vec3 map=texture(uGlyph,vec2((uv.x+tile)/7.,uv.y)).rgb;
    float d=(map.r*255.-128.)/16.;
    c*=1.-max(0.,1.15*map.g-.26*map.b-.006);
    if(d < -uFootprint)return c;
    float h=(i==2||i==5)?46.8:31.2;
    float y=q.y/h;
    vec3 col=ctPolish(i,y,d,map.gb);
    if(i==0||i==4)col=mix(ctPolish(4,y,d,map.gb),ctPolish(0,y,d,map.gb),i==0?uControl.y:uControl.z);
    if(i==5)col=mix(ctPolish(4,y,d,map.gb),col,uControl.w);
    col=ctTurn(col);
    col+=vec3(16.,10.,5.)*grain(p+44.);
    return mix(c,col*(1.+.16*ctFeedback(i)),cover(-d));
}

// Continuous corners. Normalize gradient near the lip to keep both bands
// at the same apparent width as they travel around the capsule.
float ctBox(vec2 q,vec2 hs,float radius,float k,float bend){
    vec2 dist=abs(q)-hs;
    float t=abs(dist.x-dist.y)/radius;
    float f=max(0.,1.-k*t);
    float a=.2937, b=3.*a*k-.5;
    float curve=a+t*(b+bend*t);
    float slope=f*f*(f*(b+2.*bend*t)-3.*k*curve);
    return (max(dist.x,dist.y)+radius*f*f*f*curve)/length(vec2(1.+slope,slope));
}
vec3 ctShape(vec2 v){
    return vec3(ctBox(v,ctOuter,ctRadii.x,.847,.1835),
                ctBox(v,ctMiddle,ctRadii.y,.641,-.162),length(v)-ctSizes.x);
}
float ctShadow(float d,float offset,float spread){
    float x=max(0.,d-offset)/spread;
    return exp(-.5*x*x);
}
float ctCast(vec2 q,vec3 d){
    float nearD=min(d.x,min(d.y,d.z));
    float top=1.-.40*pnCdf(-nearD/26.);
    if(q.y<7.75-uFootprint)return top;
    vec2 z=q-vec2(0.,15.);
    float drop=min(sdBox(z,ctOuter+vec2(.02,0.),54.),sdBox(z,ctMiddle,54.));
    drop=min(drop,length(z)-ctSizes.x);
    float closeShade=.23*pnCdf(-drop/5.1);
    float broadShade=.825*pnCdf(-drop/45.)*pnCdf((ctOuter.x+90.32-abs(q.x))/120.);
    return mix(top,(1.-closeShade)*(1.-broadShade),cover(7.75-q.y));
}

// Control glass = a share of the backdrop + the glass's own tint. Only the tint turns with --zb-accent.
vec3 ctFace(int shell, vec2 v, vec3 ambient){
    float x=v.x,u=max(0.,-v.y),b=max(0.,v.y);
    float k; vec3 t;
    if(shell==2){
        k=.70; t=vec3(2.4,18,27)+x*vec3(2,.85,0)+u*vec3(4.6,34.3,50)+b*vec3(10,53,78)-v.x*v.y*vec3(1.75,1.6,3.6);
    }else if(shell==3){
        k=.40; t=vec3(10,25,50.4)+x*vec3(2.5,5.4,9.4)+u*vec3(35.7,93.6,129.6)+b*vec3(28.7,77,103.5)+v.x*v.y*vec3(-.6,-1.1,6.9);
    }else if(shell==1){
        k=.53;
        if(x<0.)t=vec3(5,31.4,47)+x*vec3(3,-3,-4.8)+u*vec3(2,9.2,12.3)+b*vec3(6.8,38.3,53.4)-v.x*v.y*vec3(5.1,3.75,4.25);
        else t=vec3(3.6,27,39.7)+x*vec3(11.4,.3,-3.4)+u*vec3(3.6,3.7,6.35)+b*vec3(9.1,28.7,39.3)-v.x*v.y*vec3(-5.5,1.4,2.2);
    }else{
        k=.60;
        if(x<0.)t=vec3(-20.5,-5.3,7.4)+x*vec3(-30.6,-15,-1.5)+u*vec3(2,6,8)+b*vec3(19,33,42);
        else t=vec3(3,3.8,6.3)+x*vec3(2.4,2.4,-.15)+u*vec3(5.5,5.5,4.3)+b*vec3(9,17,22);
    }
    return k*ambient+ctTurn(t);
}

vec3 ctLens(int shell,vec2 v,float d,vec3 ambient){
    vec3 base=ctFace(shell,v,ambient);
    float light=clamp(.5-.5*v.y,0.,1.);
    vec3 edge=base+light*min(base,255.-base);
    vec3 rim=max(2.*base-255.,vec3(0.));
    return mix(rim,mix(edge,base,cover(d+7.80)),cover(d+3.90));
}

vec3 ctMicrophone(vec2 p, vec3 c){
    vec2 q=p-ctMic;
    float r=mix(1.,.973,step(5.9,uHover.y))*ctSizes.y;
    float d=length(q)-r;
    if(d>120.)return c;
    float contact=length(q-vec2(0.,10.))-r;
    float shadow=length(q-vec2(0.,4.))-r;
    float narrow=pnCdf(-contact/9.8);
    float sideLight=clamp(q.x/96.,-1.,1.);
    float ctCastShade=(.46+.05*sideLight)*pnCdf(-shadow/31.)+.15*pnCdf(-contact/5.);
    float onBody=cover(max(p.x-pnBody.z,pnBody.y-p.y));
    c*=1.-mix(ctCastShade,.25*narrow,onBody);
    if(d>uFootprint)return c;
    vec2 v=q/r;
    vec3 illumination=255.*frosted(p-v*8.);
    vec3 col=ctLens(3,v,d,illumination);
    col*=mix(.67,1.,uControl.w)+.12*ctFeedback(5);
    col=ctIcon(p,col,5);
    return mix(c,col/255.,cover(d));
}

vec3 controls(vec2 p, vec3 scene){
    if(ctHasMic>.5 && p.y<ctMic.y+249.4 && p.x>ctMic.x-242.4 && p.x<ctMic.x+247.6)return ctMicrophone(p,scene);
    vec2 q=p-ctCenter;
    if(abs(q.x)>ctOuter.x+165.32||abs(q.y)>ctSizes.x+152.2)return scene;
    vec3 d=ctShape(q);
    vec3 c=scene*ctCast(q,d);
    if(uHover.y==3.)d.z+=2.8;
    if(min(d.x,min(d.y,d.z))>uFootprint)return c;
    for(int shell=0;shell<3;shell++){
        if(d[shell]>uFootprint)continue;
        int id=shell==2?2:(q.x<0.?shell:4-shell);
        vec2 h=shell==0?ctOuter+vec2(.02,0.):(shell==1?ctMiddle:vec2(ctSizes.x));
        vec2 v=q/h;
        vec3 ambient=255.*frosted(p-v*2.);
        vec3 lens=ctLens(shell,v,d[shell],ambient);
        float contact=shell==2?0.:.12*ctShadow(shell==0?d.y:d.z,0.,8.);
        lens*=1.-contact+.18*ctFeedback(id);
        lens+=grain(p)*1.45;
        c=mix(c,ctIcon(p,lens,id)/255.,cover(d[shell]));
    }
    return c;
}
