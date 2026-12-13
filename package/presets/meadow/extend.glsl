// The extension samples just the graded wallpaper. Its coordinates are
// independent of the viewport transform used by the instruments and panes.
vec3 paperAt(vec2 p){
    return texture(uSrc,vec2(p.x,res.y-p.y)/res).rgb;
}
vec3 highSky(vec2 p){
    float h=-p.y;
    vec3 edge=paperAt(vec2(p.x,0.));
    // Scatter the light from the original horizon into high blue haze.
    float v=fog(p/129.)+.39*fog(p/62.)+.22*fog(p/26.);
    vec3 blue=vec3(.006,.262,.627)+vec3(.02,.048,.079)*v;
    blue*=.89+.11*gauss(p.x-730.,397.);
    return mix(edge,blue,ramp(0.,94.,h))*(1.-.43*(1.-exp(-h/231.)));
}
// Two overlapping bands of near-field texture. Vary their direction, scale,
// depth and focal softness along the ground to avoid rows of repeated tufts.
vec3 fieldPatch(vec2 p,float phase){
    float index=floor(p.y/204.+phase);
    float v=fract(p.y/204.+phase);
    float x=(.65+.12*cos(index*2.1))*p.x+index*387.+phase*853.;
    x+=13.*sin(.007*p.x+.011*p.y)+13.*fog(p/71.);
    x=55.+abs(mod(x,2850.)-1425.);
    vec2 z=vec2(x,877.+134.*v);
    float spread=1.9+min(8.,p.y*.014);
    vec2 e=vec2(.83,.57)*spread,f=vec2(-e.y,e.x);
    return .36*paperAt(z)+.16*(paperAt(z+e)+paperAt(z-e)+paperAt(z+f)+paperAt(z-f));
}
vec3 nearGrass(vec2 p){
    float v=p.y-1001.;
    vec2 z=vec2(p.x,v+50.*fog(p/190.)+15.*fog(p/72.)+64.);
    float weight=ramp(.09,.41,abs(fract(z.y/204.)-.5));
    vec3 grass=mix(fieldPatch(z,0.),fieldPatch(z,.5),weight);
    // The blurred foreground fades into the shadow of the glass.
    float depth=1.-exp(-v/269.);
    vec3 shade=vec3(.075,.318,.018)+vec3(.10,.16,.018)*fog(p/117.);
    grass=mix(grass,shade,.69*depth);
    return grass*(1.-.47*depth);
}
void main(){
    vec2 p=pixel(),q=p;
    if(uSpan.x>res.x){
        // Leave the central glass and its light sources registered. Ease the
        // extra width into the outer field, keeping a continuous derivative.
        float margin=.5*(uSpan.x-res.x);
        float inset=min(767.,245.+.77*margin);
        float side=min(p.x,res.x-p.x);
        float u=max(0.,(inset-side)/(inset+margin));
        float exponent=1.+.65*inset/(inset+margin);
        q.x+=sign(.5*res.x-p.x)*margin*pow(u,exponent);
        // Maintain the original horizon underneath the panes and gradually
        // relax its slope in the margins.
        float edge=clamp(p.x,0.,res.x);
        float oldSlope=edge-817.+59.*tanh((p.x-edge)/59.);
        float newSlope=q.x-817.;
        float delta=.00025*(oldSlope*oldSlope-newSlope*newSlope);
        q.y+=delta*gauss(p.y-704.,142.);
    }
    vec3 c=paperAt(q);
    if(p.y<0.)c=highSky(p);
    if(uSpan.y>res.y && p.y>1001.){
        float f=ramp(1001.,1024.,p.y)*ramp(0.,25.,uSpan.y-res.y);
        c=mix(c,nearGrass(p),f);
    }
    frag=vec4(c,1.);
}
