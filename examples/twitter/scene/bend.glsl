// Cubic B-spline registration of the graded photograph. Each knot holds
// a two-dimensional displacement in artboard units. The blades move before
// the frame, dew, glints and bubbles are drawn. The live path skips this pass.
vec4 cubicSpline(float t){
 float u=1.-t;
 return vec4(u*u*u,4.-6.*t*t+3.*t*t*t,1.+3.*t+3.*t*t-3.*t*t*t,t*t*t)/6.;
}
vec2 wind(vec2 p,int row){
 vec4 field=param(row+1);
 vec2 uv=(p-.5-field.xy)/field.z;
 ivec2 base=ivec2(floor(uv));
 vec4 a=cubicSpline(fract(uv.x)),b=cubicSpline(fract(uv.y));
 vec2 shift=vec2(0.);
 for(int j=0;j<4;j++){
    int first=(base.y+j)*int(field.w)+base.x;
    for(int k=0;k<4;k++){
       int index=first+k;
       vec4 pair=param(row+2+(index>>1));
       shift+=a[k]*b[j]*((index&1)==0?pair.xy:pair.zw);
    }
 }
 return shift;
}
vec2 meadowShift(vec2 p){
 float x=p.x,y=p.y;
 if(x<390. && y>=642.){
    float shore=ramp(642.,681.,y)*ramp(42.,19.,x);
    float bank=ramp(337.,365.,x)*ramp(706.,794.,y);
    float w=max(max(shore,bank),ramp(815.,839.,y))*ramp(390.,377.,x);
    if(w>0.)return w*wind(p,T_WindWest);
 }else if(x>=1458. && y>=660.){
    return ramp(1458.,1490.,x)*ramp(660.,703.,y)*wind(p,T_WindEast);
 }else if(x>=1100. && x<1458. && y>=825.){
    float w=ramp(1100.,1110.,x)*ramp(825.,840.,y)*ramp(1458.,1448.,x);
    return w*wind(p,T_WindBank);
 }else if(x>=390. && x<1100. && y>=996.){
    return ramp(996.,1005.,y)*ramp(390.,410.,x)*ramp(1100.,1085.,x)*wind(p,T_WindLow);
 }
 return vec2(0.);
}
vec3 bentField(vec2 p){
 // Stop the deformation before the small arch of dew at the corner.
 float arch=ramp(1445.,1450.,p.x)*ramp(1497.,1492.,p.x)*ramp(964.,969.,p.y);
 vec2 offset=(1.-arch)*meadowShift(p);
 if(offset==vec2(0.))return texelFetch(uSrc,ivec2(gl_FragCoord.xy),0).rgb;
 return scene(p+offset);
}
