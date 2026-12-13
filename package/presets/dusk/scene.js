// The registered player uses the original constant-folded shader programs.
// Custom geometry and token changes use the parameterized variants in engines/dusk.
const glsl = "// Scene layer for the music player example: the supplied wallpaper (3840 x 2160) was\n// reconstructed on a 1.95-pixel grid. This sampler reproduces that, and only runs when the\n// background is that wallpaper (uOriginal = 1).\n// The original wallpaper has a 1.95-pixel reconstruction grid. Filter in\n// image space so that the artwork remains registered at all aspect ratios.\nvec3 photoSample(vec2 pos){\n const vec2 size=vec2(3840.,2160.);\n vec2 uv=(pos+vec2(-.045,.0))/size;\n vec2 dx=vec2(.633,.633)/size;\n vec2 dy=vec2(-dx.x,dx.y);\n vec3 c=.25*(live(uv+dx)+live(uv-dx)+live(uv+dy)+live(uv-dy));\n vec3 n=vec3(grain(pos),grain(pos+271.),grain(pos+651.));\n return c+(n*vec3(4.4,2.3,3.2)+vec3(.1,.04,.13))/255.;\n}\nvec3 backdrop(vec2 p){\n vec2 uv=sourceUV(p);\n if(uOriginal<.5)return live(uv);   // only for the original wallpaper\n vec2 pixel=uv*vec2(3840.,2160.)-.5;\n const float spacing=1.95;\n vec2 start=floor((pixel-.45)/spacing)*spacing+.45;\n vec2 t=round(8.*max(vec2(0.),pixel+1.-start-spacing))*.125;\n vec2 xy=start+.5*spacing;\n vec3 a=mix(photoSample(xy),photoSample(xy+vec2(spacing,0)),t.x);\n vec3 b=mix(photoSample(xy+vec2(0,spacing)),photoSample(xy+spacing),t.x);\n return mix(a,b,t.y);\n}\n"
export async function playerScene(background) {
  const files = ['base','panels','blur','surface','reduce','controls','screen']
  const shaders = Object.fromEntries(await Promise.all(files.map(async key => {
    const res = await fetch(new URL(key+'.glsl', import.meta.url))
    if (!res.ok) throw Error('Missing player shader '+key)
    return [key,await res.text()]
  })))
  return {glsl,background,shaders, matches(u) {
    const near = (a,b) => b.every((v,i) => Math.abs(v-a[i])<.05)
    const dx=(u.uExtent[0]-3840)/2, dy=(u.uExtent[1]-2160)/2
    const box=(a,x,y,r,b)=>near(a,[x+dx,y+dy,r+dx,b+dy])
    return u.uBend===1 && !u.uTintColor[3] && !u.uAccentTurn && u.uBodyR===78 &&
      u.uFrontT===.702 && u.pnLip===3.875 && u.uOverlapMirror===1 &&
      box(u.pnBody,720,321,2397,1888.75) && box(u.pnSleeve,579.625,180.625,1242.625,843.625) &&
      box(u.pnList,766.75,570.625,2354.125,1627.5) &&
      (!u.uHasWing || box(u.pnWing,2300,445.75,3274.5,1756.25)) &&
      near(u.uRailBox,[969.65+dx,1701.325+dy,1181.65])
  }}
}
