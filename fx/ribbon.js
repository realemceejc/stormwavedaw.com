/* STORMWAVE: living sound. One ribbon of liquid chrome runs the length of the page. What's playing travels down it as
   ripples; it passes behind the page, and in front of the app window. Our own WebGL2, no libraries. © Storm Forge Studios */
(() => {
  const SW = window.SW = window.SW || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('world'), front = document.getElementById('front');
  const W = SW.world = { ok: false, speed: 1, kick: 0, flash: 0, glitch: 0, rise: 0, scroll: 0, dim: 1, side: 0, mx: 0, my: 0, hero: 3, copy: .7, heroOn: true,
    colours: [[.13, .89, 1], [1, .24, .86], [.54, .36, 1], [1, .71, .29]], bolt(p = 1) { W.flash = Math.min(1.2, W.flash + .5 * p); }, setColours(c) { target = c; } };
  let target = W.colours.map(c => c.slice());
  if (!canvas) return;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', desynchronized: false });
  if (!gl) { canvas.remove(); front && front.remove(); return; }
  const f2 = front && front.getContext('2d');

  const HIST = 128;
  const VS = `#version 300 es
  precision highp float; in vec2 a; uniform sampler2D uH; uniform vec2 uView; uniform float uT,uFlow,uS,uHero,uSide,uKick,uRise,uGlitch,uHead,uSpan,uWide,uAmp,uCopy,uMode,uCy,uPh,uBig;
  out vec3 vN,vP; out float vV,vU,vE;
  float hs(float n){return fract(sin(n*91.7)*4371.3);}
  // how far round its turns the ribbon is, u screens down the page: quick turns by the app, long lazy ones after
  float ph(float u){ return 5.*min(u,uHero)+2.1*max(0.,u-uHero)+.10*sin(uT*.31+u*1.7); }
  // beside the headline it hangs straight and keeps right, so nothing runs under the words
  float op(float u){ return 1.-smoothstep(uCopy-.10,uCopy+.55,u); }
  vec3 C(float u){ float p=ph(u), late=smoothstep(uHero-.25,uHero+.35,u), asp=uView.x;
    float k=cos(p+.12); k=k*1.9/sqrt(1.+2.61*k*k); float open=op(u); float x=mix(mix(k*(asp<1.?.80:.86),(asp<1.?.90:.70)+(asp<1.?.13:.25)*cos(u*3.7+.2+.12*sin(uT*.23)),open), uSide*.66+cos(p)*.34, late)*asp*(1.+.05*sin(u*7.+uT*.4));
    float s=sin(p+.12); float z=mix(.34-1.30*s*s,-.55-.40*s,late)*min(1.,.45+asp*.45); z=mix(z,-.62,open);
    x+=(.085*sin(u*3.1-uT*1.05)+.036*sin(u*6.3+uT*1.4))*min(asp,1.4); float y=1.-2.*(u-uS); return vec3(x,y,z); }
  // phones: the ribbon lies on its side and travels across the screen like a sound wave
  vec3 H(float s){ float X=s*2.5*max(1.,uView.x*.85), g=.62+.38*cos(s*1.9);
    float y=uCy+uBig*g*(.66*sin(X*1.30-uT*1.45+uPh)+.34*sin(X*2.45+uT*1.05+uPh*1.7));
    return vec3(s*1.55*uView.x,y,.42*cos(X*1.30-uT*1.45+uPh*1.5)-.15); }
  void across(){ float s=a.x*2.-1., v=a.y, X=s*2.5*max(1.,uView.x*.85); vec3 c=H(s), t=normalize(H(s+.01)-H(s-.01));
    float tw=1.05*sin(X*.95-uT*.85+uPh)+.35*sin(X*2.1+uT*.6+uPh)+uRise*3.*sin(X*2.);
    vec3 r=normalize(cross(t,vec3(0.,.05,1.))), q=cross(r,t), N=normalize(cos(tw)*r+sin(tw)*q), n=cross(t,N);
    float age=min(1.,abs(s)*1.5); vec4 h=texture(uH,vec2((uHead-age*(${HIST}.-3.)+.5)/${HIST}.,.5));
    float wide=uWide*(1.+.22*sin(X*1.6+uPh-uT*.5)+.45*h.r+.2*uKick), rip=(sin(abs(X)*17.-uT*13.)*h.g*.05+sin(abs(X)*7.-uT*8.)*h.r*.085)*uAmp;
    vec3 p=c+N*v*wide*.5+n*(rip-(v*v-.33)*.3*wide); p.x+=(hs(floor(X*16.)+floor(uT*22.))-.5)*uGlitch*.3;
    float d=(cos(abs(X)*17.-uT*13.)*h.g*.85+cos(abs(X)*7.-uT*8.)*h.r*.6)*uAmp*.5;
    vN=normalize(cross(normalize(t+n*d),normalize(N-n*v*1.2))); vP=p; vV=v; vU=X*.34+uPh-uT*.10; vE=h.r+h.g*.6;
    float f=3.4, w=(f-p.z)/f; gl_Position=vec4(p.x/uView.x,p.y,-p.z*.2*w,w); }
  void main(){ if(uMode>.5){ across(); return; } float u=uS-.42+a.x*uSpan, v=a.y; const float e=.006;
    vec3 c=C(u), t=normalize(C(u+e)-C(u-e)); 
    float flat0=3.14159*floor((ph(uCopy+.3)+1.69)/3.14159+.5)+.42*sin(u*2.4+uFlow*.10); float tw=mix(ph(u)+1.69,flat0,op(u))+(sin(u*2.3+uFlow*.16)*.34+sin(u*5.1-uFlow*.11+1.)*.20)*(1.-.75*op(u))+.36*sin(u*2.6-uT*1.05)+uRise*3.*sin(u*4.);
    vec3 r=normalize(cross(t,vec3(0.,.05,1.))), q=cross(r,t); vec3 N=normalize(cos(tw)*r+sin(tw)*q), n=cross(t,N);
    float age=clamp((a.x*uSpan-.42)/1.3,0.,1.); vec4 h=texture(uH,vec2((uHead-age*(${HIST}.-3.)+.5)/${HIST}.,.5));
    float wide=uWide*(1.+.24*sin(u*3.3+1.)+.34*h.r+.14*uKick);
    float rip=(sin(u*64.-uFlow*7.)*h.g*.055+sin(u*23.-uFlow*4.)*h.r*.075+sin(u*140.+v*2.)*h.b*.016)*uAmp;
    float curl=(v*v-.33)*(.30+.22*sin(u*2.7+uFlow*.17));
    vec3 p=c+N*v*wide*.5+n*(rip-curl*wide);
    p.x+=(hs(floor(u*26.)+floor(uT*22.))-.5)*uGlitch*.55;
    // the bend in it, for the light
    vec3 dv=N-n*2.*v*(.30+.22*sin(u*2.7+uFlow*.17))*2.; float d=(cos(u*64.-uFlow*7.)*h.g*.055*64.+cos(u*23.-uFlow*4.)*h.r*.075*23.)*uAmp*.16;
    vN=normalize(cross(normalize(t+n*d),normalize(dv))); vP=p; vV=v; vU=u; vE=h.r+h.g*.6;
    float f=3.4; float w=(f-p.z)/f; gl_Position=vec4(p.x/uView.x,p.y,-p.z*.2*w,w); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vN,vP; in float vV,vU,vE; out vec4 o; uniform vec3 uA,uB,uC,uG; uniform float uFlow,uDim,uFlash,uKick,uFront,uRise;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec3 film(float t){ vec3 k=.5+.5*cos(6.2831*(t+vec3(0.,.34,.67))); k*=k; return (uA*k.x+uB*k.y+uC*k.z)/(k.x+k.y+k.z+.12)*1.12; }
  void main(){
    if(uFront>.5&&vP.z<.0) discard;
    
    vec3 N=normalize(vN);
    vec2 q=vec2(vU*5.2,vV*1.15); float a1=n2(q+vec2(uFlow*.12,-uFlow*.05)); vec2 qq=q*1.7+vec2(a1*2.6,-a1*1.9); float a2=n2(qq), a3=n2(qq*2.1+4.);
    N=normalize(N+vec3(a1-.5,a2-.5,a3-.5)*vec3(.85,.85,.35));
    vec3 V=normalize(vec3(0.,0.,3.4)-vP); float nv=abs(dot(N,V)); vec3 R=reflect(-V,N);
    // a dark studio: long soft lights over it and to the sides
    float key=smoothstep(.55,.98,dot(R,normalize(vec3(-.35,.85,.45)))), rim=smoothstep(.62,.99,dot(R,normalize(vec3(.9,.1,.35)))), low=smoothstep(.70,1.,dot(R,normalize(vec3(-.6,-.7,.4))));
    float bands=pow(.5+.5*sin(R.y*5.2+R.x*3.1+a2*4.4),3.); float fres=pow(1.-nv,2.6);
    vec3 col=film(nv*.92+a1*.62+vU*.18+uFlow*.02);
    vec3 lit=mix(vec3(.95,.97,1.),col,.38); vec3 k=col*(.12+bands*.92+fres*.70)+lit*(key*.80+rim*.55+low*.30)+lit*bands*bands*.16+uG*pow(max(0.,a3-.62),1.5)*1.2;
    k*=.86+.5*vE+.22*uKick; k+=col*uFlash*.55+vec3(1.)*uRise*bands*.35;
    float deep=clamp(1.+vP.z*.50,.30,1.12); k*=deep; k=k/(1.+k*.28)*1.18; k*=uDim;
    float edge=smoothstep(1.,1.-fwidth(vV)*1.6,abs(vV)); o=vec4(k*edge,edge); }`;
  const make = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  let P, U = {};
  const flat = !!document.documentElement.dataset.waves, phone = () => flat || innerWidth <= 760;
  const LONG = innerWidth <= 760 ? 300 : 460, ACR = 14;
  function setup() {
    P = gl.createProgram(); gl.attachShader(P, make(gl.VERTEX_SHADER, VS)); gl.attachShader(P, make(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
    gl.useProgram(P); for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i).name; U[n] = gl.getUniformLocation(P, n); }
    const v = new Float32Array((LONG + 1) * (ACR + 1) * 2), idx = new Uint16Array(LONG * ACR * 6); let k = 0;
    for (let i = 0; i <= LONG; i++) for (let j = 0; j <= ACR; j++) { v[k++] = i / LONG; v[k++] = j / ACR * 2 - 1; } k = 0;
    for (let i = 0; i < LONG; i++) for (let j = 0; j < ACR; j++) { const a = i * (ACR + 1) + j, b = a + ACR + 1; idx.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, HIST, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(HIST * 4));
    for (const [p, q] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, q);
  }
  try { setup(); } catch (e) { console.warn('ribbon off:', e.message); canvas.remove(); front && front.remove(); return; }

  // ---- size: sharp enough, never more than the screen can keep up with ----
  let q = 1, w = 0, h = 0, cw = 0, ch = 0;
  const fit = () => { cw = canvas.clientWidth || innerWidth; ch = canvas.clientHeight || innerHeight; const d = Math.min(devicePixelRatio || 1, innerWidth <= 760 ? 1.75 : 1.5) * q; w = Math.max(2, Math.round(cw * d)); h = Math.max(2, Math.round(ch * d)); canvas.width = w; canvas.height = h; if (front) { front.width = w; front.height = h; } };
  fit(); let ft; addEventListener('resize', () => { clearTimeout(ft); ft = setTimeout(() => { if (canvas.clientWidth !== cw || Math.abs(canvas.clientHeight - ch) > 2) fit(); }, 160); });

  const row = new Uint8Array(4), sm = [0, 0, 0]; let head = 0, hacc = 0, t = 0, flow = 0, last = 0, dim = 1, side = 0, sc = 0, shown = false, bare = false;
  function listen() {
    const s = SW.sound && SW.sound.spectrum && SW.sound.spectrum(24); let v = [0, 0, 0];
    if (s) { for (let i = 0; i < 24; i++) v[i < 7 ? 0 : i < 15 ? 1 : 2] += s[i]; v = [v[0] / 5, v[1] / 5, v[2] / 4]; }
    for (let i = 0; i < 3; i++) { sm[i] += (Math.min(1, v[i]) - sm[i]) * (v[i] > sm[i] ? .8 : .28); row[i] = sm[i] * 255; } row[3] = 255;
    head = (head + 1) % HIST; gl.texSubImage2D(gl.TEXTURE_2D, 0, head, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, row);
  }
  // the screen's own beat, so 60, 90 and 120 Hz screens are each judged by their own
  let best = 1 / 30, slow = 0, n = 0;
  function pace(dt) { n++; if (dt > .004 && dt < best) best += (dt - best) * .2; else best += (1 / 30 - best) * .0002; if (n < 50) return; slow += ((dt > best * 1.6 ? 1 : 0) - slow) * .03; if (slow > .35 && q > .5) { q = Math.max(.5, q * .82); slow = 0; n = 0; fit(); } }

  function draw(now) {
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now; if (!reduce) pace(dt);
    t += dt; flow += dt * W.speed; hacc += dt * 62 * Math.max(.15, W.speed); let k = 0; while (hacc >= 1 && k++ < 4) { hacc -= 1; listen(); } if (hacc > 1) hacc = 0;
    W.kick *= Math.pow(.0012, dt); W.flash *= Math.pow(.012, dt); W.glitch *= Math.pow(.02, dt);
    const e = Math.min(1, dt * 3.2); dim += (W.dim - dim) * e; side += (W.side - side) * Math.min(1, dt * 1.9); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) W.colours[i][j] += (target[i][j] - W.colours[i][j]) * e;
    sc = scrollY / ch;
    const asp = w / h, span = 1.95, [A, B, C, G] = W.colours, u = U;
    gl.viewport(0, 0, w, h); gl.uniform2f(u.uView, asp, 1); gl.uniform1f(u.uT, (reduce ? flow : t) % 6283); gl.uniform1f(u.uFlow, flow); gl.uniform1f(u.uS, sc * .62 - W.my * .008); gl.uniform1f(u.uHero, W.hero * .62); gl.uniform1f(u.uCopy, W.copy); gl.uniform1f(u.uSide, side + W.mx * .02);
    gl.uniform1f(u.uKick, W.kick); gl.uniform1f(u.uRise, W.rise); if (u.uGlitch) gl.uniform1f(u.uGlitch, W.glitch); gl.uniform1f(u.uHead, head); gl.uniform1f(u.uSpan, span); gl.uniform1f(u.uAmp, asp < 1 ? .7 : 1);
    gl.uniform3fv(u.uA, A); gl.uniform3fv(u.uB, B); gl.uniform3fv(u.uC, C); gl.uniform3fv(u.uG, G); gl.uniform1f(u.uDim, dim); gl.uniform1f(u.uFlash, W.flash);
    // phones: only the waves that are on the screen are drawn, and nothing at all between them
    if (phone()) {
      const on = (W.bands || []).map(b => { const y = b.at(scrollY); return { y: 1 - 2 * y / ch, big: b.big, y0: y }; }).filter(b => b.y0 > -b.big * ch * .5 - 90 && b.y0 < ch + b.big * ch * .5 + 90);
      if (shown && f2) { f2.clearRect(0, 0, w, h); shown = false; }
      if (!on.length) { if (!bare) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); bare = true; } return; } bare = false;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(u.uMode, 1); gl.uniform1f(u.uFront, 0); gl.uniform1f(u.uDim, 1); gl.uniform1f(u.uT, flow % 6283);
      for (const b of on) for (const [ph, wd] of [[2.5, .15], [0, .24]]) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(u.uCy, b.y); gl.uniform1f(u.uBig, b.big); gl.uniform1f(u.uPh, ph); gl.uniform1f(u.uWide, wd * Math.min(1.15, 844 / ch)); gl.drawElements(gl.TRIANGLES, LONG * ACR * 6, gl.UNSIGNED_SHORT, 0); }
      return;
    }
    gl.uniform1f(u.uMode, 0);
    const wide = asp < 1 ? .26 : .40, count = LONG * ACR * 6;
    const go = () => { gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u.uWide, wide); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); };
    if (f2 && W.heroOn) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1f(u.uFront, 1); go(); f2.globalCompositeOperation = 'copy'; f2.drawImage(canvas, 0, 0); shown = true; }
    else if (f2 && shown) { f2.clearRect(0, 0, w, h); shown = false; }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1f(u.uFront, 0);
    go();
  }
  W.ok = true; W.draw = draw; W.quality = () => q; document.documentElement.classList.add('ribbon');
  const off = () => { W.ok = false; document.documentElement.classList.remove('ribbon'); };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); off(); });
  canvas.addEventListener('webglcontextrestored', () => { try { U = {}; setup(); fit(); W.ok = true; document.documentElement.classList.add('ribbon'); } catch (e) { off(); } });
  if (reduce) { W.speed = .4; const loop = now => { requestAnimationFrame(loop); if (!document.hidden && W.ok) { W.kick = W.flash = W.glitch = 0; draw(now); } }; requestAnimationFrame(loop); }
  else { const loop = now => { requestAnimationFrame(loop); if (!document.hidden && W.ok) draw(now); }; requestAnimationFrame(loop); }
})();
