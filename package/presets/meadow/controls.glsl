vec3 inset(vec2 p,vec3 c){
 float d=rr(p,vec4(1131.08,177.68,1442.53,308.84),21.28);
 if(d>23.)return c;
 float ds=rr(p-vec2(-.4,3.6),vec4(1131.08,177.68,1442.53,308.84),21.28);
 c=mix(c,vec3(.08,.47,.8),gauss(max(0.,ds),4.23)*.152+band(d,1.15,.76)*.134);
 if(d>1.25)return c;
#ifndef LIVE
 vec3 a=tileLight(p,soft(p));
#else
 vec3 a=liveTile(p,d);
#endif
 float y=ramp(256.,182.,p.y);
 a=shine(a,band(d,-1.35,3.37)*(.078+.19*y)+band(d,-.1,.61)*(.60+.18*y));
 a=shine(a,.42*glow(p,vec2(1139.,184.),vec2(10.,9.))+.54*glow(p,vec2(1431.,302.),vec2(17.,13.)));
 a=shine(a,.12*glow(p,vec2(1418.,293.),vec2(34.,15.)));
 a+=.0072*vapor(p);
 c=mix(c,a,cover(d-.23));
#ifndef LIVE
 vec4 bounds=vec4(1141.33,190.63,1245.83,297.66);
 float e=rr(p,bounds,13.57);
 if(e>13.)return c;
 float off=rr(p-vec2(.45,2.4),bounds,13.57);
 c=ink(c,.034*gauss(max(0.,off),2.81)+.027*band(e,.79,.58));
 a=mix(squareLight(p,soft(p)),tileLight(p,soft(p)),.043);
 a=shine(a,.811*band(e,.0,.57)+.094*band(e,-1.,2.));
 return mix(c,a,cover(e-.32));
#else
 return c;
#endif
}
uniform vec3 uAvatars;
vec3 rowAvatar(vec2 p,vec3 c){
 // Avatar material follows the row. Clip at the feed's polished inner lip.
 float edge=min(p.y-274.12,996.58-p.y);
 if(edge<-.71)return c;
 for(int i=0;i<3;i++){
  float y=uAvatars[i];
  if(abs(p.y-y)<35.)return mix(c,avatar(p,c,y,i),cover(-edge));
 }
 return c;
}
vec3 controls(vec2 p){
 vec3 c=scene(p);
 if(p.x<370.){
  if(uSelectedY>0. && abs(p.y-uSelectedY)<45.)c=ppHome(p,c);
  if(p.y<720.)return jewel(p,c,vec2(309.52,257.61),vec2(13.83,13.48),1);
  if(p.y<839.)return ppPost(p,c);
  return jewel(p,c,vec2(87.02,936.34),vec2(30.65,30.63),3);
 }
 if(p.x<1097.){
  if(p.y<270.)return frostedPill(p,c,p.x>976.);
  if(p.x<490.)return rowAvatar(p,c);
 }else{
  if(p.y<112.)return jewel(p,c,vec2(1435.39,63.17),vec2(22.72,21.64),0);
  if(p.y>754.)return jewel(p,c,vec2(1421.12,793.35),vec2(18.13,17.63),2);
  return inset(p,c);
 }
 return c;
}

#ifdef LIVE
vec3 searchGlass(vec2 p,vec3 bg);
vec3 liveControls(vec2 p){
 if(p.y<96. && p.x>1032. && p.x<1409.)return searchGlass(p,scene(p));
 return controls(p);
}
#endif
