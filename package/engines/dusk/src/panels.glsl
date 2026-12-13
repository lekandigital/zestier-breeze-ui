// Continuous glass contours. In 45-degree coordinates the outer shape is
// a cubic eased into the flat sides. Differentiate it to keep the lip width
// and antialiasing constant through the bends.
// Bounds (left, top, right, bottom) come from the page: the front pane (.zb-panel),
// the rear pane (.zb-panel--rear), their recesses (.zb-well) and the cover (.zb-cover).
uniform vec4 pnBody, pnWing, pnList, pnLyrics, pnSleeve;
uniform float pnLip;                 // --zb-dusk-lip
uniform float uBodyR, uWingR, uSleeveR, uListR;   // corner radii (--zb-radius, well border-radius)
uniform vec4 uLyricsR;               // rear recess corner radii: top-left, top-right, bottom-right, bottom-left
uniform float uHasWing, uHasSleeve, uOverlapMirror;
uniform float uFrontT, uRearT, uRearHaze, uRearSoft;   // transmission of the front and rear panes
uniform vec4 uShadow;                // soft shadow: strength, sigma, offset, contact strength
uniform vec2 uContact;               // contact shadow: sigma, offset
uniform vec3 uTint;                  // --zb-dusk-finish, in 0-255 levels
uniform vec4 uTintColor;             // --zb-tint
uniform float uBend;                 // --zb-refraction

vec3 pnCorner(vec2 q, float radius, bool inner) {
    float t = abs(q.x-q.y) / radius;
    float k = inner ? .641 : .704;
    float h = max(0., 1. - k*t);
    float a = .2937;
    float b = 3.*a*k - .5;
    float c = inner ? -.154 : -.116;
    float f = a + t*(b + c*t);
    float slope = h*h * (h*(b + 2.*c*t) - 3.*k*f);
    vec2 grad = vec2(1.+slope, -slope);
    float d = max(q.x, q.y) + radius * (h*h*h) * f;
    return vec3(d, q.x > q.y ? grad : grad.yx) / length(grad);
}
vec3 pnDist(vec2 p, vec4 bounds, float radius, bool inner) {
    vec2 u = p - .5*(bounds.xy + bounds.zw);
    vec2 v = abs(u) - .5*(bounds.zw - bounds.xy);
    vec3 surface = pnCorner(v, radius, inner);
    surface.yz *= sign(u);
    return surface;
}
float pnShadowDist(vec2 p, vec4 b, float radius, float shift) {
    vec2 q = p - .5*(b.xy + b.zw) - vec2(0.,shift);
    return sdBox(q,.5*(b.zw - b.xy),radius);
}
float pnShadow(vec2 p, vec4 bounds, float radius) {
    float soft = pnShadowDist(p,bounds,radius+24.,uShadow.z);
    float contact = pnShadowDist(p,bounds,radius,uContact.y);
    return (1. - uShadow.x * pnCdf(-soft / uShadow.y))
         * (1. - uShadow.w * pnCdf(-contact / uContact.x));
}
vec3 pnPlate(vec3 base, float d, float light, float thickness) {
    vec3 burn = max(2.*base-1., vec3(0.));
    vec3 shine = base + clamp(light,0.,1.) * min(base,1.-base);
    vec3 trim = mix(burn,shine,cover(d+thickness));
    return mix(trim,base,cover(d+thickness+pnLip));
}
// The highlight moves with the surface normal and with the live background.
// A displaced sharp sample adds a faint reflection to the narrow bevel.
vec3 pnFacet(vec2 p, vec3 surface, vec3 base, float light) {
    float d = -surface.x;
    if (d < 2. || d > 10.) return base;
    float angle = clamp((d-pnLip)/pnLip, 0., 1.);
    vec2 reflected = p + surface.yz * mix(12., -8., angle);
    vec3 spec = backdrop(reflected);
    float band = 4.*angle*(1.-angle);
    return mix(base,spec,.017*light*band);
}
vec3 pnGlint(vec3 base, float light) {
    float strength = 1.-smoothstep(0.,.135,max(base.r,max(base.g,base.b)));
    return strength * light * vec3(.033,.113,.166);
}
// Faint ambient illumination at grazing angles on very dark backgrounds.
// A deterministic sub-level dither prevents banding across the broad blur.
vec3 pnFinish(vec2 p,vec3 glass,vec3 transmission,float light) {
    vec3 ambient = pnGlint(transmission,.22+.31*light);
    vec3 tint = uTint;
    float dither = grain(p)*1.02;
    vec3 c = glass + ambient + (tint+dither)/255.;
    return mix(c, uTintColor.rgb, uTintColor.a);   // --zb-tint (transparent by default)
}
vec3 pnRecess(vec3 base, vec3 surface, float rear) {
    float d = surface.x;
    float down = surface.z;
    float width = pnLip+.125*max(-surface.y,0.);
    float inset = pnCdf((d+width-4.*down)/9.7);
    vec3 high = max(base-.5,vec3(0.));
    vec3 floorLight = (.8*base+.40*rear*high)*(1.-.30*inset);
    float gain = 1.54+.033*(clamp(-d,0.,width)-2.)+.084*down+.008*surface.y;
    vec3 lip = base*gain-.49*max(base-.40,vec3(0.))+.38*rear*high;
    lip += pnGlint(base,.74);
    return mix(base,mix(lip,floorLight,cover(d+width)),cover(d));
}
vec3 pnWall(vec2 p, vec3 base, vec3 outer, float light, float width) {
    vec3 glass = pnFacet(p,outer,base,light);
    vec3 rim = pnPlate(glass,outer.x,light,width);
    float strip = cover(outer.x+width)-cover(outer.x+width+pnLip);
    return rim+strip*pnGlint(base,.61+1.07*light);
}
vec2 pnBend(vec2 p, vec3 outer, vec3 well) {
    float angle = 1.-smoothstep(3.,14.,abs(outer.x+4.));
    float groove = 1.-smoothstep(0.,8.,abs(well.x+2.));
    vec2 bend = uBend*(2.1*angle*outer.yz-1.7*groove*well.yz);
    // --zb-refraction above 1 adds a wider lens at the rim (the reference bend is only ~2 units deep).
    float lens = max(uBend-1.,0.)*(1.-smoothstep(0.,110.,-outer.x));
    return p+bend+36.*lens*outer.yz;
}
// The rear glass can also be drawn alone into the front blur pass, so it
// transmits the correct live image through the right edge of the player.
vec3 bareWing(vec2 p, vec3 scene) {
    if (uHasWing < .5) return scene;
    vec3 outer = pnDist(p,pnWing,uWingR,false);
    vec3 behind = scene * pnShadow(p,pnWing,uWingR);
    if (outer.x > 10.) return behind;
    float light = (pnWing.w-p.y)/(pnWing.w-pnWing.y);
    vec2 wc = .5*(pnLyrics.xy+pnLyrics.zw);
    float radius = p.x < wc.x ? (p.y < wc.y ? uLyricsR.x : uLyricsR.w) : (p.y < wc.y ? uLyricsR.y : uLyricsR.z);
    vec3 well = pnDist(p,pnLyrics,radius,true);
    // Beneath the front plate, part of the light crosses only one
    // frosted surface. Feed a mix of sharp and diffuse into its blur.
    float overlap = 1.-smoothstep(pnBody.z-7.,pnBody.z,p.x);
    vec3 frost = wingBlur(pnBend(p,outer,well));
    vec3 base = uRearT * mix(frost,scene,uRearHaze*overlap);
    base -= uRearSoft*max(base-.5,vec3(0.));
    float width = pnLip+.125*abs(outer.z);
    vec3 result = pnRecess(pnWall(p,base,outer,light,width),well,1.);
    return mix(behind,pnFinish(p,result,base,light),cover(outer.x));
}
vec3 pnFront(vec2 p, vec3 scene, vec3 outer) {
    vec3 behind = scene * pnShadow(p,pnBody,uBodyR);
    if (outer.x > 10.) return behind;
    float light = (pnBody.w-p.y)/(pnBody.w-pnBody.y);
    vec3 well = pnDist(p,pnList,uListR,true);
    vec3 base = uFrontT * frosted(pnBend(p,outer,well));
    vec3 result = pnRecess(pnWall(p,base,outer,light,pnLip),well,0.);
    return mix(behind,pnFinish(p,result,base,light),cover(outer.x));
}
float pnSleeveShadow(vec2 p, float bodyDist) {
    float soft = pnShadowDist(p,pnSleeve,uSleeveR+24.,10.9);
    float narrow = pnShadowDist(p,pnSleeve,uSleeveR,4.3);
    float castFactor = (1.-.627*pnCdf(-soft/43.1)) * (1.-.33*pnCdf(-narrow/10.18));
    float tight = pnShadowDist(p,pnSleeve,uSleeveR,10.);
    float contact = 1.-.255*pnCdf(-tight/11.5);
    return mix(castFactor,contact,cover(bodyDist));
}
// Extend the clean photo along the curved normals into its glass rim.
// Do not sample the unused square corners of the source.
vec3 pnPhotoEdge(vec2 p,vec2 n,float span) {
    vec2 tangent = vec2(-n.y,n.x);
    float side = max(n.x,0.);
    vec2 uv = p + span*(.21*tangent - n*(1. + .10*side));
    vec2 bend = -.59*n*side;
    vec2 spread = tangent*(.24+.35*side);
    vec3 center = album(uv);
    vec3 left = album(uv+span*(bend-spread));
    vec3 right = album(uv+span*(bend+spread));
    vec3 c = (left + center + right)/3.;
    c += .10*n.x*(c-dot(c,vec3(.333)));
    return c+.044*max(-n.x,0.)*min(c,1.-c);
}
vec3 pnArt(vec2 p,vec3 edge) {
    vec2 n = edge.yz;
    float d = edge.x;
    if (d < -8.) return album(p);
    float drop = max(0.,n.y);
    float margin = 8.125 + .75*max(-n.x,0.) + .75*max(-n.y,0.) - 2.9*drop;
    vec3 base = pnPhotoEdge(p,n,max(d+margin,0.));
    float rough = 1.-smoothstep(.75,1.,dot(base,vec3(.333)));
    base += grain(p)*.046*rough;
    float light = (pnSleeve.w - p.y)/(pnSleeve.w-pnSleeve.y);
    vec3 trim = pnPlate(base,d,light,pnLip);
    return mix(trim,album(p),cover(d+8.35-3.95*drop));
}
vec3 panels(vec2 p, vec3 scene) {
    vec3 outer = pnDist(p,pnBody,uBodyR,false);
    vec3 back = bareWing(p,scene);
    vec3 panel = pnFront(p,back,outer);
    if (uHasSleeve < .5 || p.x > pnSleeve.z+157.375 || p.y > pnSleeve.w+156.375) return panel;
    vec3 edge = pnDist(p,pnSleeve,uSleeveR,false);
    vec3 below = panel * pnSleeveShadow(p,outer.x);
    if (edge.x > 10.) return below;
    return mix(below,pnArt(p,edge),cover(edge.x));
}
