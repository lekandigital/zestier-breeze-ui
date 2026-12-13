// Compact geometry for HTML surfaces. The last stage can bend the existing
// glass at full resolution without reading it back or uploading another map.
uniform int uSheetCount;
uniform vec4 uSheets[8];
uniform float uSheetRadii[8];
uniform bool uHasMenu;

vec3 sheetEdge(vec2 p, vec3 c, vec4 b, float radius) {
  float edge=rr(p,b,radius);
  if(edge>1.5 || edge< -12.)return c;
  vec2 n=normalAt(p,b,radius);
  float shift=9.6*band(edge,-2.,3.25)-3.2*band(edge,-6.,2.);
  vec3 light=scene(p-n*shift);
  float glint=band(edge,-1.7,.63)*(.5-.37*n.y);
  c=mix(c,light,cover(edge)*.79*ramp(-12.,-6.,edge));
  c=ink(c,.16*band(edge,-3.6,1.08)+.13*band(edge,.73,.5));
  return shine(c,glint+.36*band(edge,-4.4,.65));
}
vec3 sheets(vec2 p,vec3 c) {
  for(int i=0;i<uSheetCount;i++){
    bool menu=uHasMenu && i==uSheetCount-1;
    if(!menu && (p.x<uSheetClip.x||p.x>uSheetClip.z||p.y<uSheetClip.y||p.y>uSheetClip.w))continue;
    vec4 b=uSheets[i];
    if(any(lessThan(p,b.xy-2.)) || any(greaterThan(p,b.zw+2.)))continue;
    c=sheetEdge(p,c,b,uSheetRadii[i]);
  }
  return c;
}
