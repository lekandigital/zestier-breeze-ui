// Fitted scene renderer for the Twitter-style example (winner's createRenderer for its own
// wallpaper, unchanged maths, running on the meadow engine runtime instead of three.js).
// The winner's custom-media path is not here: it became the package's general material
// (package/engines/meadow/glass.glsl), which the engine runs whenever this scene does not.
const W = 1535, H = 1024;

// Only analytic parameters are stored here (light positions, beam widths,
// pigment, curvature, etc). Every record is a multiple of four floats.
export function materialTable(data) {
  const values = [];
  let defines = '';
  for (const [name, records] of Object.entries(data)) {
    const start = values.length / 4;
    const stride = records[0].length / 4;
    if (!Number.isInteger(stride) || records.some(row => row.length !== 4 * stride))
      throw Error('Invalid optical parameters in ' + name);
    defines += '#define T_' + name + ' ' + start + '\n';
    values.push(start + 1 + stride * records.length, stride, records.length, 0);
    const gaussian = /(Light|Reflect)\d*$/.test(name);
    for (const row of records) {
      if (gaussian) {
        row[2] = 1 / Math.fround(row[2]);
        row[3] = 1 / Math.fround(row[3]);
      }
      values.push(...row);
    }
  }
  return {defines, values};
}

const kernel = `
  uniform vec2 dir;
  void main() {
    vec2 p=pixel();
    vec3 s=vec3(0.);float sum=0.;
    for(int i=-10;i<=10;i++){
      float v=float(i);float f=exp(-v*v/18.);
      s+=scene(p+dir*v)*f;sum+=f;
    }
    frag=vec4(s/sum,1.);
  }`;

const output = `
  float emulsion(vec2 p){
    vec2 q=vec2(p.x,res.y-p.y)/res;
    vec2 e=vec2(1.,0.)/res,f=vec2(0.,1.)/res;
    vec3 low=.25*(texture(uSoft,q+e).rgb+texture(uSoft,q-e).rgb+
                  texture(uSoft,q+f).rgb+texture(uSoft,q-f).rgb);
    float fine=dot(texture(uSoft,q).rgb-low,vec3(85.));
    float weave=.095*sin(3.14159265*p.y);
    float shore=ramp(618.,730.,p.y)*ramp(949.,807.,p.y);
    float side=ramp(40.,24.,p.x)-ramp(1475.,1497.,p.x);
    weave+=shore*(.31*abs(side)*sin(3.14159265*p.y)+.39*side*sin(3.14159265*p.x));
    return .20*clamp(fine,-.95,.95)+weave;
  }
  vec3 resolveClouds(vec2 p,vec3 c){
    float weight=glow(p,vec2(237.,497.),vec2(87.,59.))+
      ramp(1484.,1500.,p.x)*ramp(431.,490.,p.y)*ramp(673.,612.,p.y);
    if(weight<.015)return c;
    vec2 v=vec2(2.4,1.55);
    vec3 low=.25*(scene(p-v)+scene(p+v)+scene(p-vec2(-v.y,v.x))+scene(p+vec2(-v.y,v.x)));
    return c+weight*.48*clamp(c-low,vec3(-.03),vec3(.03));
  }
  void main(){
    vec2 p=pixel();
    vec3 c=scene(p);
    float fine=grainAt(p),mist=vapor(p);
    float grain=.54*fine+.51*mist+emulsion(p);
    float dew=min(length(p-vec2(142.,849.)),length(p-vec2(236.,863.)));
    grain=mix(grain,1.12*fine+.89*mist,ramp(30.,23.,dew));
    c=resolveClouds(p,c);
    frag=vec4(sheets(p,c)+vec3(grain/255.),1.);
  }`;

// S: shader sources by name. table: {defines, values}. paper: wallpaper element.
// geometry: live object {selectedY, avatars[3], sheets Float32Array(32), radii Float32Array(8), sheetCount, hasMenu}
// material: {ink:[r,g,b], frost:{panel, card, control}}: ink from --zb-meadow-ink, frost = fitted
// kernel amounts (sigma = 3 x amount artboard px) scaled by --zb-blur.
export function createFitted(rt, S, table, paper, geometry, {pass = null, material} = {}) {
  const amount = k => material.frost[k];
  const params = rt.table(table.values);
  const paperTex = rt.media(paper);
  const span = [W, H], size = [W, H], dir = [0, 0];
  const wallpaper = rt.target(W, H);
  const horizontal = rt.target(), blurred = rt.target();
  let front = rt.target(), back = rt.target();
  let width = W, height = H, scale = 1, dpr = 1, src = paperTex;
  let dirty = true, platesCached = false;
  let sampleW = W, sampleH = H;
  const uniforms = {
    uSrc: () => src, uSoft: null, uSpan: span, uSize: size,
    uSheets: () => geometry.sheets, uSheetRadii: () => geometry.radii,
    uSheetCount: () => geometry.sheetCount, uHasMenu: () => geometry.hasMenu,
    uSelectedY: () => geometry.selectedY, uAvatars: () => geometry.avatars,
    uParams: params, uLayers: 4, uCoats: 13, dir, uInk: () => material.ink
  };
  function draw(dest, key, body, soft = null) {
    size[0] = dest ? dest.width : width;
    size[1] = dest ? dest.height : height;
    uniforms.uSoft = soft;
    rt.draw(dest, key, () => {
      const code = typeof body === 'function' ? body() : body;
      return table.defines + S.common + '\n' + code;
    }, uniforms);
  }
  function swap() {
    src = front;
    const t = front; front = back; back = t;
  }
  function blur(amount) {
    const key = 'gaussian', code = kernel;
    const original = src;
    dir[0] = amount; dir[1] = 0;
    draw(horizontal, key, code);
    src = horizontal;
    dir[0] = 0; dir[1] = amount;
    draw(blurred, key, code);
    src = original;
  }
  function stage(name, files, fn) {
    return {name, key: 'original/' + name,
      code: () => (pass === 'body-' + name ? '#define FLAT\n' : '') +
        files.split(' ').map(k => S[k]).join('\n') +
        '\nvoid main(){vec2 p=pixel();vec3 c=clamp(' + fn + ',0.,1.);' +
        'frag=vec4(c,1.);}'};
  }
  const bg = stage('wall', 'meadow wall', 'wall(p)');
  const field = stage('bend', 'bend', 'bentField(p)');
  const original = [
    [stage('frame', 'lighting bevel landscape glass', 'frame(p)'), () => amount('panel')],
    [stage('panels', 'lighting bevel landscape bend breeze panels rails', 'grazing(p,railLight(p,panels(p)))'), () => amount('card')],
    [stage('corners', 'corners', 'reflectedEdges(p)'), 0],
    [stage('controls', 'lighting pills small controls', 'controls(p)'), () => amount('control')],
    [stage('search', 'search', 'searchGlass(p,scene(p))'), 0],
    [stage('accents', 'sun polish accents', 'accents(p,scene(p))'), 0]
  ];

  function gradeWallpaper() {
    span[0] = W; span[1] = H;
    horizontal.setSize(W, H);
    blurred.setSize(W, H);
    src = paperTex;
    blur(.56);
    draw(horizontal, bg.key, bg.code, blurred);
    src = horizontal;
    draw(wallpaper, field.key, field.code);
    dirty = true;
  }
  gradeWallpaper();

  // w,h: CSS size of the drawing area. Returns the artboard fit.
  function fit(w, h, ratioIn) {
    scale = Math.min(w / W, h / H);
    dpr = ratioIn;
    const limit = rt.maxTexture;
    const ratio = Math.min(dpr, limit / w, limit / h);
    width = Math.max(1, Math.round(w * ratio));
    height = Math.max(1, Math.round(h * ratio));
    rt.setSize(width, height);
    span[0] = w / scale; span[1] = h / scale;
    const aa = Math.min(2, limit / width, limit / height, Math.max(1, 1 / (scale * ratio)));
    sampleW = Math.round(aa * width);
    sampleH = Math.round(aa * height);
    front.setSize(sampleW, sampleH);
    back.setSize(sampleW, sampleH);
    platesCached = false;
    dirty = false;
    return {scale, x: (w - W * scale) / 2, y: (h - H * scale) / 2};
  }

  function paintControls() {
    const [[control, amount], [search], [accent]] = original.slice(3);
    src = back;
    if (!platesCached) blur(amount());
    platesCached = true;
    draw(front, control.key, control.code, blurred);
    src = front;
    draw(horizontal, search.key, search.code);
    src = horizontal;
    draw(front, accent.key, accent.code);
    src = front;
  }

  // Draws the scene's own wallpaper and glass. Only the controls and accents are redrawn
  // while the plates are cached (selection, avatars and sheets move).
  let lastFrost
  function paint() {
    const frost = amount('panel')
    if (lastFrost !== frost) platesCached = false
    lastFrost = frost
    if (!platesCached) {
      src = wallpaper;
      if (sampleW !== W || sampleH !== H || span[0] !== W || span[1] !== H) {
        draw(front, 'extend', S.extend);
        swap();
      }
    }
    horizontal.setSize(sampleW, sampleH);
    blurred.setSize(sampleW, sampleH);
    if (!pass) {
      if (!platesCached) {
        for (const [step, value] of original.slice(0, 3)) {
          const amount = typeof value === 'function' ? value() : value;
          if (amount) blur(amount);
          draw(front, step.key, step.code, amount ? blurred : null);
          swap();
        }
      }
      paintControls();
    } else if (pass !== 'wall' && pass !== 'body-wall') {
      for (const [step, value] of original) {
        const amount = typeof value === 'function' ? value() : value;
        if (amount) blur(amount);
        draw(front, step.key, step.code, amount ? blurred : null);
        swap();
        if (pass === step.name || pass === 'body-' + step.name) break;
      }
    }
    draw(null, 'output', () => S.overlay + output, paperTex);
  }
  return {paint, fit, resize: () => { dirty = true; }, get dirty() { return dirty; },
    restore: gradeWallpaper, size: () => [width, height]};
}
