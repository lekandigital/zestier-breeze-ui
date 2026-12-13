uniform vec4 uRegion;
uniform vec2 uSampleSize;
uniform float uRear;
vec3 sampleBlock(vec2 p){
 vec3 avg=vec3(0.);
 for(int i=0;i<16;i++){
  vec2 delta=vec2(i%4,i/4)*.25-.375;
  avg+=live(sourceUV(p+delta*uSampleSize));
 }
 return avg*.0625;
}
void main(){
 vec2 p=uRegion.xy+vUV*uRegion.zw;
 // With a rear pane showing, the front pane's frost mirrors at its own right edge.
 if(uRear>.5 && uHasWing>.5 && uOverlapMirror>.5 && p.x>pnBody.z)p.x=2.*pnBody.z-p.x;
 vec3 c=sampleBlock(p);
 if(uRear>.5&&uHasWing>.5)c=bareWing(p,c);
 frag=vec4(c,1.);
}
