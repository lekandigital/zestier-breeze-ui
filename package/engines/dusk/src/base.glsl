#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUV;
out vec4 frag;
uniform sampler2D uSource,uMain,uWing,uAlbum,uGlyph,uInput;
uniform vec4 uControl;
uniform vec2 uHover;
uniform vec2 uExtent,uCover,uPixel;
uniform vec4 uWingRect;
uniform float uFootprint,uOriginal;
uniform vec2 uRail;
// Geometry is read from the zb- elements, in design units (2 per CSS px at --zb-scale 1).
uniform vec4 uArt;           // cover image rectangle: x, y, width, height
// The viewport, in design units, starts at the top left corner of the window.
vec2 screenUV(vec2 p){return p/uExtent;}
vec2 toDesign(vec2 uv){return uv*uExtent;}
vec3 live(vec2 uv){vec4 t=texture(uSource,uv); return t.rgb*t.a;}
float grain(vec2 p){
 vec3 a=fract(vec3(floor(p).xyx)*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z)-.5;
}
float sdBox(vec2 p,vec2 halfSize,float radius){
 vec2 q=abs(p)-halfSize+radius;
 return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
}
float cover(float d){return clamp(.5-d/uFootprint,0.,1.);}
vec3 frosted(vec2 p){return texture(uMain,screenUV(p)).rgb;}
vec3 wingBlur(vec2 p){return texture(uWing,(p-uWingRect.xy)/uWingRect.zw).rgb;}
vec3 album(vec2 p){return texture(uAlbum,(p-uArt.xy)/uArt.zw).rgb;}
// The background covers the window, centred.
vec2 sourceUV(vec2 p){return (p-.5*uExtent)/uCover+.5;}
// Normal CDF via a short logistic approximation, used for cast and inset
// shadows. Broader shadows also soften the silhouette near the corners.
float pnCdf(float x) {
    x = clamp(x,-4.,4.);
    return 1./(1.+exp2(-x*(2.3019+.1028*x*x)));
}
