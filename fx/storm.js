/* STORMWAVE: the storm behind the page. A landscape made of sound: every ridge is one instant of what's playing,
   rolling toward you, so time is the way you travel. Our own WebGL2, no libraries. © Storm Forge Studios */
(() => {
  const SW = window.SW = window.SW || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('world');
  const W = SW.world = { ok: false, speed: 1, kick: 0, flash: 0, glitch: 0, rise: 0, scroll: 0, dim: 1, mx: 0, my: 0,
    colours: [[.13, .89, 1], [1, .24, .86], [.54, .36, 1], [1, .71, .29]], bolt() {}, setColours(c) { target = c; } };
  let target = W.colours.map(c => c.slice());
  if (!canvas) return;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { canvas.remove(); return; }

  const COLS = 96, ROWS = 120, BINS = 48;
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const CAM = `uniform vec3 uCam; uniform vec3 uRot; uniform float uAspect, uFov;
    vec4 view(vec3 p){ p-=uCam; float c=cos(uRot.y),s=sin(uRot.y); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
      c=cos(uRot.x);s=sin(uRot.x); p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); c=cos(uRot.z);s=sin(uRot.z); p=vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);
      float n=.1,f=90.; return vec4(p.x*uFov/uAspect,p.y*uFov,(p.z*(f+n)+2.*f*n)/(n-f)*1.,-p.z); }`;
  let sky, land, dust, bolts;
  try {
    sky = prog(`in vec2 a; out vec2 v; void main(){v=a;gl_Position=vec4(a,.9999,1.);}`,
      `in vec2 v; out vec4 o; uniform vec3 uA,uB,uC; uniform float uT,uFlash,uKick,uAspect,uDim,uHor; 
       float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
       float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
       void main(){ vec2 p=vec2(v.x*uAspect,v.y-uHor);
         float c=n(p*1.3+vec2(uT*.05,uT*.02))*.6+n(p*3.1-vec2(uT*.08,0.))*.3+n(p*7.+uT*.1)*.1;
         float up=smoothstep(-.1,1.2,p.y);
         vec3 col=vec3(.020,.027,.051);
         col+=uC*.30*pow(c,2.2)*(1.-up*.4);
         col+=uA*.16*exp(-abs(p.y)*5.)*(1.+uKick*1.3);
         col+=uB*.13*exp(-length(p-vec2(sin(uT*.13)*.9,.2))*1.7);
         col+=mix(uA,vec3(1.),.6)*uFlash*(.25+.9*pow(c,3.))*(.4+up);
         col+=(h(gl_FragCoord.xy+fract(uT))-.5)*.018;
         o=vec4(mix(vec3(.020,.027,.051),col,uDim),1.);}`);
    land = prog(CAM + `
       in vec2 a; uniform sampler2D uH; uniform float uHead,uFrac,uKick,uAmp,uT,uGlitch; out vec2 vG; out float vH,vZ;
       float hs(float n){return fract(sin(n*91.7)*4371.3);}
       void main(){ float row=a.y; float r=mod(uHead-(${ROWS - 1}.-row),${ROWS}.);
         float d=abs(a.x); float hgt=texture(uH,vec2(d*.94+.02,(r+.5)/${ROWS}.)).r;
         float valley=smoothstep(.03,.30,d); float edge=.35+.65*valley;
         float y=(hgt*3.4*uAmp+ (sin(a.x*9.+row*.21)*.5+.5)*.16)*edge + d*d*1.7;
         y*=1.+uKick*.16*(1.-d);
         float z=-(row+ -uFrac)*.42+1.6; float x=a.x*19.;
         x+=(hs(floor(row/5.)+floor(uT*24.))-.5)*uGlitch*3.5;
         vG=vec2(a.x*${COLS / 2}.,row); vH=hgt*edge; vZ=row/${ROWS}.;
         gl_Position=view(vec3(x,y-2.1,z)); }`,
      `in vec2 vG; in float vH,vZ; out vec4 o; uniform vec3 uA,uB,uC,uG; uniform float uKick,uDim,uFlash,uRise;
       float line(float c,float w){float d=abs(fract(c-.5)-.5);float f=fwidth(c);return exp(-pow(d/max(f*w,.0001),1.3))*min(1.,.42/f);}
       void main(){ float z=line(vG.y,.9), x=line(vG.x,.7)*.16; 
         vec3 c=mix(uC,uA,smoothstep(.02,.35,vH)); c=mix(c,uB,smoothstep(.34,.72,vH)); c=mix(c,uG,uRise*smoothstep(.1,.7,vH));
         float fog=pow(1.-vZ,1.35)*smoothstep(0.,.05,vZ);
         vec3 k=c*(z+x)*(.42+vH*2.6+uKick*.3); k+=c*vH*vH*.42; k+=vec3(1.)*pow(vH,3.)*z*.9; k+=uA*uFlash*.14*(1.-vZ);
         vec3 bg=vec3(.020,.027,.051); o=vec4(bg+k*fog*uDim,1.);} `);
    dust = prog(CAM + `in vec3 a; uniform float uT,uTravel,uSize,uSpeed; out float vA; out float vK;
       void main(){ vec3 p=a; p.z=-fract(a.z+uTravel*.012)*46.; p.z=-46.-p.z; p.x*=20.; p.y=p.y*11.-1.4+sin(uT*.6+a.x*30.)*.15;
         gl_Position=view(p); float d=-p.z; gl_PointSize=clamp(uSize*(.6+fract(a.x*77.))/max(d,.6),1.,uSize*.9); vA=smoothstep(46.,30.,d)*smoothstep(.3,2.5,d); vK=fract(a.y*53.); }`,
      `in float vA,vK; out vec4 o; uniform vec3 uA,uB; uniform float uDim,uKick; void main(){ float d=length(gl_PointCoord-.5)*2.; float g=exp(-d*d*3.5);
         o=vec4(mix(uA,mix(uB,vec3(1.),.4),vK)*g*vA*(.45+uKick*.5)*uDim,1.);} `);
    bolts = prog(CAM + `in vec4 a; uniform float uW; out float vS; void main(){ vec4 p=view(a.xyz); p.x+=a.w*uW/uAspect*p.w; p.y+=abs(a.w)*0.; vS=a.w; gl_Position=p; }`,
      `in float vS; out vec4 o; uniform vec3 uA; uniform float uL; void main(){ float g=exp(-abs(vS)*4.5), c=exp(-abs(vS)*34.); o=vec4((uA*g*.55+vec3(1.)*c*1.5)*uL,1.);} `);
  } catch (e) { console.warn('storm off:', e.message); canvas.remove(); return; }

  const buf = (data, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };
  const vao = (pr, b, size) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); const l = gl.getAttribLocation(pr.p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return v; };
  const quad = vao(sky, buf(new Float32Array([-1, -1, 3, -1, -1, 3])), 2);
  const gv = new Float32Array((COLS + 1) * ROWS * 2); let k = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c <= COLS; c++) { gv[k++] = c / COLS * 2 - 1; gv[k++] = r; }
  const idx = new Uint16Array(COLS * (ROWS - 1) * 6); k = 0;
  for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS; c++) { const a = r * (COLS + 1) + c, b = a + COLS + 1; idx[k++] = a; idx[k++] = a + 1; idx[k++] = b; idx[k++] = b; idx[k++] = a + 1; idx[k++] = b + 1; }
  const lv = vao(land, buf(gv), 2); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const DN = innerWidth < 700 ? 260 : 620, dv = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) { dv[i * 3] = Math.random() * 2 - 1; dv[i * 3 + 1] = Math.random(); dv[i * 3 + 2] = Math.random(); }
  const dvao = vao(dust, buf(dv), 3);
  const bb = buf(new Float32Array(4 * 6 * 220), gl.DYNAMIC_DRAW), bvao = vao(bolts, bb, 4);

  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, BINS, ROWS, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(BINS * ROWS));
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, p, v);

  // one instant of sound (or, in silence, a slow swell of its own)
  const row = new Uint8Array(BINS), smooth = new Float32Array(BINS); let head = 0, t = 0, travel = 0, acc = 0;
  function instant() {
    const live = SW.sound && SW.sound.spectrum && SW.sound.spectrum(BINS);
    for (let i = 0; i < BINS; i++) {
      const f = i / BINS;
      const idle = Math.pow(Math.max(0, Math.sin(f * 7 + t * .9) * .5 + Math.sin(f * 17 - t * 1.6) * .3 + Math.sin(f * 31 + t * 2.3) * .2), 1.5) * (.62 + .3 * Math.sin(t * .37 + f * 3));
      const v = live ? live[i] * .98 + idle * .10 : idle * .95;
      smooth[i] += (v - smooth[i]) * (v > smooth[i] ? .75 : .22); row[i] = Math.max(0, Math.min(255, smooth[i] * 255));
    }
    head = (head + 1) % ROWS; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, head, BINS, 1, gl.RED, gl.UNSIGNED_BYTE, row);
  }
  for (let i = 0; i < ROWS; i++) { t += .05; instant(); }

  let list = [];
  W.bolt = (power = 1, x) => {
    if (reduce) return;
    const pts = [], x0 = x == null ? (Math.random() - .5) * 26 : x, z = -16 - Math.random() * 16; let px = x0, y = 15;
    const seg = []; while (y > -1.6) { const nx = px + (Math.random() - .5) * 1.9, ny = y - .35 - Math.random() * .7; seg.push([px, y, nx, ny]); if (Math.random() < .12) { let bx = nx, by = ny; for (let j = 0; j < 5; j++) { const cx = bx + (Math.random() - .3) * 1.5 * (x0 > 0 ? -1 : 1), cy = by - Math.random() * .8; seg.push([bx, by, cx, cy]); bx = cx; by = cy; } } px = nx; y = ny; }
    for (const [a, b, c, d] of seg.slice(0, 70)) pts.push(a, b, z, -1, a, b, z, 1, c, d, z, -1, c, d, z, -1, a, b, z, 1, c, d, z, 1);
    list.push({ d: new Float32Array(pts), l: 1.15 * power }); if (list.length > 4) list.shift(); W.flash = Math.min(1, W.flash + .55 * power);
  };

  let w = 0, h = 0, q = 1, slow = 0, frames = 0, skip = false;
  const fit = () => { const d = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.5) * q; w = canvas.width = Math.max(2, Math.round(innerWidth * d)); h = canvas.height = Math.max(2, Math.round(innerHeight * d)); };
  fit(); let ft; addEventListener('resize', () => { clearTimeout(ft); ft = setTimeout(fit, 120); });

  const cam = { x: 0, y: .6, z: 3, rx: -.1, ry: 0, rz: 0, hor: 0 }; let dim = 1, last = 0;
  // where the camera is through the page: [scroll, height, tilt down, turn, roll]
  const path = [[0, .55, .03, 0, 0], [.14, 1.5, .16, .10, .02], [.30, .15, .00, -.16, -.035], [.46, 2.4, .26, .12, .03], [.60, .9, .08, -.10, 0], [.74, .2, -.03, .06, .02], [.88, 1.6, .17, 0, 0], [1, .15, -.06, 0, 0]];
  const at = s => { let i = 0; while (i < path.length - 2 && s > path[i + 1][0]) i++; const a = path[i], b = path[i + 1]; let f = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))); f = f * f * (3 - 2 * f); return a.map((v, j) => v + (b[j] - v) * f); };

  function draw(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t += dt; frames++;
    if (frames > 40 && !reduce) { slow += ((dt > .026 ? 1 : 0) - slow) * .03; if (slow > .6 && q > .45) { q *= .8; slow = 0; frames = 0; fit(); } }
    const rate = 30 * W.speed; acc += dt * rate; travel += dt * rate * .55; let n = 0;
    while (acc >= 1 && n++ < 6) { acc -= 1; instant(); }
    if (acc > 1) acc = 1;
    W.kick *= Math.pow(.0009, dt); W.flash *= Math.pow(.004, dt); W.glitch *= Math.pow(.02, dt);
    dim += (W.dim - dim) * Math.min(1, dt * 3);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) W.colours[i][j] += (target[i][j] - W.colours[i][j]) * Math.min(1, dt * 3);
    const p = at(W.scroll), e = Math.min(1, dt * 3.2);
    cam.y += (p[1] - W.my * .5 - cam.y) * e; cam.rx += (-p[2] - W.my * .03 - cam.rx) * e; cam.ry += (p[3] + W.mx * .10 - cam.ry) * e; cam.rz += (p[4] + W.mx * .015 - cam.rz) * e; cam.x += (W.mx * 1.2 - cam.x) * e;
    const shake = W.kick * .035 + W.rise * .03, sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake, asp = w / h, fov = (asp < 1 ? 1.05 : 1.35) - W.rise * .28 + W.kick * .03;
    const [A, B, C, G] = W.colours;
    const common = P => { gl.useProgram(P.p); const u = P.u; if (u.uCam) gl.uniform3f(u.uCam, cam.x + sx, cam.y + sy, cam.z); if (u.uRot) gl.uniform3f(u.uRot, -cam.rx, cam.ry, cam.rz); if (u.uAspect) gl.uniform1f(u.uAspect, asp); if (u.uFov) gl.uniform1f(u.uFov, fov);
      if (u.uA) gl.uniform3fv(u.uA, A); if (u.uB) gl.uniform3fv(u.uB, B); if (u.uC) gl.uniform3fv(u.uC, C); if (u.uG) gl.uniform3fv(u.uG, G); if (u.uT) gl.uniform1f(u.uT, t % 1000); if (u.uKick) gl.uniform1f(u.uKick, W.kick); if (u.uFlash) gl.uniform1f(u.uFlash, W.flash); if (u.uDim) gl.uniform1f(u.uDim, dim); if (u.uRise) gl.uniform1f(u.uRise, W.rise); };
    gl.viewport(0, 0, w, h); gl.clearColor(.02, .027, .051, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); common(sky); gl.uniform1f(sky.u.uHor, Math.tan(-p[2]) * -fov); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (list.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); common(bolts); gl.uniform1f(bolts.u.uW, .035); gl.bindVertexArray(bvao); gl.bindBuffer(gl.ARRAY_BUFFER, bb);
      for (const b of list) { b.l -= dt * 2.8; if (b.l > 0) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.d); gl.uniform1f(bolts.u.uL, b.l * (.55 + Math.random() * .45) * dim); gl.drawArrays(gl.TRIANGLES, 0, b.d.length / 4); } } list = list.filter(b => b.l > 0); gl.disable(gl.BLEND); }
    gl.enable(gl.DEPTH_TEST); common(land); gl.uniform1f(land.u.uHead, head); gl.uniform1f(land.u.uFrac, acc); gl.uniform1f(land.u.uAmp, 1 + W.rise * .7); if (land.u.uGlitch) gl.uniform1f(land.u.uGlitch, W.glitch);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindVertexArray(lv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); common(dust); gl.uniform1f(dust.u.uTravel, travel); gl.uniform1f(dust.u.uSize, h * .035); gl.bindVertexArray(dvao); gl.drawArrays(gl.POINTS, 0, DN); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  W.ok = true; document.documentElement.classList.add('storm3d');
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); W.ok = false; document.documentElement.classList.remove('storm3d'); });
  W.frame = draw;
  if (reduce) { draw(0); addEventListener('resize', () => setTimeout(() => draw(0), 200)); }
  else { const loop = now => { requestAnimationFrame(loop); if (document.hidden || !W.ok) return; if (q <= .5 && slow > .5) { skip = !skip; if (skip) return; } draw(now); }; requestAnimationFrame(loop);
    (function wild() { setTimeout(() => { if (!document.hidden && W.speed > .2) W.bolt(.7); wild(); }, 3800 + Math.random() * 6000); })(); }
})();
