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
 if(uRear>.5 && uControl.w>.5 && p.x>2397.)p.x=4794.-p.x;
 vec3 c=sampleBlock(p);
 if(uRear>.5&&uControl.w>.5)c=bareWing(p,c);
 frag=vec4(c,1.);
}
