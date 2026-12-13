// Cache the stationary glass separately from the playback controls.
void main(){
 vec2 p=toDesign(vUV);
 vec3 c=backdrop(p);
 if(p.x>385.&&p.x<3470.&&p.y>20.&&p.y<2150.)c=panels(p,c);
 frag=vec4(c,1.);
}
