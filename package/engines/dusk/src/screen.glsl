uniform vec3 uRailBox;   // from .zb-progress: left end, centre line, length
uniform vec2 uRailR;     // rail radius, extra radius on hover
vec3 progress(vec2 p,vec3 c){
 if(uRailBox.z<=0.)return c;
 vec2 q=p-uRailBox.xy;
 if(abs(q.y)>47.||q.x< -45.||q.x>uRailBox.z+44.35)return c;
 float r=uRailR.x+uRail.y*uRailR.y;
 float half_=.5*uRailBox.z;
 float d=sdBox(q-vec2(half_,0),vec2(half_,r),r);
 vec3 start=c;
 c*=1.-.30*cover(d-3.92);
 c=mix(c,mix(start,vec3(1.),.102),cover(d));
 float w=uRailBox.z*uRail.x;
 if(w<=0.)return c;
 float fd=sdBox(q-vec2(w*.5,0.),vec2(w*.5,r),min(r,w*.5));
 // Fade the shadow around a rounded cap as its supporting area narrows.
 float fromCap=min(q.x,w-q.x);
 float wrap=1.-.42*(1.-smoothstep(-3.,13.,fromCap));
 float k=max(0.,fd);
 float shadow=max(0.,.56-.0615*k+.00139*k*k);
 c*=1.-wrap*shadow*(1.-smoothstep(10.,14.,k));
 return mix(c,vec3(1.),cover(fd));
}
uniform sampler2D uSurface;
void main(){
 vec2 uv=vec2(vUV.x,1.-vUV.y);
 vec2 p=toDesign(uv);
 vec3 c=texture(uSurface,uv).rgb;
 frag=vec4(controls(p,progress(p,c)),1.);
}
