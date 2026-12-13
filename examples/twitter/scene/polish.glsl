#ifndef LIVE
// The top reflection and the fainter image in the bottom of each bevel
// follow its contour. Position and spread are in arc length and inward
// distance. For closed lenses use the shortest angular displacement.
vec3 polishRay(vec3 c, float along, float depth, vec2 span, vec3 tone, float fade, float period) {
    vec3 rays=vec3(0.);
    int end=T_EdgeRays+1+2*int(span.y);
    for(int i=T_EdgeRays+1+2*int(span.x);i<end;i+=2){
        vec4 focus=param(i),coat=param(i+1);
        float offset=along-focus.x;
        if(period>0.)offset-=period*round(offset/max(period,1.));
        float u=offset/focus.z;
        float v=(depth-focus.y-coat.x*u)/focus.w;
        rays+=coat.yzw*exp(-.5*(u*u+v*v));
    }
    vec3 reflection=.30*rays.x*(1.-c)-.235*rays.y*c;
    return c+fade*(reflection+(23./255.)*rays.z*tone);
}

// Reflect light on the glass rim, leaving the lens face clear.
vec3 polishLens(vec2 p,vec3 c) {
    if(p.x>330. && p.x<1393.)return c;
    int end=last(T_LensArcs);
    for(int i=T_LensArcs+1;i<end;i+=3){
        vec4 lens=param(i);
        vec2 q=(p-lens.xy)/lens.zw;
        float depth=(1.-length(q))*.5*(lens.z+lens.w);
        if(depth<=-2.4 || depth>=6.45)continue;
        vec4 side=param(i+1);
        if(depth>=side.w+1.8)continue;
        float along=(atan(q.y,q.x+1.e-7)+3.141592654)*.5*(lens.z+lens.w);
        float fade=ramp(-2.4,-1.2,depth)*ramp(side.w+1.8,side.w+.38,depth);
        return polishRay(c,along,depth,side.xy,param(i+2).rgb,fade,side.z);
    }
    return c;
}

vec3 polishTurns(vec2 p,vec3 c) {
    if((p.x>473. && p.x<1019.) || (p.y>350. && p.y<758.))return c;
    int end=last(T_Fillets);
    for(int i=T_Fillets+1;i<end;i+=3){
        vec4 arc=param(i),side=param(i+1);
        vec2 q=(p-arc.xy)*side.xy;
        if(min(q.x,q.y)<-6. || max(q.x,q.y)>arc.z+15.)continue;
        vec2 radial=arc.z-q;
        float depth=arc.z-length(max(radial,vec2(0.)));
        vec4 tint=param(i+2);
        if(depth<=-tint.w || depth>=arc.w+tint.w)continue;
        float quarter=1.570796327*arc.z;
        float along=radial.x<=0.?quarter-radial.x:
                    radial.y<=0.?radial.y:arc.z*atan(radial.y,radial.x);
        float fade=ramp(-15.,-6.,along)*ramp(quarter+15.,quarter+6.,along);
        fade*=ramp(-tint.w,1.52-tint.w,depth)*ramp(arc.w+tint.w,arc.w+tint.w-1.52,depth);
        c=polishRay(c,along,depth,side.zw,tint.rgb,fade,0.);
    }
    return c;
}

// A scrolling row avatar may pass through the very last two pixels
// of the feed. Keep its own rim instead of double-coating the lens.
uniform vec3 uAvatars;
float uncoveredRail(vec2 p) {
    if(p.x<418. || p.x>485. || p.y<994. || p.y>997.3)return 1.;
    vec3 dy=abs(p.y-uAvatars);
    float nearest=min(dy.x,min(dy.y,dy.z));
    float d=length(vec2(p.x-451.71,nearest));
    return 1.-cover(p.y-uFeedInner.y)*ramp(32.2,30.3,d);
}

vec3 polishedPane(vec2 p,vec3 c) {
    if(p.x>473. && p.x<1019. && p.y>286. && p.y<985.)return c;
    c=polishLens(p,polishTurns(p,c));
    int end=last(T_Planar);
    for(int i=T_Planar+1;i<end;i+=2){
        vec4 rail=param(i),side=param(i+1);
        vec2 q=side.y>.5?p.yx:p;
        if(q.x<=rail.x || q.x>=rail.y)continue;
        float depth=(q.y-rail.z)*side.x;
        if(depth<=-2.22 || depth>=rail.w+1.94)continue;
        float fade=ramp(0.,8.,q.x-rail.x)*ramp(0.,8.,rail.y-q.x);
        fade*=ramp(-2.22,-1.22,depth)*ramp(rail.w+1.94,rail.w+.94,depth);
        vec3 tone=mix(vec3(1.,-.3,-.83),vec3(-.4,1.,-.35),ramp(620.,745.,p.y));
        c=polishRay(c,q.x-rail.x,depth,side.zw,tone,fade*uncoveredRail(p),0.);
    }
    return c;
}
#endif
#ifndef LIVE
// Each curved sweep describes the widening face of a leaf or the narrow
// light it returns to a pane. Use the actual pane normal to fade through
// the exposed side of the wall, keeping the sharp specular rim clear.
vec3 returnLight(vec2 p,vec3 c,vec2 span){
    vec4 energy=vec4(0.);
    int end=T_Reflectors+1+3*int(span.y);
    for(int i=T_Reflectors+1+3*int(span.x);i<end;i+=3){
        vec4 ray=param(i),profile=param(i+1);
        vec2 q=p-ray.xy;
        float along=dot(q,ray.zw)/profile.x;
        float width=profile.y*exp(clamp(profile.w*along,-1.85,1.85));
        float v=(dot(q,vec2(-ray.w,ray.z))-profile.z*along*along)/width;
        energy+=param(i+2)*exp(-.5*(along*along+v*v));
    }
    vec3 diffuse=energy.z*(vec3(103.,218.,0.)/255.-c);
    vec3 scatter=energy.w*vec3(-36.,15.,104.)/255.;
    return energy.x*(1.-c)-energy.y*c+diffuse+scatter;
}
float reflectedShoulder(vec2 p,vec4 arc,vec4 side){
    vec2 n=arc.z-(p-arc.xy)*side.xy;
    float d=arc.z-length(max(n,vec2(0.)));
    return side.z>0.?d-arc.w:-d;
}
vec3 cornerReturns(vec2 p,vec3 c){
    if(p.y<783. && (p.x<1424. || p.y>141. || p.y<79.))return c;
    if(p.x>399. && p.x<1059.)return c;
    int end=last(T_LeafReturns);
    vec3 light=vec3(0.);
    for(int i=T_LeafReturns+1;i<end;i+=4){
        vec4 area=param(i);
        vec2 edge=min(p-area.xy,area.zw-p);
        if(min(edge.x,edge.y)<=0.)continue;
        vec4 side=param(i+2),beam=param(i+3);
        float d=reflectedShoulder(p,param(i+1),side);
        float fade=ramp(beam.z,beam.w,d)*ramp(0.,6.,min(edge.x,edge.y));
        if(side.w==9.){
            // At the foot of the frame the small translucent pane above
            // the grass interrupts the upper half of the returning arch.
            float r=reflectedShoulder(p,vec4(1465.42,977.58,19.35,4.23),vec4(-1.,-1.,-1.,0.));
            fade*=ramp(1.55,3.10,r);
        }
        if(fade>0.)light+=fade*returnLight(p,c,beam.xy);
    }
    return c+light;
}
#endif
#ifndef LIVE
// The two static side lights take the contour of the blue lenses.
// A moving selection receives its own lighting in the controls pass.
const vec3 keyTone=vec3(1.,-.3,-.83);

vec3 keyTurn(vec2 p,vec3 c,int index){
    vec4 cap=param(T_KeyArcs+1+2*index);
    vec4 rim=param(T_KeyArcs+2+2*index);
    vec2 q=(p-cap.xy)*vec2(cap.w,1.);
    float d=cap.z-length(vec2(max(0.,q.x),q.y));
    if(q.x<=-15. || d<=-4.48 || d>=rim.x+4.48)return c;
    float a=q.x>0.?cap.z*(1.570796327+atan(q.y,q.x)):(q.y<0.?q.x:rim.y-q.x);
    float weight=ramp(-15.,-6.,q.x)*ramp(-4.48,-2.96,d)*ramp(rim.x+4.48,rim.x+2.96,d);
    return polishRay(c,a,d,rim.zw,keyTone,weight,0.);
}
vec3 polishedKeys(vec2 p,vec3 c) {
    if(p.x<49. || p.x>344.)return c;
    bool home=p.y>116. && p.y<176.;
    if(home && abs(uSelectedY-146.14351)>.001)return c;
    if(!home && (p.y<734. || p.y>806.))return c;
    int start=home?0:2;
    c=keyTurn(p,c,start+(p.x<192.?0:1));
    int index=start+(p.y<(home?146.14351:770.37453)?0:1);
    vec4 rail=param(T_KeyRims+1+2*index),rim=param(T_KeyRims+2+2*index);
    float d=(p.y-rail.z)*rail.w;
    if(p.x<=rail.x || p.x>=rail.y || d<=-2.22 || d>=rim.x+1.94)return c;
    float fade=ramp(0.,8.,p.x-rail.x)*ramp(0.,8.,rail.y-p.x);
    fade*=ramp(-2.22,-1.22,d)*ramp(rim.x+1.94,rim.x+.94,d);
    return polishRay(c,p.x-rail.x,d,rim.zw,keyTone,fade,0.);
}
#endif
