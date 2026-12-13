// Directional lighting on the polished vertical surfaces.
float shaft(float y,float d,float origin,float position,float radius,float span,float slope) {
  float u=(y-origin)/span;
  return exp(-.5*(u*u+sq((d-position-u*slope)/radius)));
}
// Segment rows carry bounds, origin, sign, beam range, two fade profiles
// and the RGB of the two reflected light sources. Both axes share this loop.
vec3 segments(vec2 p,vec3 c,int row,int beams){
  int end=last(row);
  for(int i=row+1;i<end;i+=6){
    vec4 a=param(i);
    if(p.x<=a.x || p.x>=a.y || p.y<=a.z || p.y>=a.w)continue;
    vec4 b=param(i+1),l=param(i+2),k=param(i+3);
    float s=(p.y-b.x)*b.y;
    vec2 energy=vec2(0.);
    int stop=beams+1+2*int(b.w);
    for(int j=beams+1+2*int(b.z);j<stop;j+=2){
      vec4 m=param(j),n=param(j+1);
      energy+=shaft(p.x,s,m.x,m.y,m.z,m.w,n.x)*n.yz;
    }
    float fade=ramp(l.x,l.y,p.x)*ramp(l.z,l.w,p.x)*ramp(k.x,k.y,s)*ramp(k.z,k.w,s);
    c+=fade*(energy.x*param(i+4).rgb+energy.y*param(i+5).rgb);
  }
  return c;
}
vec3 railLight(vec2 p,vec3 c){
  return segments(p.yx,c,T_VerticalEdges,T_VerticalLobes);
}
vec3 grazing(vec2 p,vec3 c){
  return segments(p,c,T_HorizontalEdges,T_HorizontalLobes);
}
