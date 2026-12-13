// Curved finishes on the thickest edges. The ambient term samples the
// already composited interior and exterior along the radial normal.
float arcRay(vec3 basis,float d,vec3 position,float width,vec3 intensity){
 return gauss(d-dot(position,basis),width)*dot(intensity,basis);
}
vec3 arcLight(vec3 c,float energy){
 return c+max(0.,energy)*(1.-c)+min(0.,energy)*c;
}
// Each row carries bounds, radial wall optics, flash and six reflected rays.
float rayAt(int i,vec3 basis,float d){
  vec4 l=param(i);
  return arcRay(basis,d,l.xyz,l.w,param(i+1).xyz);
}
// The sky ribbon behind the right rail crosses two interfaces. Recover
// the unlit sky from the broad wall reflection, then add the narrow beam
// along the projected arc. This pass runs on the original wallpaper only.
vec3 skyRibbon(vec2 p,vec3 c){
  float x=p.x-1500.;
  float d=p.y-(150.509+x*(-.63454+x*(-.00278-.000020*x)));
  float outside=ramp(1485.,1487.,p.x);
  float wall=ramp(1452.,1468.,p.x);
  float arc=length(p-vec2(1304.,-157.))-364.;
  float direct=ramp(.7,-1.,arc)*gauss(arc,13.)*glow(p,vec2(1517.,127.),vec2(66.,52.));
  float through=ramp(3.8,-3.8,d+.1)*gauss(d+.1,14.)*wall;
  c-=mix(through*vec3(.169,.12,.043),direct*vec3(.203,.195,.083),outside);
  float width=mix(1.45,1.328,outside);
  float beam=gauss(d+3.,14.752)*ramp(width,-width,d);
  float light=beam*(1.-.00456*x)*mix(.71484,1.,outside)+.084*gauss(d+2.1,1.41);
  c+=ramp(1460.,1469.,p.x)*light*vec3(.21131,.16282,.03769);
  c+=outside*gauss(d-6.,19.)*vec3(.091,.66,.72)*(-.02965+.000195*x);
  c+=wall*(-.047*glow(p,vec2(1497.,98.),vec2(4.1,3.9))+.01258*glow(p,vec2(1481.,124.),vec2(3.5,46.)));
  return c;
}
vec3 corners(vec2 p){
  vec3 c=scene(p);
  if(p.x>1452. && p.y<228.)
    c=mix(c,skyRibbon(p,c),ramp(69.,88.,p.y)*ramp(228.,196.,p.y)*ramp(1544.,1533.,p.x));
  int end=last(T_Corners);
  for(int i=T_Corners+1;i<end;i+=19){
    vec4 h=param(i),k=param(i+1);
    vec2 offset=p-h.xy;
    if(max(abs(offset.x),abs(offset.y))>=k.z)continue;
    vec2 v=h.z-offset*k.xy;
    float dist=max(.00001,length(v)),d=h.z-dist;
    v/=dist;
    float fade=ramp(-.155,.179,min(v.x,v.y))*ramp(-2.3,-.5,d)*ramp(h.w+2.7,h.w+.45,d);
    if(fade<=0.) continue;
    vec2 n=v*k.xy;
    vec3 sky=.5*(scene(p-(2.65+d)*n)+scene(p-(3.8+d)*n));
    vec3 body=.5*(scene(p+(h.w+2.5-d)*n)+scene(p+(h.w+3.8-d)*n));
    float z=v.x-v.y;
    vec3 basis=vec3(1.,z,z*z);
    vec3 wall=mix(sky,body,clamp(dot(basis,param(i+2).xyz),0.,1.));
    wall+=param(i+3).xyz+z*param(i+4).xyz;
    vec3 base=mix(sky,wall,ramp(-.76923,.76923,d));
    base=mix(base,body,ramp(-.76923,.76923,d-h.w));
    vec4 f=param(i+5);
    float flash=f.x*gauss(d-f.y,f.z)*gauss(z-f.w,param(i+6).x);
    float rays=0.;
    for(int j=i+11;j<i+19;j+=2) rays+=rayAt(j,basis,d);
    base=arcLight(base,rays);
    base=arcLight(arcLight(arcLight(base,rayAt(i+7,basis,d)),rayAt(i+9,basis,d)),flash);
    return mix(c,base,fade);
  }
  return c;
}

// The outer and inner walls collect different glancing reflections. Fade
// the light at the joins between polished rails and rounded corners.
vec3 stripLight(vec2 p,vec3 c,vec4 bounds,int row){
    vec2 edge=min(p-bounds.xy,bounds.zw-p);
    if(any(lessThan(edge,vec2(0.))))return c;
    float fade=ramp(0.,7.,edge.x)*ramp(0.,12.,edge.y);
    return mix(c,lights(c,p,row),fade);
}
vec3 uprightLight(vec2 p,vec3 c){
    if(p.x<328.)return stripLight(p,c,vec4(20.,76.,50.,683.),T_LeftWallLight);
    if(p.x<374.)return stripLight(p,c,vec4(331.,77.,370.,715.),T_NavWallLight);
    if(p.x<425.)return stripLight(p,c,vec4(371.,83.,425.,745.),T_FrameWestLight);
    if(p.x>1070. && p.x<1134.)return stripLight(p,c,vec4(1075.,104.,1134.,772.),T_SeamLight);
    if(p.x>1448.)return stripLight(p,c,vec4(1448.,190.,1492.,699.),T_FrameEastLight);
    return c;
}
// The lower wall is illuminated by both daylight and reflected green
// light. Limit these beams to the narrow band of the glass edge.
vec3 footLight(vec2 p,vec3 c){
    if(p.x<372.){
        if(p.y<856. && (p.x<57. || p.x>331. || p.y>816.))
            return stripLight(p,c,vec4(20.,782.,372.,843.),T_NavFootLight);
        if(p.x<55. || p.x>335. || p.y<901. || p.y>975.)
            return stripLight(p,c,vec4(20.,873.,372.,1000.),T_AccountEdgeLight);
    }else if(p.x<1102.){
        if(p.x<417. || p.x>1067. || p.y>989.)
            c=stripLight(p,c,vec4(385.,928.,1102.,1012.),T_FeedFootLight);
        if(p.x>1067. && p.y>905.){
            float curve=ramp(980.,988.,p.y)*ramp(1089.,1094.,p.x);
            vec3 lit=stripLight(p,c,vec4(1067.,905.,1102.,1014.),T_ToeLight);
            c=mix(c,lit,1.-curve);
        }
        if(p.x>794. && p.x<881. && p.y>984.)
            c=mix(c,lights(c,p,T_EdgeFlashLight),.69);
    }else{
        if(p.x<1128. || p.x>1443. || (p.y>816. && p.y<861.) || p.y>964.)
            c=stripLight(p,c,vec4(1102.,764.,1475.,989.),T_SidebarEdgeLight);
        if(p.x>1473. || p.y>980.)
            c=stripLight(p,c,vec4(1102.,893.,1495.,1015.),T_LowerFrameLight);
    }
    return c;
}
vec3 reflectedEdges(vec2 p){
    vec3 c=uprightLight(p,corners(p));
    if(p.y>764.)return footLight(p,c);
    if(p.y>235. && p.y<287.)c=stripLight(p,c,vec4(393.,235.,1099.,287.),T_FeedGapLight);
    if(p.x>1092. && p.y<165.)c=stripLight(p,c,vec4(1095.,82.,1467.,165.),T_TileRimLight);
    if(p.x>1444. && p.y<215.)c=stripLight(p,c,vec4(1444.,69.,1542.,215.),T_WingLipLight);
    return c;
}
