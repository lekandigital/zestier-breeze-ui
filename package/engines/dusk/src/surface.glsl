// Cache the stationary glass separately from the playback controls.
uniform vec4 uGlassBounds;   // union of every pane and its shadow
void main(){
 vec2 p=toDesign(vUV);
 vec3 c=backdrop(p);
 if(p.x>uGlassBounds.x&&p.x<uGlassBounds.z&&p.y>uGlassBounds.y&&p.y<uGlassBounds.w)c=panels(p,c);
 frag=vec4(c,1.);
}
