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
vec2 screenUV(vec2 p){return (p-vec2(1920.,1080.))/uExtent+.5;}
vec2 toDesign(vec2 uv){return (uv-.5)*uExtent+vec2(1920.,1080.);}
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
vec3 album(vec2 p){return texture(uAlbum,(p-vec2(588.,189.))/vec2(647.,651.)).rgb;}
vec2 sourceUV(vec2 p){return (p-vec2(1920.,1080.))/uCover+.5;}
// The original wallpaper has a 1.95-pixel reconstruction grid. Filter in
// image space so that the artwork remains registered at all aspect ratios.
vec3 photoSample(vec2 pos){
 const vec2 size=vec2(3840.,2160.);
 vec2 uv=(pos+vec2(-.045,.0))/size;
 vec2 dx=vec2(.633,.633)/size;
 vec2 dy=vec2(-dx.x,dx.y);
 vec3 c=.25*(live(uv+dx)+live(uv-dx)+live(uv+dy)+live(uv-dy));
 vec3 n=vec3(grain(pos),grain(pos+271.),grain(pos+651.));
 return c+(n*vec3(4.4,2.3,3.2)+vec3(.1,.04,.13))/255.;
}
vec3 backdrop(vec2 p){
 vec2 uv=sourceUV(p);
 if(uOriginal<.5)return live(uv);
 vec2 pixel=uv*vec2(3840.,2160.)-.5;
 const float spacing=1.95;
 vec2 start=floor((pixel-.45)/spacing)*spacing+.45;
 vec2 t=round(8.*max(vec2(0.),pixel+1.-start-spacing))*.125;
 vec2 xy=start+.5*spacing;
 vec3 a=mix(photoSample(xy),photoSample(xy+vec2(spacing,0)),t.x);
 vec3 b=mix(photoSample(xy+vec2(0,spacing)),photoSample(xy+spacing),t.x);
 return mix(a,b,t.y);
}
// Normal CDF via a short logistic approximation, used for cast and inset
// shadows. Broader shadows also soften the silhouette near the corners.
float pnCdf(float x) {
    x = clamp(x,-4.,4.);
    return 1./(1.+exp2(-x*(2.3019+.1028*x*x)));
}
