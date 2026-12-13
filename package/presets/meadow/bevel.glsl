// A row per pane. Each vec4 stores left, top, right and bottom responses.
vec3 rimLight(vec3 c,float v){
 return c+max(v,0.)*(1.-c)-max(-v,0.)*c;
}
vec3 bevel(int id,vec3 back,vec3 body,vec2 n,float d,float e,vec2 p){
 if(e < -4.)return body;
 float corner=2.*abs(n.x*n.y);
 vec4 axis=max(vec4(-n.x,-n.y,n.x,n.y),0.);
 axis*=axis;
 int base=T_Bevel+1+18*id;
 float o=dot(param(base+0),axis);
 float w=dot(param(base+1),axis);
 float I=dot(param(base+2),axis);
 float m=dot(param(base+3),axis);
 float s=dot(param(base+4),axis);
 float J=dot(param(base+5),axis);
 float pos=dot(param(base+6),axis);
 float width=dot(param(base+7),axis);
 float K=dot(param(base+8),axis);
 float oc=dot(param(base+9),axis);
 float shadow=dot(param(base+10),axis);
 float trans=dot(param(base+11),axis);
 float cr=dot(param(base+12),axis);
 float cg=dot(param(base+13),axis);
 float cb=dot(param(base+14),axis);
 float tilt=dot(param(base+15),axis);
 float secondary=dot(param(base+16),axis);
 float inside=dot(param(base+17),axis);
 float u=-d-o,t=-e-m;
#ifndef LIVE
 vec3 wall=mix(back,body,trans)+vec3(cr,cg,cb);
#else
 float face=gauss(u-2.6,2.3);
 vec3 backRay=mix(back,scene(p+n*(3.5-7.*face)),face*.6);
 vec3 wall=mix(backRay,body,max(.26,trans))+.28*vec3(cr,cg,cb);
#endif
 wall=rimLight(wall,tilt*(clamp(u/max(u-t,1.),0.,1.)-.5));
 vec3 exterior=back*(1.-oc*gauss(u+1.38,.63)-shadow*gauss(min(u,0.),3.58));
 vec3 color=mix(mix(exterior,wall,ramp(-.725,.725,u)),body,ramp(-.725,.725,t));
 color=rimLight(color,inside*gauss(t+1.17,.52));
 color=rimLight(color,secondary*gauss(u-1.12,.55));
 color=rimLight(color,K*gauss(u-pos,width));
 color=shine(color,I*gauss(u,w));
 color=shine(color,J*gauss(t,s));
#ifdef LIVE
 color=shine(color,.19*gauss(t,.55)+.12*corner*gauss(u-1.8,.77));
 color=ink(color,.15*gauss(t+.96,.62)+.12*gauss(u-1.15,.63));
#endif
 return color;
}
