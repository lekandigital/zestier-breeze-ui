// Lateral refraction of the cloud wisps before any controls are drawn.
// Taper to zero beside the bevels. Continue the exposed wisps smoothly
// past the viewport edge when the window is wider than the glass.
vec2 skyDrift(vec2 p){
 float x=p.x,y=p.y;
 if(y<106. || y>=824.)return vec2(0.);
 if(x>34. && x<355. && y>192.){
    float shelf=ramp(34.,51.,x)*ramp(355.,339.,x)*ramp(192.,224.,y)*ramp(824.,815.,y);
    float bank=ramp(256.,280.,y)*ramp(447.,421.,y)*ramp(160.,135.,x);
    // Light near the emblems already passes through the focal plane.
    float middle=ramp(385.,406.,y)*ramp(526.,503.,y);
    float lower=ramp(552.,574.,y)*ramp(630.,611.,y);
    float still=ramp(46.,65.,x)*ramp(130.,110.,x)*max(middle,lower);
    return shelf*(1.-bank)*(1.-still)*wind(p,T_DriftSouth);
 }
 if(x>363. && x<382. && y>153. && y<747.){
    float w=ramp(363.,370.,x)*ramp(382.,376.,x)*ramp(152.,190.,y)*ramp(747.,713.,y);
    return w*wind(p,T_DriftStream);
 }
 if(x<27. && x> -32. && y<652.){
    float w=ramp(27.,17.,x)*ramp(120.,157.,y)*ramp(652.,630.,y)*ramp(-32.,0.,x);
    return w*wind(vec2(max(x,.5),y),T_DriftShore);
 }
 if(x>1486. && x<1567. && y>109. && y<693.){
    float w=ramp(1486.,1497.,x)*ramp(122.,158.,y)*ramp(693.,666.,y)*ramp(1567.,1535.,x);
    return w*wind(vec2(min(x,1534.5),y),T_DriftMist);
 }
 return vec2(0.);
}
