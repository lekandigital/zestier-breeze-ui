// Zestier Breeze · dusk glass engine.
// Derived from the GPT-6.3 Astra music player (winners/music-player, src/renderer.js), which scored
// 1.25 on the box. The maths is unchanged; geometry now comes from zb- elements and values from tokens.
//
//   import {mount} from './dusk.js'
//   const zb = mount(document.querySelector('.zb-app'), {background: img})
//   await zb.ready
//
// Elements it draws (inside the root):
//   .zb-panel             front glass pane (first one)          optional .zb-well inside = recessed list area
//   .zb-panel--rear       rear glass pane, seen through the front pane's edge; optional .zb-well inside
//   .zb-cover             album sleeve; its <img> is the artwork
//   .zb-progress          playback rail; set --zb-value (0..1) on it
//   .zb-transport         capsule of [data-zb-icon] buttons: shuffle previous play next repeat
//   .zb-icon-button--lens round lens button, [data-zb-icon="mic"]
// Pressed state comes from aria-pressed. A hidden rear pane is not drawn.
// Built from src/ by build.py. Edit the sources, not this file.
(function () {
"use strict"
const SHADERS = {
"backdrop": "// Default backdrop: the live background, sampled directly. A scene may replace this file.\nvec3 backdrop(vec2 p){return live(sourceUV(p));}\n",
"base": "#version 300 es\nprecision highp float;\nprecision highp sampler2D;\nin vec2 vUV;\nout vec4 frag;\nuniform sampler2D uSource,uMain,uWing,uAlbum,uGlyph,uInput;\nuniform vec4 uControl;\nuniform vec2 uHover;\nuniform vec2 uExtent,uCover,uPixel;\nuniform vec4 uWingRect;\nuniform float uFootprint,uOriginal;\nuniform vec2 uRail;\n// Geometry is read from the zb- elements, in design units (2 per CSS px at --zb-scale 1).\nuniform vec4 uArt;           // cover image rectangle: x, y, width, height\n// The viewport, in design units, starts at the top left corner of the window.\nvec2 screenUV(vec2 p){return p/uExtent;}\nvec2 toDesign(vec2 uv){return uv*uExtent;}\nvec3 live(vec2 uv){vec4 t=texture(uSource,uv); return t.rgb*t.a;}\nfloat grain(vec2 p){\n vec3 a=fract(vec3(floor(p).xyx)*vec3(.1031,.1030,.0973));\n a+=dot(a,a.yzx+33.33);\n return fract((a.x+a.y)*a.z)-.5;\n}\nfloat sdBox(vec2 p,vec2 halfSize,float radius){\n vec2 q=abs(p)-halfSize+radius;\n return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;\n}\nfloat cover(float d){return clamp(.5-d/uFootprint,0.,1.);}\nvec3 frosted(vec2 p){return texture(uMain,screenUV(p)).rgb;}\nvec3 wingBlur(vec2 p){return texture(uWing,(p-uWingRect.xy)/uWingRect.zw).rgb;}\nvec3 album(vec2 p){return texture(uAlbum,(p-uArt.xy)/uArt.zw).rgb;}\n// The background covers the window, centred.\nvec2 sourceUV(vec2 p){return (p-.5*uExtent)/uCover+.5;}\n// Normal CDF via a short logistic approximation, used for cast and inset\n// shadows. Broader shadows also soften the silhouette near the corners.\nfloat pnCdf(float x) {\n    x = clamp(x,-4.,4.);\n    return 1./(1.+exp2(-x*(2.3019+.1028*x*x)));\n}\n",
"blur": "uniform vec2 uStep;\nuniform float uSigma;\nvoid main(){\n vec3 sum=texture(uInput,vUV).rgb;\n float total=1.;\n // Pair adjacent Gaussian taps into one linear texture lookup.\n for(int j=1;j<42;j+=2){\n  vec2 f=vec2(j,j+1);\n  vec2 w=exp((-.5/(uSigma*uSigma))*f*f);\n  float weight=w.x+w.y;\n  vec2 d=uStep*(f.x+w.y/weight);\n  sum+=(texture(uInput,vUV+d).rgb+texture(uInput,vUV-d).rgb)*weight;\n  total+=2.*weight;\n }\n frag=vec4(sum/total,1.);\n}\n",
"controls": "uniform vec4 pnBody;   // front pane bounds (also declared in panels.glsl)\n// Transport controls. All coordinates follow the design grid. Glass channels\n// below are sRGB light levels in 0\u2013255 units, normalized at composition time.\n// From the page: the transport group (.zb-transport) and the round lens button (.zb-icon-button--lens).\nuniform vec2 ctCenter;        // centre of the transport group\nuniform vec2 ctOuter;         // half size of the transport group (the outer capsule)\nuniform vec2 ctMiddle;        // half size of the middle capsule (--zb-dusk-transport-middle)\nuniform vec2 ctRadii;         // corner radii of the outer and middle capsules\nuniform vec2 ctMic;           // centre of the lens button\nuniform vec2 ctSizes;         // radius of the play disc, radius of the lens button\nuniform vec2 ctGlyphCenters[6];\nuniform float ctHasMic;\n\n// Face and edge swatches at five heights, ordered from crown to foot.\nconst vec3 ctStops[60] = vec3[60](\n    vec3(57,268,265), vec3(60,236,244), vec3(71,187,230), vec3(67,118,182), vec3(4,42,112),\n    vec3(229,256,255), vec3(223,252,255), vec3(167,252,248), vec3(140,249,260), vec3(89,169,202),\n    vec3(93,253,255), vec3(71,248,253), vec3(49,226,241), vec3(43,185,229), vec3(28,120,186),\n    vec3(159,256,254), vec3(114,255,255), vec3(89,254,258), vec3(74,273,258), vec3(51,218,234),\n    vec3(69,250,256), vec3(63,250,250), vec3(44,188,238), vec3(38,142,210), vec3(23,105,158),\n    vec3(141,257,254), vec3(104,252,258), vec3(75,272,254), vec3(58,251,257), vec3(46,195,234),\n    vec3(96,267,253), vec3(82,219,248), vec3(65,166,228), vec3(57,138,187), vec3(40,76,118),\n    vec3(193,247,255), vec3(139,266,255), vec3(122,272,252), vec3(100,234,269), vec3(77,173,216),\n    vec3(95,170,221), vec3(86,135,158), vec3(58,92,117), vec3(60,83,92), vec3(40,65,77),\n    vec3(201,260,253), vec3(152,246,275), vec3(129,199,234), vec3(108,169,199), vec3(82,125,146),\n    vec3(253,254,255), vec3(180,255,255), vec3(122,242,252), vec3(94,225,244), vec3(75,192,223),\n    vec3(258,255,255), vec3(286,255,255), vec3(241,259,255), vec3(173,252,255), vec3(151,240,247));\n\nuniform float uAccentTurn;   // degrees between --zb-accent and the default accent\nvec3 ctTurn(vec3 c){\n    if(uAccentTurn==0.)return c;\n    // YIQ angles run opposite to CSS hue.\n    float a=-radians(uAccentTurn), cs=cos(a), sn=sin(a);\n    vec3 yiq=mat3(.299,.596,.211, .587,-.274,-.523, .114,-.322,.312)*c;\n    yiq.yz=mat2(cs,sn,-sn,cs)*yiq.yz;\n    return mat3(1.,1.,1., .956,-.272,-1.106, .621,-.647,1.703)*yiq;\n}\nvec3 ctPolish(int i, float y, float depth, vec2 occlusion){\n    float v=y<-.7?(y+1.)/.3:y<-.3?1.+(y+.7)/.4:y<0.?2.+(y+.3)/.3:3.+y;\n    v=clamp(v,0.,3.9999);\n    int j=i*10+int(v);\n    float t=fract(v);\n    vec3 center=mix(ctStops[j],ctStops[j+1],t);\n    vec3 lip=mix(ctStops[j+5],ctStops[j+6],t);\n    float g=clamp(depth*.125,0.,1.);\n    float softness=i==0?mix(occlusion.x,occlusion.y,.8):occlusion.x;\n    float sharpness=i==0?.1:i==4?0.:i==5?.05:.20;\n    float blend=mix(softness*2.-1.,mix(g,smoothstep(0.,1.,g),.46),sharpness);\n    return clamp(mix(lip,center,blend),vec3(0.),vec3(255.));\n}\n\nfloat ctFeedback(int i){\n    float key=float(i+1);\n    return (uHover.x==key?1.:0.) - (uHover.y==key?2.1:0.);\n}\n\nvec3 ctIcon(vec2 p, vec3 c, int i){\n    vec2 q=p-ctGlyphCenters[i];\n    if(max(abs(q.x),abs(q.y))>63.)return c;\n    float press=uHover.y==float(i+1)?1.:0.;\n    q=(q-vec2(0.,press*1.35))*(1.+.058*press);\n    float tile=(i==2 && uControl.x<.5)?6.:float(i);\n    vec2 uv=clamp(q/128.+.5,.001,.999);\n    vec3 map=texture(uGlyph,vec2((uv.x+tile)/7.,uv.y)).rgb;\n    float d=(map.r*255.-128.)/16.;\n    c*=1.-max(0.,1.15*map.g-.26*map.b-.006);\n    if(d < -uFootprint)return c;\n    float h=(i==2||i==5)?46.8:31.2;\n    float y=q.y/h;\n    vec3 col=ctPolish(i,y,d,map.gb);\n    if(i==0||i==4)col=mix(ctPolish(4,y,d,map.gb),ctPolish(0,y,d,map.gb),i==0?uControl.y:uControl.z);\n    if(i==5)col=mix(ctPolish(4,y,d,map.gb),col,uControl.w);\n    col=ctTurn(col);\n    col+=vec3(16.,10.,5.)*grain(p+44.);\n    return mix(c,col*(1.+.16*ctFeedback(i)),cover(-d));\n}\n\n// Continuous corners. Normalize gradient near the lip to keep both bands\n// at the same apparent width as they travel around the capsule.\nfloat ctBox(vec2 q,vec2 hs,float radius,float k,float bend){\n    vec2 dist=abs(q)-hs;\n    float t=abs(dist.x-dist.y)/radius;\n    float f=max(0.,1.-k*t);\n    float a=.2937, b=3.*a*k-.5;\n    float curve=a+t*(b+bend*t);\n    float slope=f*f*(f*(b+2.*bend*t)-3.*k*curve);\n    return (max(dist.x,dist.y)+radius*f*f*f*curve)/length(vec2(1.+slope,slope));\n}\nvec3 ctShape(vec2 v){\n    return vec3(ctBox(v,ctOuter,ctRadii.x,.847,.1835),\n                ctBox(v,ctMiddle,ctRadii.y,.641,-.162),length(v)-ctSizes.x);\n}\nfloat ctShadow(float d,float offset,float spread){\n    float x=max(0.,d-offset)/spread;\n    return exp(-.5*x*x);\n}\nfloat ctCast(vec2 q,vec3 d){\n    float nearD=min(d.x,min(d.y,d.z));\n    float top=1.-.40*pnCdf(-nearD/26.);\n    if(q.y<7.75-uFootprint)return top;\n    vec2 z=q-vec2(0.,15.);\n    float drop=min(sdBox(z,ctOuter+vec2(.02,0.),54.),sdBox(z,ctMiddle,54.));\n    drop=min(drop,length(z)-ctSizes.x);\n    float closeShade=.23*pnCdf(-drop/5.1);\n    float broadShade=.825*pnCdf(-drop/45.)*pnCdf((ctOuter.x+90.32-abs(q.x))/120.);\n    return mix(top,(1.-closeShade)*(1.-broadShade),cover(7.75-q.y));\n}\n\n// Control glass = a share of the backdrop + the glass's own tint. Only the tint turns with --zb-accent.\nvec3 ctFace(int shell, vec2 v, vec3 ambient){\n    float x=v.x,u=max(0.,-v.y),b=max(0.,v.y);\n    float k; vec3 t;\n    if(shell==2){\n        k=.70; t=vec3(2.4,18,27)+x*vec3(2,.85,0)+u*vec3(4.6,34.3,50)+b*vec3(10,53,78)-v.x*v.y*vec3(1.75,1.6,3.6);\n    }else if(shell==3){\n        k=.40; t=vec3(10,25,50.4)+x*vec3(2.5,5.4,9.4)+u*vec3(35.7,93.6,129.6)+b*vec3(28.7,77,103.5)+v.x*v.y*vec3(-.6,-1.1,6.9);\n    }else if(shell==1){\n        k=.53;\n        if(x<0.)t=vec3(5,31.4,47)+x*vec3(3,-3,-4.8)+u*vec3(2,9.2,12.3)+b*vec3(6.8,38.3,53.4)-v.x*v.y*vec3(5.1,3.75,4.25);\n        else t=vec3(3.6,27,39.7)+x*vec3(11.4,.3,-3.4)+u*vec3(3.6,3.7,6.35)+b*vec3(9.1,28.7,39.3)-v.x*v.y*vec3(-5.5,1.4,2.2);\n    }else{\n        k=.60;\n        if(x<0.)t=vec3(-20.5,-5.3,7.4)+x*vec3(-30.6,-15,-1.5)+u*vec3(2,6,8)+b*vec3(19,33,42);\n        else t=vec3(3,3.8,6.3)+x*vec3(2.4,2.4,-.15)+u*vec3(5.5,5.5,4.3)+b*vec3(9,17,22);\n    }\n    return k*ambient+ctTurn(t);\n}\n\nvec3 ctLens(int shell,vec2 v,float d,vec3 ambient){\n    vec3 base=ctFace(shell,v,ambient);\n    float light=clamp(.5-.5*v.y,0.,1.);\n    vec3 edge=base+light*min(base,255.-base);\n    vec3 rim=max(2.*base-255.,vec3(0.));\n    return mix(rim,mix(edge,base,cover(d+7.80)),cover(d+3.90));\n}\n\nvec3 ctMicrophone(vec2 p, vec3 c){\n    vec2 q=p-ctMic;\n    float r=mix(1.,.973,step(5.9,uHover.y))*ctSizes.y;\n    float d=length(q)-r;\n    if(d>120.)return c;\n    float contact=length(q-vec2(0.,10.))-r;\n    float shadow=length(q-vec2(0.,4.))-r;\n    float narrow=pnCdf(-contact/9.8);\n    float sideLight=clamp(q.x/96.,-1.,1.);\n    float ctCastShade=(.46+.05*sideLight)*pnCdf(-shadow/31.)+.15*pnCdf(-contact/5.);\n    float onBody=cover(max(p.x-pnBody.z,pnBody.y-p.y));\n    c*=1.-mix(ctCastShade,.25*narrow,onBody);\n    if(d>uFootprint)return c;\n    vec2 v=q/r;\n    vec3 illumination=255.*frosted(p-v*8.);\n    vec3 col=ctLens(3,v,d,illumination);\n    col*=mix(.67,1.,uControl.w)+.12*ctFeedback(5);\n    col=ctIcon(p,col,5);\n    return mix(c,col/255.,cover(d));\n}\n\nvec3 controls(vec2 p, vec3 scene){\n    if(ctHasMic>.5 && p.y<ctMic.y+249.4 && p.x>ctMic.x-242.4 && p.x<ctMic.x+247.6)return ctMicrophone(p,scene);\n    vec2 q=p-ctCenter;\n    if(abs(q.x)>ctOuter.x+165.32||abs(q.y)>ctSizes.x+152.2)return scene;\n    vec3 d=ctShape(q);\n    vec3 c=scene*ctCast(q,d);\n    if(uHover.y==3.)d.z+=2.8;\n    if(min(d.x,min(d.y,d.z))>uFootprint)return c;\n    for(int shell=0;shell<3;shell++){\n        if(d[shell]>uFootprint)continue;\n        int id=shell==2?2:(q.x<0.?shell:4-shell);\n        vec2 h=shell==0?ctOuter+vec2(.02,0.):(shell==1?ctMiddle:vec2(ctSizes.x));\n        vec2 v=q/h;\n        vec3 ambient=255.*frosted(p-v*2.);\n        vec3 lens=ctLens(shell,v,d[shell],ambient);\n        float contact=shell==2?0.:.12*ctShadow(shell==0?d.y:d.z,0.,8.);\n        lens*=1.-contact+.18*ctFeedback(id);\n        lens+=grain(p)*1.45;\n        c=mix(c,ctIcon(p,lens,id)/255.,cover(d[shell]));\n    }\n    return c;\n}\n",
"panels": "// Continuous glass contours. In 45-degree coordinates the outer shape is\n// a cubic eased into the flat sides. Differentiate it to keep the lip width\n// and antialiasing constant through the bends.\n// Bounds (left, top, right, bottom) come from the page: the front pane (.zb-panel),\n// the rear pane (.zb-panel--rear), their recesses (.zb-well) and the cover (.zb-cover).\nuniform vec4 pnBody, pnWing, pnList, pnLyrics, pnSleeve;\nuniform float pnLip;                 // --zb-dusk-lip\nuniform float uBodyR, uWingR, uSleeveR, uListR;   // corner radii (--zb-radius, well border-radius)\nuniform vec4 uLyricsR;               // rear recess corner radii: top-left, top-right, bottom-right, bottom-left\nuniform float uHasWing, uHasSleeve, uOverlapMirror;\nuniform float uFrontT, uRearT, uRearHaze, uRearSoft;   // transmission of the front and rear panes\nuniform vec4 uShadow;                // soft shadow: strength, sigma, offset, contact strength\nuniform vec2 uContact;               // contact shadow: sigma, offset\nuniform vec3 uTint;                  // --zb-dusk-finish, in 0-255 levels\nuniform vec4 uTintColor;             // --zb-tint\nuniform float uBend;                 // --zb-refraction\n\nvec3 pnCorner(vec2 q, float radius, bool inner) {\n    float t = abs(q.x-q.y) / radius;\n    float k = inner ? .641 : .704;\n    float h = max(0., 1. - k*t);\n    float a = .2937;\n    float b = 3.*a*k - .5;\n    float c = inner ? -.154 : -.116;\n    float f = a + t*(b + c*t);\n    float slope = h*h * (h*(b + 2.*c*t) - 3.*k*f);\n    vec2 grad = vec2(1.+slope, -slope);\n    float d = max(q.x, q.y) + radius * (h*h*h) * f;\n    return vec3(d, q.x > q.y ? grad : grad.yx) / length(grad);\n}\nvec3 pnDist(vec2 p, vec4 bounds, float radius, bool inner) {\n    vec2 u = p - .5*(bounds.xy + bounds.zw);\n    vec2 v = abs(u) - .5*(bounds.zw - bounds.xy);\n    vec3 surface = pnCorner(v, radius, inner);\n    surface.yz *= sign(u);\n    return surface;\n}\nfloat pnShadowDist(vec2 p, vec4 b, float radius, float shift) {\n    vec2 q = p - .5*(b.xy + b.zw) - vec2(0.,shift);\n    return sdBox(q,.5*(b.zw - b.xy),radius);\n}\nfloat pnShadow(vec2 p, vec4 bounds, float radius) {\n    float soft = pnShadowDist(p,bounds,radius+24.,uShadow.z);\n    float contact = pnShadowDist(p,bounds,radius,uContact.y);\n    return (1. - uShadow.x * pnCdf(-soft / uShadow.y))\n         * (1. - uShadow.w * pnCdf(-contact / uContact.x));\n}\nvec3 pnPlate(vec3 base, float d, float light, float thickness) {\n    vec3 burn = max(2.*base-1., vec3(0.));\n    vec3 shine = base + clamp(light,0.,1.) * min(base,1.-base);\n    vec3 trim = mix(burn,shine,cover(d+thickness));\n    return mix(trim,base,cover(d+thickness+pnLip));\n}\n// The highlight moves with the surface normal and with the live background.\n// A displaced sharp sample adds a faint reflection to the narrow bevel.\nvec3 pnFacet(vec2 p, vec3 surface, vec3 base, float light) {\n    float d = -surface.x;\n    if (d < 2. || d > 10.) return base;\n    float angle = clamp((d-pnLip)/pnLip, 0., 1.);\n    vec2 reflected = p + surface.yz * mix(12., -8., angle);\n    vec3 spec = backdrop(reflected);\n    float band = 4.*angle*(1.-angle);\n    return mix(base,spec,.017*light*band);\n}\nvec3 pnGlint(vec3 base, float light) {\n    float strength = 1.-smoothstep(0.,.135,max(base.r,max(base.g,base.b)));\n    return strength * light * vec3(.033,.113,.166);\n}\n// Faint ambient illumination at grazing angles on very dark backgrounds.\n// A deterministic sub-level dither prevents banding across the broad blur.\nvec3 pnFinish(vec2 p,vec3 glass,vec3 transmission,float light) {\n    vec3 ambient = pnGlint(transmission,.22+.31*light);\n    vec3 tint = uTint;\n    float dither = grain(p)*1.02;\n    vec3 c = glass + ambient + (tint+dither)/255.;\n    return mix(c, uTintColor.rgb, uTintColor.a);   // --zb-tint (transparent by default)\n}\nvec3 pnRecess(vec3 base, vec3 surface, float rear) {\n    float d = surface.x;\n    float down = surface.z;\n    float width = pnLip+.125*max(-surface.y,0.);\n    float inset = pnCdf((d+width-4.*down)/9.7);\n    vec3 high = max(base-.5,vec3(0.));\n    vec3 floorLight = (.8*base+.40*rear*high)*(1.-.30*inset);\n    float gain = 1.54+.033*(clamp(-d,0.,width)-2.)+.084*down+.008*surface.y;\n    vec3 lip = base*gain-.49*max(base-.40,vec3(0.))+.38*rear*high;\n    lip += pnGlint(base,.74);\n    return mix(base,mix(lip,floorLight,cover(d+width)),cover(d));\n}\nvec3 pnWall(vec2 p, vec3 base, vec3 outer, float light, float width) {\n    vec3 glass = pnFacet(p,outer,base,light);\n    vec3 rim = pnPlate(glass,outer.x,light,width);\n    float strip = cover(outer.x+width)-cover(outer.x+width+pnLip);\n    return rim+strip*pnGlint(base,.61+1.07*light);\n}\nvec2 pnBend(vec2 p, vec3 outer, vec3 well) {\n    float angle = 1.-smoothstep(3.,14.,abs(outer.x+4.));\n    float groove = 1.-smoothstep(0.,8.,abs(well.x+2.));\n    vec2 bend = uBend*(2.1*angle*outer.yz-1.7*groove*well.yz);\n    // --zb-refraction above 1 adds a wider lens at the rim (the reference bend is only ~2 units deep).\n    float lens = max(uBend-1.,0.)*(1.-smoothstep(0.,110.,-outer.x));\n    return p+bend+36.*lens*outer.yz;\n}\n// The rear glass can also be drawn alone into the front blur pass, so it\n// transmits the correct live image through the right edge of the player.\nvec3 bareWing(vec2 p, vec3 scene) {\n    if (uHasWing < .5) return scene;\n    vec3 outer = pnDist(p,pnWing,uWingR,false);\n    vec3 behind = scene * pnShadow(p,pnWing,uWingR);\n    if (outer.x > 10.) return behind;\n    float light = (pnWing.w-p.y)/(pnWing.w-pnWing.y);\n    vec2 wc = .5*(pnLyrics.xy+pnLyrics.zw);\n    float radius = p.x < wc.x ? (p.y < wc.y ? uLyricsR.x : uLyricsR.w) : (p.y < wc.y ? uLyricsR.y : uLyricsR.z);\n    vec3 well = pnDist(p,pnLyrics,radius,true);\n    // Beneath the front plate, part of the light crosses only one\n    // frosted surface. Feed a mix of sharp and diffuse into its blur.\n    float overlap = 1.-smoothstep(pnBody.z-7.,pnBody.z,p.x);\n    vec3 frost = wingBlur(pnBend(p,outer,well));\n    vec3 base = uRearT * mix(frost,scene,uRearHaze*overlap);\n    base -= uRearSoft*max(base-.5,vec3(0.));\n    float width = pnLip+.125*abs(outer.z);\n    vec3 result = pnRecess(pnWall(p,base,outer,light,width),well,1.);\n    return mix(behind,pnFinish(p,result,base,light),cover(outer.x));\n}\nvec3 pnFront(vec2 p, vec3 scene, vec3 outer) {\n    vec3 behind = scene * pnShadow(p,pnBody,uBodyR);\n    if (outer.x > 10.) return behind;\n    float light = (pnBody.w-p.y)/(pnBody.w-pnBody.y);\n    vec3 well = pnDist(p,pnList,uListR,true);\n    vec3 base = uFrontT * frosted(pnBend(p,outer,well));\n    vec3 result = pnRecess(pnWall(p,base,outer,light,pnLip),well,0.);\n    return mix(behind,pnFinish(p,result,base,light),cover(outer.x));\n}\nfloat pnSleeveShadow(vec2 p, float bodyDist) {\n    float soft = pnShadowDist(p,pnSleeve,uSleeveR+24.,10.9);\n    float narrow = pnShadowDist(p,pnSleeve,uSleeveR,4.3);\n    float castFactor = (1.-.627*pnCdf(-soft/43.1)) * (1.-.33*pnCdf(-narrow/10.18));\n    float tight = pnShadowDist(p,pnSleeve,uSleeveR,10.);\n    float contact = 1.-.255*pnCdf(-tight/11.5);\n    return mix(castFactor,contact,cover(bodyDist));\n}\n// Extend the clean photo along the curved normals into its glass rim.\n// Do not sample the unused square corners of the source.\nvec3 pnPhotoEdge(vec2 p,vec2 n,float span) {\n    vec2 tangent = vec2(-n.y,n.x);\n    float side = max(n.x,0.);\n    vec2 uv = p + span*(.21*tangent - n*(1. + .10*side));\n    vec2 bend = -.59*n*side;\n    vec2 spread = tangent*(.24+.35*side);\n    vec3 center = album(uv);\n    vec3 left = album(uv+span*(bend-spread));\n    vec3 right = album(uv+span*(bend+spread));\n    vec3 c = (left + center + right)/3.;\n    c += .10*n.x*(c-dot(c,vec3(.333)));\n    return c+.044*max(-n.x,0.)*min(c,1.-c);\n}\nvec3 pnArt(vec2 p,vec3 edge) {\n    vec2 n = edge.yz;\n    float d = edge.x;\n    if (d < -8.) return album(p);\n    float drop = max(0.,n.y);\n    float margin = 8.125 + .75*max(-n.x,0.) + .75*max(-n.y,0.) - 2.9*drop;\n    vec3 base = pnPhotoEdge(p,n,max(d+margin,0.));\n    float rough = 1.-smoothstep(.75,1.,dot(base,vec3(.333)));\n    base += grain(p)*.046*rough;\n    float light = (pnSleeve.w - p.y)/(pnSleeve.w-pnSleeve.y);\n    vec3 trim = pnPlate(base,d,light,pnLip);\n    return mix(trim,album(p),cover(d+8.35-3.95*drop));\n}\nvec3 panels(vec2 p, vec3 scene) {\n    vec3 outer = pnDist(p,pnBody,uBodyR,false);\n    vec3 back = bareWing(p,scene);\n    vec3 panel = pnFront(p,back,outer);\n    if (uHasSleeve < .5 || p.x > pnSleeve.z+157.375 || p.y > pnSleeve.w+156.375) return panel;\n    vec3 edge = pnDist(p,pnSleeve,uSleeveR,false);\n    vec3 below = panel * pnSleeveShadow(p,outer.x);\n    if (edge.x > 10.) return below;\n    return mix(below,pnArt(p,edge),cover(edge.x));\n}\n",
"reduce": "uniform vec4 uRegion;\nuniform vec2 uSampleSize;\nuniform float uRear;\nvec3 sampleBlock(vec2 p){\n vec3 avg=vec3(0.);\n for(int i=0;i<16;i++){\n  vec2 delta=vec2(i%4,i/4)*.25-.375;\n  avg+=live(sourceUV(p+delta*uSampleSize));\n }\n return avg*.0625;\n}\nvoid main(){\n vec2 p=uRegion.xy+vUV*uRegion.zw;\n // With a rear pane showing, the front pane's frost mirrors at its own right edge.\n if(uRear>.5 && uHasWing>.5 && uOverlapMirror>.5 && p.x>pnBody.z)p.x=2.*pnBody.z-p.x;\n vec3 c=sampleBlock(p);\n if(uRear>.5&&uHasWing>.5)c=bareWing(p,c);\n frag=vec4(c,1.);\n}\n",
"screen": "uniform vec3 uRailBox;   // from .zb-progress: left end, centre line, length\nuniform vec2 uRailR;     // rail radius, extra radius on hover\nvec3 progress(vec2 p,vec3 c){\n if(uRailBox.z<=0.)return c;\n vec2 q=p-uRailBox.xy;\n if(abs(q.y)>47.||q.x< -45.||q.x>uRailBox.z+44.35)return c;\n float r=uRailR.x+uRail.y*uRailR.y;\n float half_=.5*uRailBox.z;\n float d=sdBox(q-vec2(half_,0),vec2(half_,r),r);\n vec3 start=c;\n c*=1.-.30*cover(d-3.92);\n c=mix(c,mix(start,vec3(1.),.102),cover(d));\n float w=uRailBox.z*uRail.x;\n if(w<=0.)return c;\n float fd=sdBox(q-vec2(w*.5,0.),vec2(w*.5,r),min(r,w*.5));\n // Fade the shadow around a rounded cap as its supporting area narrows.\n float fromCap=min(q.x,w-q.x);\n float wrap=1.-.42*(1.-smoothstep(-3.,13.,fromCap));\n float k=max(0.,fd);\n float shadow=max(0.,.56-.0615*k+.00139*k*k);\n c*=1.-wrap*shadow*(1.-smoothstep(10.,14.,k));\n return mix(c,vec3(1.),cover(fd));\n}\nuniform sampler2D uSurface;\nvoid main(){\n vec2 uv=vec2(vUV.x,1.-vUV.y);\n vec2 p=toDesign(uv);\n vec3 c=texture(uSurface,uv).rgb;\n frag=vec4(controls(p,progress(p,c)),1.);\n}\n",
"surface": "// Cache the stationary glass separately from the playback controls.\nuniform vec4 uGlassBounds;   // union of every pane and its shadow\nvoid main(){\n vec2 p=toDesign(vUV);\n vec3 c=backdrop(p);\n if(p.x>uGlassBounds.x&&p.x<uGlassBounds.z&&p.y>uGlassBounds.y&&p.y<uGlassBounds.w)c=panels(p,c);\n frag=vec4(c,1.);\n}\n",
"vertex": "#version 300 es\nout vec2 vUV;\nvoid main(){\n vUV=vec2((gl_VertexID<<1)&2,gl_VertexID&2);\n gl_Position=vec4(2.*vUV-1.,0.,1.);\n}\n"
}
const GLYPHS = new URL('glyphs.png', document.currentScript && document.currentScript.src || location.href).href
const ICONS = ['shuffle', 'previous', 'play', 'next', 'repeat', 'mic']
// Glyph centres relative to the transport centre, in design units (2 per CSS px at --zb-scale 1),
// measured by the winner. The microphone glyph sits slightly off its lens centre.
const GLYPH_OFFSETS = [-386.5, -214.5, -.5, 206.5, 386.5]
const MIC_GLYPH = [-.4, .4]
const DEFAULT_ACCENT = '#31e2f1'   // the default --zb-accent; other accents turn the cyan glass by their hue difference

function num(style, name, fallback) {
  const v = parseFloat(style.getPropertyValue(name))
  return Number.isFinite(v) ? v : fallback
}
function list(style, name, fallback) {
  const v = style.getPropertyValue(name).trim()
  if (!v) return fallback
  const out = v.split(/[\s,]+/).map(parseFloat)
  return out.every(Number.isFinite) ? out : fallback
}
function colour(style, name) {
  const v = style.getPropertyValue(name).trim()
  if (!v) return null
  const ctx = colour.ctx ||= document.createElement('canvas').getContext('2d', {willReadFrequently: true})
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = '#0000'
  ctx.fillStyle = v
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255, a / 255]
}
function hue([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  if (!d) return 0
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return (h * 60 + 360) % 360
}
function radii(style) {
  return ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius']
    .map(k => parseFloat(style.getPropertyValue(k)) || 0)
}
function visible(el) {
  return !!el && (el.checkVisibility ? el.checkVisibility({visibilityProperty: true}) : el.offsetParent !== null)
}
function loadImage(src) {
  const img = new Image()
  img.decoding = 'async'
  img.src = src
  return img.decode().then(() => img)
}
function size(img) {
  return img instanceof HTMLVideoElement ? [img.videoWidth, img.videoHeight]
    : img instanceof HTMLImageElement ? [img.naturalWidth, img.naturalHeight] : [img.width, img.height]
}

function mount(root, {engine = true, background = null, scene = null, glyphs = GLYPHS} = {}) {
  const canvas = document.createElement('canvas')
  canvas.className = 'zb-engine'
  canvas.setAttribute('aria-hidden', 'true')
  if (getComputedStyle(root).position === 'static') root.style.position = 'relative'
  root.prepend(canvas)
  const api = {status: 'starting', reason: '', frames: 0}
  const gl = engine && canvas.getContext('webgl2', {alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'})
  if (!gl) return fallback('WebGL 2 is not available.')

  let glyphImg = null
  const glyphLoad = loadImage(glyphs).then(img => { glyphImg = img; if (api.status === 'active' && !lost) { upload(glyph, img); ctrlKey = ''; schedule() } },
    () => { api.reason = 'Glyph atlas unavailable.' })
  let targets = {}, passes, source, sourceTex, art, artImg, glyph, fp16, sourceWidth, sourceHeight
  let lastTurn = 0, lost = false, geomKey = '', ctrlKey = '', blurDirty = true, refresh = false, raf = 0, destroyed = false
  let hover = 0, down = 0, railHover = false, video = null, frameTicket = 0, videoFrame = false
  const sceneGlsl = scene?.glsl || null

  function fallback(reason) {
    api.status = 'css'; api.reason = reason
    root.dataset.zbEngine = 'css'
    canvas.remove()
    api.ready = Promise.resolve(api)
    api.setBackground = async () => {}
    api.invalidate = api.destroy = () => {}
    return api
  }
  function shader(type, code) {
    const obj = gl.createShader(type)
    gl.shaderSource(obj, code); gl.compileShader(obj)
    if (!gl.getShaderParameter(obj, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj))
    return obj
  }
  function makePass(registered, ...names) {
    const prg = gl.createProgram()
    const vs = shader(gl.VERTEX_SHADER, SHADERS.vertex)
    const parts = registered ? ['base',...names].map(n => scene.shaders[n]) : ['base', 'backdrop', ...names].map(n => n === 'backdrop' && sceneGlsl ? sceneGlsl : SHADERS[n])
    const fs = shader(gl.FRAGMENT_SHADER, parts.join('\n'))
    gl.attachShader(prg, vs); gl.attachShader(prg, fs); gl.linkProgram(prg)
    gl.deleteShader(vs); gl.deleteShader(fs)
    if (!gl.getProgramParameter(prg, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prg))
    const loc = {}
    for (let i = 0; i < gl.getProgramParameter(prg, gl.ACTIVE_UNIFORMS); i++) {
      const {name} = gl.getActiveUniform(prg, i)
      loc[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prg, name)
    }
    return function pass(output, uniforms, textures) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, output?.fb || null)
      gl.viewport(0, 0, output?.w || canvas.width, output?.h || canvas.height)
      gl.useProgram(prg)
      for (const [key, val] of Object.entries(uniforms)) {
        if (!loc[key]) continue
        if (typeof val === 'number') gl.uniform1f(loc[key], val)
        else if (val.length > 4) gl.uniform2fv(loc[key], val)   // vec2 arrays
        else gl['uniform' + val.length + 'fv'](loc[key], val)
      }
      let i = 0
      for (const [key, t] of Object.entries(textures)) {
        if (!loc[key]) continue
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t)
        gl.uniform1i(loc[key], i++)
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
  function texture(mirror = false) {
    const t = gl.createTexture(), T = gl.TEXTURE_2D
    gl.bindTexture(T, t)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, k, mirror ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE)
    return t
  }
  function upload(t, img) {
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
  }
  function install(img) {
    const [w, h] = size(img), max = gl.getParameter(gl.MAX_TEXTURE_SIZE)
    if (!w || !h) throw Error('Media has no frame.')
    if (w > max || h > max) throw Error('The dimensions exceed the GPU texture limit.')
    if (lost) throw Error('GPU unavailable.')
    const t = texture()
    try {
      upload(t, img)
      const error = gl.getError()
      if (error !== gl.NO_ERROR) throw Error('Texture upload failed: ' + error)
    } catch (e) { gl.deleteTexture(t); throw e }
    if (sourceTex) gl.deleteTexture(sourceTex)
    sourceTex = t; source = img; sourceWidth = w; sourceHeight = h
    blurDirty = true
  }
  function target(name, w, h, mirror) {
    const old = targets[name]
    if (old && old.w === w && old.h === h) return old
    if (old) { gl.deleteTexture(old.tex); gl.deleteFramebuffer(old.fb) }
    const tex = texture(mirror), fb = gl.createFramebuffer(), T = gl.TEXTURE_2D
    gl.texImage2D(T, 0, fp16 ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, fp16 ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, tex, 0)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete blur buffer')
    blurDirty = true
    return targets[name] = {tex, fb, w, h}
  }
  function filter(a, b, rect, sigma, rear, uniforms, inputs) {
    const dx = rect[2] / a.w, dy = rect[3] / a.h
    passes.reduce(a, {...uniforms, uFootprint: Math.max(dx, dy), uRegion: rect, uSampleSize: [dx, dy], uRear: rear}, inputs)
    passes.blur(b, {uSigma: sigma / dx, uStep: [1 / a.w, 0]}, {uInput: a.tex})
    passes.blur(a, {uSigma: sigma / dy, uStep: [0, 1 / a.h]}, {uInput: b.tex})
  }

  // Everything the shaders need, read from the page.
  function read() {
    const rs = getComputedStyle(root)
    const R = root.getBoundingClientRect()
    const panels = [...root.querySelectorAll('.zb-panel')].filter(visible)
    // Scale and zoom come from the glass itself, so a transformed artboard inside the root works.
    const ref = panels[0] || [...root.querySelectorAll('.zb-cover,.zb-transport,.zb-progress')].find(visible) || root
    const refStyle = ref === root ? rs : getComputedStyle(ref)
    const k = num(refStyle, '--zb-scale', 1) || 1
    const zoom = ref.getBoundingClientRect().width / (parseFloat(refStyle.width) || ref.offsetWidth || 1) || 1
    const U = 2 / (k * zoom)                  // design units per CSS px of the window
    const dpr = window.devicePixelRatio || 1
    const box = el => { const r = el.getBoundingClientRect(); return [(r.left - R.left) * U, (r.top - R.top) * U, (r.right - R.left) * U, (r.bottom - R.top) * U] }
    // Length tokens already include --zb-scale; design units do not (one unit is k/2 CSS px).
    const len = (style, name, fallback) => num(style, name, fallback * k) * 2 / k
    const px = v => v * 2 / k
    const front = panels.find(p => !p.classList.contains('zb-panel--rear'))
    const rear = panels.find(p => p.classList.contains('zb-panel--rear'))
    const frontStyle = front ? getComputedStyle(front) : refStyle
    const u = {}
    u.uFootprint = U / dpr
    u.uExtent = [R.width * U, R.height * U]
    u.size = [R.width, R.height]
    u.pnLip = len(frontStyle, '--zb-dusk-lip', 1.9375)
    u.uBend = num(rs, '--zb-refraction', 1)
    u.uFrontT = num(frontStyle, '--zb-dusk-transmission', .702)
    u.uTint = list(rs, '--zb-dusk-finish', [.38, .03, -.13])
    u.uTintColor = colour(rs, '--zb-tint') || [0, 0, 0, 0]
    u.uShadow = [num(frontStyle, '--zb-dusk-shadow-strength', .57), len(frontStyle, '--zb-dusk-shadow-blur', 22.3),
      len(frontStyle, '--zb-dusk-shadow-drop', 5.25), num(frontStyle, '--zb-dusk-contact-strength', .16)]
    u.uContact = [len(frontStyle, '--zb-dusk-contact-blur', 3.45), len(frontStyle, '--zb-dusk-contact-drop', 6.3)]
    u.uOverlapMirror = num(rs, '--zb-dusk-overlap-mirror', 1)
    u.sigmaFront = len(frontStyle, '--zb-blur', 41)
    const zero = [-1e5, -1e5, -1e5 + 1, -1e5 + 1]
    u.pnBody = front ? box(front) : zero
    u.uBodyR = front ? len(frontStyle, '--zb-radius', 39) : 1
    const listWell = front?.querySelector('.zb-well')
    u.pnList = visible(listWell) ? box(listWell) : zero
    u.uListR = visible(listWell) ? px(radii(getComputedStyle(listWell))[0]) : 1
    u.uHasWing = rear ? 1 : 0
    if (rear) {
      const st = getComputedStyle(rear)
      u.pnWing = box(rear)
      u.uWingR = len(st, '--zb-radius', 39)
      u.uRearT = num(st, '--zb-dusk-rear-transmission', .778)
      u.uRearHaze = num(st, '--zb-dusk-rear-haze', .57)
      u.uRearSoft = num(st, '--zb-dusk-rear-soften', .133)
      u.sigmaRear = len(st, '--zb-blur', 41) * num(st, '--zb-dusk-rear-blur', 87 / 82)
      const pad = len(st, '--zb-dusk-rear-reach', 10)
      u.uWingRect = [u.pnWing[0] - pad, u.pnWing[1], u.pnWing[2] - u.pnWing[0] + pad, u.pnWing[3] - u.pnWing[1]]
      const well = rear.querySelector('.zb-well')
      u.pnLyrics = visible(well) ? box(well) : zero
      u.uLyricsR = visible(well) ? radii(getComputedStyle(well)).map(px) : [1, 1, 1, 1]
    } else {
      u.pnWing = zero; u.uWingR = 1; u.uRearT = u.uRearHaze = u.uRearSoft = 0; u.uWingRect = [0, 0, 1, 1]
      u.pnLyrics = zero; u.uLyricsR = [1, 1, 1, 1]; u.sigmaRear = 0
    }
    const sleeve = [...root.querySelectorAll('.zb-cover')].find(visible)
    const img = sleeve?.querySelector('img')
    u.uHasSleeve = sleeve && img?.complete && img.naturalWidth ? 1 : 0
    if (u.uHasSleeve) {
      u.pnSleeve = box(sleeve)
      u.uSleeveR = len(getComputedStyle(sleeve), '--zb-radius', 39)
      const a = box(img)
      u.uArt = [a[0], a[1], a[2] - a[0], a[3] - a[1]]
      u.artImg = img
    } else { u.pnSleeve = zero; u.uSleeveR = 1; u.uArt = [0, 0, 1, 1] }
    // Bounds of everything the panes and their shadows can touch.
    const shapes = [front && u.pnBody, rear && u.pnWing].filter(Boolean)
    u.uGlassBounds = shapes.length ? [
      Math.min(...shapes.map(s => s[0])) - 335, Math.min(...shapes.map(s => s[1])) - 301,
      Math.max(...shapes.map(s => s[2])) + 195.5, Math.max(...shapes.map(s => s[3])) + 261.25] : [0, 0, 0, 0]
    // Rail
    const rail = [...root.querySelectorAll('.zb-progress')].find(visible)
    if (rail) {
      const b = box(rail), st = getComputedStyle(rail)
      u.uRailBox = [b[0], .5 * (b[1] + b[3]), b[2] - b[0]]
      u.uRailR = [len(st, '--zb-dusk-rail-radius', 3.9), len(st, '--zb-dusk-rail-grow', .725)]
      u.railValue = Math.max(0, Math.min(1, num(st, '--zb-value', 0)))
      u.railActive = railHover || rail.dataset.zbActive === 'true' ? 1 : 0
    } else { u.uRailBox = [0, 0, 0]; u.uRailR = [0, 0]; u.railValue = 0; u.railActive = 0 }
    // Transport and lens
    const transport = [...root.querySelectorAll('.zb-transport')].find(visible)
    const lens = [...root.querySelectorAll('.zb-icon-button--lens')].find(visible)
    const pressed = name => {
      const b = root.querySelector(`[data-zb-icon="${name}"]`)
      return b && b.getAttribute('aria-pressed') === 'true' ? 1 : 0
    }
    if (transport) {
      const b = box(transport), st = getComputedStyle(transport)
      u.ctCenter = [.5 * (b[0] + b[2]), .5 * (b[1] + b[3])]
      u.ctOuter = [.5 * (b[2] - b[0]), .5 * (b[3] - b[1])]
      u.ctMiddle = list(st, '--zb-dusk-transport-middle', [156 * k, 39 * k]).map(px)
      u.ctRadii = list(st, '--zb-dusk-transport-radii', [23.325 * k, 23.44 * k]).map(px)
      u.discR = len(st, '--zb-dusk-transport-disc', 62.4)
    } else { u.ctCenter = [-1e5, -1e5]; u.ctOuter = [1, 1]; u.ctMiddle = [1, 1]; u.ctRadii = [1, 1]; u.discR = 1 }
    if (lens) {
      const b = box(lens)
      u.ctMic = [.5 * (b[0] + b[2]), .5 * (b[1] + b[3])]
      u.micR = .5 * (b[2] - b[0])
      u.ctHasMic = 1
    } else { u.ctMic = [-1e5, -1e5]; u.micR = 1; u.ctHasMic = 0 }
    u.ctSizes = [u.discR, u.micR]
    const g = []
    // Glyphs keep their measured places as the transport and lens change size.
    for (const off of GLYPH_OFFSETS) g.push(u.ctCenter[0] + off * u.ctOuter[0] / 479.68, u.ctCenter[1])
    g.push(u.ctMic[0] + MIC_GLYPH[0] * u.micR / 93.6, u.ctMic[1] + MIC_GLYPH[1] * u.micR / 93.6)
    u.ctGlyphCenters = g
    u.uControl = [pressed('play'), pressed('shuffle'), pressed('repeat'), lens ? pressed('mic') : 1]
    const accent = colour(rs, '--zb-accent')
    const turn = accent && accent[3] > 0 ? ((hue(accent) - hue(colour({getPropertyValue: () => DEFAULT_ACCENT}, '')) + 540) % 360) - 180 : 0
    u.uAccentTurn = Math.abs(turn) < .5 ? 0 : turn
    u.dpr = dpr
    return u
  }

  let specialized, general
  function programs(registered) {
    const pass = (...names) => makePass(registered, ...names)
    return {reduce:pass('panels','reduce'),blur:pass('blur'),surface:pass('panels','surface'),screen:pass('controls','screen')}
  }
  function prepare() {
    gl.disable(gl.DITHER)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    fp16 = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float')
    specialized = null; general = programs(false); passes = general
    art = texture(); artImg = null
    glyph = texture()
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    if (glyphImg) upload(glyph, glyphImg)
    targets = {}
    install(source || background || blank())
  }
  function blank() {
    const c = document.createElement('canvas'); c.width = c.height = 2
    const x = c.getContext('2d'); x.fillStyle = '#0b1b22'; x.fillRect(0, 0, 2, 2)
    return c
  }

  function draw() {
    raf = 0
    if (lost || destroyed) return
    const u = read()
    const dpr = u.dpr, w = Math.round(u.size[0] * dpr), h = Math.round(u.size[1] * dpr)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; blurDirty = true }
    if (u.uAccentTurn !== lastTurn) {
      lastTurn = u.uAccentTurn
      if (lastTurn) { root.style.setProperty('--zb-dusk-accent-turn', lastTurn + 'deg'); root.dataset.zbAccentTurn = '' }
      else { root.style.removeProperty('--zb-dusk-accent-turn'); delete root.dataset.zbAccentTurn }
    }
    if (u.artImg && u.artImg !== artImg) { upload(art, u.artImg); artImg = u.artImg; blurDirty = true }
    if (refresh && source) {
      const [sw, sh] = size(source)
      if (sw && sh) { if (sw !== sourceWidth || sh !== sourceHeight) install(source); else upload(sourceTex, source); blurDirty = true }
      refresh = false
    }
    const registered = !!(scene?.shaders && scene.matches(u))
    passes = registered ? (specialized ??= programs(true)) : general
    api.scene = registered
    if (registered) {
      u.uWingRect = [2280,445.75,994.5,1310.5]
      if (Math.abs(u.sigmaRear-87)<.001) u.sigmaRear=87
    }
    const gk = JSON.stringify([registered, u.uExtent, u.pnBody, u.pnWing, u.pnList, u.pnLyrics, u.pnSleeve, u.uArt, u.uBodyR, u.uWingR, u.uListR, u.uLyricsR, u.uSleeveR,
      u.pnLip, u.uBend, u.uFrontT, u.uRearT, u.uRearHaze, u.uRearSoft, u.uShadow, u.uContact, u.uTint, u.uTintColor, u.sigmaFront, u.sigmaRear, u.uHasWing, u.uHasSleeve, u.uOverlapMirror])
    const ck = JSON.stringify([u.uControl, u.railValue, u.railActive, hover, down, u.ctCenter, u.ctOuter, u.ctMic, u.uRailBox, u.uAccentTurn])
    const viewDirty = gk !== geomKey
    if (viewDirty) blurDirty = true
    if (!blurDirty && ck === ctrlKey) return
    geomKey = gk; ctrlKey = ck
    const s = Math.max(u.uExtent[0] / sourceWidth, u.uExtent[1] / sourceHeight)
    const uni = {...u, uCover: [s * sourceWidth, s * sourceHeight], uOriginal: +(!!scene && source === scene.background),
      uRail: [u.railValue, u.railActive], uHover: [hover, down]}
    const wingRect = u.uWingRect, region = registered ? [1920-u.uExtent[0]/2,1080-u.uExtent[1]/2,...u.uExtent] : [0,0,...u.uExtent]
    const a = target('wingA', Math.ceil(wingRect[2] / 8), Math.ceil(wingRect[3] / 8), true)
    const b = target('wingB', Math.ceil(wingRect[2] / 8), Math.ceil(wingRect[3] / 8), true)
    const c = target('mainA', Math.ceil(region[2] / 8), Math.ceil(region[3] / 8), false)
    const d = target('mainB', Math.ceil(region[2] / 8), Math.ceil(region[3] / 8), false)
    const surface = target('surface', w, h, false)
    const tex = {uSource: sourceTex, uWing: a.tex, uMain: c.tex, uAlbum: art, uGlyph: glyph}
    if (blurDirty) {
      if (u.uHasWing) filter(a, b, wingRect, u.sigmaRear, 0, uni, {...tex, uWing: sourceTex, uMain: sourceTex})
      filter(c, d, region, u.sigmaFront, 1, uni, {...tex, uMain: sourceTex})
      passes.surface(surface, uni, tex)
    }
    passes.screen(null, uni, {...tex, uSurface: surface.tex})
    blurDirty = false
    api.frames++
  }
  function schedule() { if (!raf && !destroyed) raf = requestAnimationFrame(draw) }

  // Watch everything that can change the picture.
  const mo = new MutationObserver(schedule)
  mo.observe(root, {attributes: true, childList: true, subtree: true, characterData: false})
  const ro = new ResizeObserver(schedule)
  ro.observe(root)
  addEventListener('resize', schedule)
  root.addEventListener('scroll', schedule, true)
  const iconIndex = el => { const b = el.closest?.('[data-zb-icon]'); return b && root.contains(b) ? ICONS.indexOf(b.dataset.zbIcon) + 1 : 0 }
  root.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') { const i = iconIndex(e.target); if (i !== hover) { hover = i; schedule() } }
    const r = e.target.closest?.('.zb-progress'); if (!!r !== railHover) { railHover = !!r; schedule() } })
  root.addEventListener('pointerleave', () => { hover = 0; railHover = false; schedule() })
  root.addEventListener('pointerdown', e => { if (e.button === 0) { down = iconIndex(e.target); schedule() } })
  root.addEventListener('keydown', e => { if (['Enter', ' '].includes(e.key)) { const i = iconIndex(e.target); if (i) { down = i; schedule() } } })
  for (const kind of ['pointerup', 'pointercancel', 'blur', 'keyup']) addEventListener(kind, () => { if (down) { down = 0; schedule() } })
  document.fonts?.ready.then(schedule)
  function watchVideo() {
    if (video?.requestVideoFrameCallback) frameTicket = video.requestVideoFrameCallback(() => { refresh = true; schedule(); watchVideo() })
    else if (video) { const tick = () => { if (video) { refresh = true; schedule(); requestAnimationFrame(tick) } }; requestAnimationFrame(tick) }
  }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true })
  canvas.addEventListener('webglcontextrestored', () => { lost = false; sourceTex = null; prepare(); geomKey = ''; schedule() })

  try {
    prepare()
  } catch (e) { return fallback(e.message) }
  root.dataset.zbEngine = 'active'
  api.status = 'active'
  api.renderer = (() => { try { return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) } catch { return '' } })()
  api.setBackground = async el => {
    if (video && frameTicket) video.cancelVideoFrameCallback?.(frameTicket)
    video = el instanceof HTMLVideoElement ? el : null
    install(el || background || blank())
    if (video) watchVideo()
    if (el instanceof HTMLCanvasElement) refresh = true
    schedule()
  }
  api.invalidate = (media = false) => { if (media) refresh = true; schedule() }
  api.destroy = () => {
    destroyed = true; mo.disconnect(); ro.disconnect(); cancelAnimationFrame(raf)
    removeEventListener('resize', schedule)
    canvas.remove(); delete root.dataset.zbEngine
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  api.ready = Promise.all([document.fonts?.ready, glyphLoad]).then(() => new Promise(r => requestAnimationFrame(() => { draw(); r(api) })))
  schedule()
  return api
}

const zb = globalThis.ZestierBreeze = globalThis.ZestierBreeze || {}
zb.engines = zb.engines || {}
zb.engines.dusk = {mount, SHADERS}
})()
