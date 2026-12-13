uniform vec2 uStep;
uniform float uSigma;
void main(){
 vec3 sum=texture(uInput,vUV).rgb;
 float total=1.;
 // Pair adjacent Gaussian taps into one linear texture lookup.
 for(int j=1;j<42;j+=2){
  vec2 f=vec2(j,j+1);
  vec2 w=exp((-.5/(uSigma*uSigma))*f*f);
  float weight=w.x+w.y;
  vec2 d=uStep*(f.x+w.y/weight);
  sum+=(texture(uInput,vUV+d).rgb+texture(uInput,vUV-d).rgb)*weight;
  total+=2.*weight;
 }
 frag=vec4(sum/total,1.);
}
