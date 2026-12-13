// Search lens. The original calibrated profiles came from tools/search/emit.py.
// The original profiles and loupe use 0..255 display RGB. Live optics
// use 0..1 until the final magnifier composite.
float srSquare(float x) {return x*x;}
float srGauss(float t) { return exp(-0.5*t*t); }
vec3 srSky(vec2 p, vec2 center, vec2 radius, float tilt, vec3 energy) {
    vec2 z=p-center;
    z.y-=z.x*tilt;
    z/=radius;
    return exp(-0.5*dot(z,z))*energy;
}
vec3 srArc(vec2 p, vec2 center, vec2 radius, float strength, vec3 energy) {
    vec2 z=(p-center)/radius;
    return strength*exp(-0.5*dot(z,z))*energy;
}
vec2 srLoupe(vec2 q) {
    vec2 v=vec2(1089.669086, 70.77879)-vec2(1080.045058, 61.145192);
    float t=clamp(dot(q,v)/dot(v,v),0.57,1.0);
    vec2 oval=vec2(q.x+(0.000387)*q.y,q.y*0.998979);
    oval+=vec2(-0.015242,0.000395)*min(q.yx*q.yx/7.226159,vec2(14.));
    float ringSdf=abs(length(oval)-7.226159)-0.5*1.997106+dot(vec2(0.043789,0.0049),q)/7.226159;
    vec2 n=clamp(q/7.226159,-1.,1.);
    float aspect=n.x*n.x-n.y*n.y;
    ringSdf+=(-0.124711)*n.x*n.y+(-0.111321)*aspect+(-0.048807)*aspect*aspect;
    vec2 handleDelta=q-v*t+vec2(1.,-1.)*(-0.144845)*(1.-t);
    return vec2(ringSdf,length(handleDelta)-0.5*2.016008-(0.287546)*(1.-t));
}
vec3 lensLobes(vec3 color,vec2 p,int row){
    int end=last(row);
    for(int i=row+1;i<end;i+=3){
        vec4 a=param(i),b=param(i+1);
        vec2 z=p-vec2(0.,param(i+2).x*a.w*srSquare((p.x-a.x)/a.z));
        color+=srSky(z,a.xy,a.zw,b.x,b.yzw);
    }
    return color;
}
vec3 lensArcs(vec3 color,vec2 p,float upper,float lower,float y,int row){
    int end=last(row);
    for(int i=row+1;i<end;i+=3){
        vec4 a=param(i),b=param(i+1),k=param(i+2);
        vec2 z=p-vec2(0.,k.x*(p.x-a.x))-vec2(0.,k.y*a.w*srSquare((p.x-a.x)/a.z));
        float f=b.w==1.?upper:b.w==2.?lower:1.-smoothstep(5.,15.,abs(y)*1.6);
        color+=srArc(z,a.xy,a.zw,f,b.xyz);
    }
    return color;
}
float rimAlpha(float alpha,float x,float U,int row){
    int end=last(row);
    for(int i=row+1;i<end;++i){
        vec4 a=param(i);
        alpha+=a.x*srGauss((x-a.y)/a.z)*(a.w==0.?U:1.-U);
    }
    return alpha;
}
vec3 searchRim(vec3 c,vec2 p,vec2 q,float dx,float d,float upper,float lower){
    // Apparent reflectivity varies around the rim.
    float L=smoothstep(0.0,18.0,-q.x-uSearchLens.z+2.0);
    float R=smoothstep(0.0,18.0,q.x-uSearchLens.z+2.0);
    float U=smoothstep(-15.0,15.0,-q.y);
    float width=mix(0.458505,0.464625,U)*(1.0-L-R)+0.619731*L+0.729582*R;
    float alpha=mix(0.465689,0.186092,U)*(1.0-L-R)+0.167259*L+0.260135*R;
    alpha=rimAlpha(alpha,p.x,U,T_Alpha);
    // Curvature at the tangent points changes both apparent width and incidence angle.
    float blendL=srGauss((p.x-1062.0)/5.0);
    float blendR=srGauss((p.x-1379.0)/5.0);
    alpha+=((0.09219)*upper+(-0.148901)*lower)*blendL+((0.223936)*upper+(0.010022)*lower)*blendR
          +((0.224858)*L+(0.221891)*R)*(1.-upper-lower);
    float shift=blendL*((-0.028361)*upper+(-0.145195)*lower)+blendR*((0.4)*upper+(-0.175602)*lower);
    width*=1.+(-0.145024)*blendL+(-0.232226)*blendR;
    float xLens=q.x/166.;
    vec3 basis=vec3(xLens,1.0,xLens*xLens);
    width*=1.+upper*dot(basis,vec3(-0.099056,0.19,0.137065))+lower*dot(basis,vec3(-0.13707,0.121006,0.037104));
    // Project the curved ends along the local normal.
    float nx=clamp(dx/20.5,0.,1.);
    float ny=clamp(q.y/20.5,-1.,1.);
    float diag=min(1.,srSquare(2.*nx*ny));
    bool onLeft=q.x<0.;
    shift+=(onLeft ? 0.123379 : -0.1594)*diag+(onLeft ? -0.106937 : 0.38)*nx*ny;
    width*=1.+(onLeft ? -0.314917 : -0.286182)*diag+(onLeft ? -0.129616 : 0.038983)*nx*ny;
    alpha+=(onLeft ? 0.36 : -0.317433)*nx*ny+diag*((onLeft ? 0.313544 : 0.012633)*upper+(onLeft ? 0.118275 : 0.289498)*lower);
    float arcL=srGauss((nx-.25)/max(.075,0.13125))*srGauss((p.x-1061.)/5.);
    float arcR=srGauss((nx-.26)/max(.075,0.13125))*srGauss((p.x-1378.)/5.);
    alpha+=(-0.15082)*arcL*lower+(0.13361)*arcR*upper;
    shift+=(-0.212282)*arcR*upper;
    float peak=srGauss((d-shift)/width);
    float sharp=mix(0.040484,0.36,U);
    float broad=srGauss((d-shift)/mix(1.82,0.938814,U));
#ifdef LIVE
    float spec=alpha*(peak+sharp*(peak-broad));
    vec3 reflectivity=1.048+.23*c+lower*(.28*c)-.04*(L+R);
    float lip=.026*srGauss((d-2.25)/.57)*lower*smoothstep(0.,108.,abs(q.x)-32.);
    c*=1.-lip;
    return mix(c,vec3(1.),clamp(reflectivity*spec,-.15,1.));
#else
    vec3 spectrum=vec3(1.084487, 1.138659, 1.270336)+xLens*vec3(-0.002661, -0.011269, -0.020405)
                +lower*vec3(-0.010145, 0.124059, 0.267995)+(L+R)*vec3(-0.042341, -0.080487, -0.020802);
    c+=(255.0-c)*alpha*(peak+sharp*(peak-broad))*spectrum;
    c+=srGauss((d-2.25)/0.57)*(-0.029859)*lower*smoothstep(0.,108.,abs(q.x)-32.)*(vec3(90.,180.,246.)-c);
    return c;
#endif
}
#ifdef LIVE
vec3 loupeShadow(vec3 c,vec2 ds,vec2 sh){
    float bright=smoothstep(.52,.94,headerBrightness(c/255.));
    float contact=srGauss(max(0.,min(ds.x,ds.y))/1.01);
    float shade=srGauss(max(0.,min(sh.x,sh.y))/1.47);
    return c*(1.-(.018+.235*bright)*contact-(.03+.205*bright)*shade);
}
#endif
float loupeStroke(vec2 z,vec2 ds){
    vec2 n=clamp(z/7.226159,-1.,1.);
    float aspect=n.x*n.x-n.y*n.y;
    float soften=0.647377*max(.55,1.+(-0.021031)*n.x+(-0.205684)*n.y+(0.065755)*n.x*n.y+(0.087202)*aspect);
    vec2 dist=ds/vec2(soften,0.532015);
    float inkCoverage=smoothstep(-1.82,1.82,-min(dist.x,dist.y));
    float softness=smoothstep(-1.82,1.82,-min(ds.x,ds.y)/2.14);
    inkCoverage+=(0.0+(0.490806)*.25*clamp(z.y/7.226159,-1.,1.))*(inkCoverage-softness);
    inkCoverage*=(1.+.1*(0.1)*n.x+(-0.208972)*n.y+(-0.02677)*n.x*n.y+(-0.079397)*aspect
                  +(0.092179)*n.x*n.y*n.y+(0.084441)*n.y*n.x*n.x)*1.116563;
    return inkCoverage;
}
vec3 magnifier(vec2 p,vec3 c){
    vec2 z=p-vec2(1080.045058,61.145192);
    if(dot(z,z)>=400.)return c;
    vec2 ds=srLoupe(z);
    vec2 sh=srLoupe(z-vec2(-0.007537,0.455546));
    float inkCoverage=loupeStroke(z,ds);
#ifdef LIVE
    c=loupeShadow(c,ds,sh);
    inkCoverage=clamp(inkCoverage,0.,1.);
#else
    c=mix(c,vec3(30.105742, 120.372036, 204.500447),1.394757*srGauss(max(0.0,min(sh.x,sh.y))/0.75464));
    c+=(0.073812)*srGauss(dot(z,z)/(7.226159*7.226159))*(vec3(0.,60.,140.)-c);
    c+=0.04*srGauss((length(z)-7.226159-1.45)/0.7)*smoothstep(0.,6.,-z.y)*(vec3(94.,160.,231.)-c);
#endif
    return mix(c,vec3(255.),inkCoverage);
}
#ifdef LIVE
// Broad face reflections and rising endcap arcs follow the original
// profiles. Only their strengths are used on the clear lens.
float searchReflection(vec2 p,float d,float upper,float lower,float y){
    vec2 bevel=vec2(p.x,d);
    vec3 energy=lensLobes(vec3(0.),p,T_Lens);
    energy=lensArcs(energy,bevel,upper,lower,y,T_Arcs);
    energy=lensLobes(energy,p,T_Lens2);
    energy=lensArcs(energy,bevel,upper,lower,y,T_Arcs2);
    float lip=glow(bevel,vec2(1193.45,.98),vec2(73.64,.95));
    return headerEnergy(energy)-.062*upper*lip;
}
vec3 searchOutside(vec3 bg,vec2 p,float d,float upper,float lower){
    float shadow=(.088-.034*upper)*band(d,-1.12,.77);
    shadow+=.059*lower*band(d,-2.92,2.51);
    float scatter=.059*upper*band(d,-.86,1.11);
    scatter+=.04*upper*glow(vec2(p.x,d),vec2(1101.,-3.52),vec2(25.3,2.44));
    return shine(bg*(1.-shadow),scatter*ramp(-13.,-8.,d));
}
vec3 searchBody(vec2 p,vec2 q,float d,float upper,float lower){
    vec2 z=lensPoint(p,q,uSearchLens.z,20.5,d);
    float slope=smoothstep(1130.,1318.,p.x);
    vec3 body=headerRay(p,z,.405-.421*slope);
    float bright=smoothstep(.50,.94,headerBrightness(body));
    float inner=(.021+.131*bright)*band(d,.90,.59);
    float reflection=searchReflection(p,d,upper,lower,q.y);
    float bandLight=band(d,1.52,.78);
    float gloss=reflection-bandLight*(.090*upper+.077*lower);
    vec3 c=headerLight(body,gloss);
    // Reflection along the lower bevel follows the transmitted spectrum.
    float bevel=upper*.124*band(d,1.48,1.49);
    bevel+=lower*(.092*band(d,2.45,1.45)+.058*band(d,5.,3.4));
    c+=body*(1.-body)*bevel;
    return c*(1.-inner);
}
vec3 clearSearch(vec2 p,vec3 bg,vec2 q,float dx,float d){
    float upper=smoothstep(1.,8.,-q.y),lower=smoothstep(1.,8.,q.y);
    vec3 outside=searchOutside(bg,p,d,upper,lower);
    vec3 body=searchBody(p,q,d,upper,lower);
    vec3 c=mix(outside,body,smoothstep(-1.544318,.344318,d));
    c=searchRim(c,p,q,dx,d,upper,lower);
    return clamp(magnifier(p,c*255.)/255.,0.,1.);
}
#endif
#ifndef LIVE
vec3 surround(vec3 outerGlass,vec2 bevel,vec2 q,float d,float upper,float lower){
    // The upper edge scatters light onto the panel while the lower edge casts a soft shadow.
    vec3 scatter=srArc(bevel,vec2(1101.022041,-3.51726),vec2(25.294927,2.438678),upper,vec3(10.411022, 6.895716, 0.687856));
    vec3 contact=srArc(bevel,vec2(1258.649267,-3.239926),vec2(50.449213,3.321798),lower,vec3(15.545771, 10.017507, 3.379597));
    vec3 refraction=srGauss((d+1.03+(0.381697))/.42)*lower*(vec3(-9.438675, 0.558948, 7.0)+q.x/166.*vec3(8.394183, 7.629765, 6.735719));
    outerGlass+=(1.-smoothstep(8.,13.,-d))*(scatter-contact+refraction);
    return outerGlass;
}
vec3 originalSearch(vec2 p,vec3 bg,vec2 q,float dx,float d){
    vec3 backdrop=bg*255.0;
    vec3 c=vec3(3.298408, 98.572278, 193.732484)+0.03836*(backdrop-vec3(23.0,112.0,201.0));
    // Light through the translucent blue body.
    c=lensLobes(c,p,T_Lens);
    // Secondary specular reflections travel along the curvature of the lens.
    float upper=smoothstep(1.0,8.0,-q.y);
    float lower=smoothstep(1.0,8.0,q.y);
    vec2 bevel=vec2(p.x,d);
    c=lensArcs(c,bevel,upper,lower,q.y,T_Arcs);
    // Blue transmitted band immediately below the white lip.
    c+=srArc(bevel,vec2(1193.447142,0.98),vec2(73.641964,0.95403),upper,vec3(-33.63695, -2.17728, 9.010276));
    float tone=mix(-0.03,0.071292,smoothstep(1088.,1345.,p.x));
    c+=srGauss((d-1.352211)/0.93)*((-0.04)*lower-tone*upper)*(vec3(233.,209.,236.)-c);
    // Narrow internal bevel and exterior contact shadow.
    vec3 outerGlass=backdrop*(1.0-0.063573*srGauss((d+0.9)/0.75)*(1.0-0.55*upper));
    float edge=0.055488+(0.064047-0.055488)*smoothstep(0.0,12.0,-q.x-uSearchLens.z+1.0)
              +(0.02712-0.055488)*smoothstep(0.0,12.0,q.x-uSearchLens.z+1.0)+0.01*lower;
    outerGlass*=1.0-edge*srGauss((d+1.4)/0.30843);
    outerGlass+=srGauss((d+0.860184)/1.117258)*upper*(0.061932*smoothstep(0.,220.,p.x-1120.)+(0.033127))*(vec3(180.,226.,255.)-outerGlass);
    outerGlass+=srGauss((d+1.73521)/0.60761)*lower*0.0*(vec3(0.,50.,130.)-outerGlass);
    outerGlass=surround(outerGlass,bevel,q,d,upper,lower);
    c-=srGauss((d-0.793929)/0.458783)*0.13003*(c-vec3(1.0,26.0,92.0));
    c=mix(outerGlass,c,smoothstep((-0.6)-0.944318,(-0.6)+0.944318,d));
    c=searchRim(c,p,q,dx,d,upper,lower);
    // Small dispersion of the upper and lower reflections as the light
    // crosses the bluish interior. Positions use the local lens bevel.
    c=lensLobes(c,p,T_Lens2);
    c=lensArcs(c,bevel,upper,lower,q.y,T_Arcs2);
    c=lensArcs(c,bevel,upper,lower,q.y,T_CapArcs);
    c+=ramp(-12.,-6.,d)*ramp(.7,-1.2,d)*lights(vec3(0.),p,T_SpillLight);
    return clamp(magnifier(p,c)/255.,0.,1.);
}
#endif
vec3 searchGlass(vec2 p,vec3 bg) {
    if (p.x<1032.0 || p.x>1409.0 || p.y<29.0 || p.y>97.0) return bg;
    vec2 q=p-uSearchLens.xy;
    float dx=abs(q.x)-uSearchLens.z;
    vec3 curve=q.x<0.0 ? vec3(-0.183038,0.235571,0.200633) : vec3(-0.4,-0.18345,0.028057);
    float bend=dot(curve,vec3(1.,smoothstep(0.,15.,-q.y),smoothstep(0.,15.,q.y)));
    float d=mix(20.431166,20.512899,smoothstep(-6.,6.,q.y))-length(vec2(max(dx,0.0),q.y))
            +bend*smoothstep(0.,16.,dx);
    if(d < -13.0) return bg;
#ifdef LIVE
    return clearSearch(p,bg,q,dx,d);
#else
    return originalSearch(p,bg,q,dx,d);
#endif
}
