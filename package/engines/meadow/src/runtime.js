// Zestier Breeze meadow engine: minimal WebGL 2 pass runner.
// Full-screen fragment passes into half-float targets. Textures follow the
// conventions the meadow shaders were written for: media uploads are flipped
// (row 0 = bottom), not premultiplied and never colour converted; float
// parameter tables are read with texelFetch.
const VERTEX = '#version 300 es\nin vec2 position;void main(){gl_Position=vec4(position,0.,1.);}';

function createRuntime(canvas, {preserve = true} = {}) {
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: true, preserveDrawingBuffer: preserve, powerPreference: 'high-performance'});
  if (!gl) throw Error('WebGL 2 unavailable');
  if (!gl.getExtension('EXT_color_buffer_float')) throw Error('Floating point framebuffers required');
  gl.getExtension('OES_texture_float_linear');
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function shader(type, code) {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    return s;
  }
  const vertex = shader(gl.VERTEX_SHADER, VERTEX);
  const programs = new Map();
  function program(key, body) {
    let p = programs.get(key);
    if (p) return p;
    const code = typeof body === 'function' ? body() : body;
    const fragment = shader(gl.FRAGMENT_SHADER, '#version 300 es\n' + code);
    const handle = gl.createProgram();
    gl.attachShader(handle, vertex);
    gl.attachShader(handle, fragment);
    gl.bindAttribLocation(handle, 0, 'position');
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS) && !gl.isContextLost())
      throw Error(key + '\n' + gl.getProgramInfoLog(handle) + '\n' + gl.getShaderInfoLog(fragment));
    gl.deleteShader(fragment);
    const uniforms = [];
    const n = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(handle, i);
      uniforms.push({name: info.name.replace(/\[0\]$/, ''), type: info.type, size: info.size,
        location: gl.getUniformLocation(handle, info.name)});
    }
    p = {handle, uniforms};
    programs.set(key, p);
    return p;
  }

  const empty = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, empty);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

  function sampling(filter) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  // A render target keeps its pixels until its size changes.
  function target(width = 1, height = 1) {
    const t = {texture: null, fbo: gl.createFramebuffer(), width: 0, height: 0};
    t.setSize = (w, h) => {
      w = Math.max(1, w | 0); h = Math.max(1, h | 0);
      if (w === t.width && h === t.height && t.texture) return;
      if (t.texture) gl.deleteTexture(t.texture);
      t.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      sampling(gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
      t.width = w; t.height = h;
    };
    t.dispose = () => { gl.deleteTexture(t.texture); gl.deleteFramebuffer(t.fbo); t.texture = null; };
    t.setSize(width, height);
    return t;
  }
  // Image, canvas or video. Call upload() again for new frames.
  function media(source) {
    const t = {texture: gl.createTexture(), source};
    t.upload = () => {
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, t.source);
      sampling(gl.LINEAR);
    };
    t.dispose = () => gl.deleteTexture(t.texture);
    t.upload();
    return t;
  }
  // RGBA float table, 256 texels wide.
  function table(values) {
    const h = Math.max(1, Math.ceil(values.length / 1024));
    const data = new Float32Array(h * 1024);
    data.set(values);
    const t = {texture: gl.createTexture(), width: 256, height: h};
    t.update = (v) => {
      data.fill(0); data.set(v);
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, h, gl.RGBA, gl.FLOAT, data);
    };
    gl.bindTexture(gl.TEXTURE_2D, t.texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 256, h);
    sampling(gl.NEAREST);
    t.update(values);
    t.dispose = () => gl.deleteTexture(t.texture);
    return t;
  }
  function setSize(w, h) {
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }
  // Draw one full-screen pass. dest = target or null (the canvas).
  function draw(dest, key, body, values) {
    const p = program(key, body);
    gl.useProgram(p.handle);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest ? dest.fbo : null);
    const w = dest ? dest.width : gl.drawingBufferWidth, h = dest ? dest.height : gl.drawingBufferHeight;
    gl.viewport(0, 0, w, h);
    let unit = 0;
    for (const u of p.uniforms) {
      let v = values[u.name];
      if (typeof v === 'function') v = v();
      if (u.type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v?.texture || v || empty);
        gl.uniform1i(u.location, unit++);
        continue;
      }
      if (v === undefined || v === null) continue;
      if (v.toArray) v = v.toArray();
      switch (u.type) {
        case gl.FLOAT: u.size > 1 ? gl.uniform1fv(u.location, v) : gl.uniform1f(u.location, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.location, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.location, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.location, v); break;
        case gl.INT: case gl.BOOL: u.size > 1 ? gl.uniform1iv(u.location, v) : gl.uniform1i(u.location, +v); break;
        case gl.INT_VEC4: gl.uniform4iv(u.location, v); break;
      }
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  return {gl, gpu, canvas, maxTexture, program, target, media, table, setSize, draw,
    dispose: () => { for (const p of programs.values()) gl.deleteProgram(p.handle); programs.clear(); }};
}
