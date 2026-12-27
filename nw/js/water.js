/* STORMWAVE: the studio at night, over still water. The only light in the scene is the studio itself: the real picture of the app
   lights the dark behind it and is mirrored in the water in front, and the water moves when a beat plays. The page works and looks
   finished without this file. © Storm Forge Studios */
(() => {
  const SW = window.SW = window.SW || {}, W = SW.water = { scenes: [], kick: 0, calm: false };
  const VS = `#version 300 es
  in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float; out vec4 o;
  uniform vec2 uR; uniform vec4 uS; uniform vec3 uC; uniform float uT,uW,uA,uK,uL,uPx,uIn,uM,uO,uG,uB,uH; const float uF=.55; uniform sampler2D uP,uQ; uniform vec2 uRip[6]; uniform float uAge[6];
  // uR size in css px, uS studio x,y,w,h, uC camera x,y,distance, uW water line, uA turn, uL light, uK kick
  float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  // the night: midnight blue, violet overhead, cyan to one side and magenta to the other, as the first site had it
  vec3 night(vec3 d){ float up=clamp(d.y,-1.,1.), s=d.x; vec3 c=mix(vec3(.0005,.0010,.0062),vec3(.0003,.0005,.0026),smoothstep(0.,.5,up));
    c+=vec3(.0068,.0022,.0370)*exp(-pow((up-.50)*2.2,2.)-pow(s*1.15,2.));
    c+=vec3(.0000,.0075,.0135)*exp(-pow((s+.70)*1.9,2.)-pow((up-.02)*2.8,2.));
    c+=vec3(.0130,.0003,.0105)*exp(-pow((s-.70)*1.9,2.)-pow((up-.02)*2.8,2.));
    return c; }
  vec3 studio(vec2 uv,float l){ return pow(textureLod(uP,uv,l).rgb,vec3(2.05)); }
  // the light the studio throws: its own nearest colours, softer and wider the further they go. The colours are painted once, by MAP below; here they are only looked up
  vec3 tint(vec2 uv){ vec2 m=1.5*uS.w*uG/uS.zw, z=vec2(textureSize(uQ,0)), p=clamp((uv+m)/(1.+2.*m),0.,1.)*z-.5, i=floor(p), f=p-i, f2=f*f, f3=f2*f; vec2 w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3; vec2 g0=w0+w1, g1=w2+w3, h0=(i-.5+w1/g0)/z, h1=(i+1.5+w3/g1)/z;
    vec3 c=mix(mix(textureLod(uQ,vec2(h1.x,h1.y),0.).rgb,textureLod(uQ,vec2(h0.x,h1.y),0.).rgb,g0.x),mix(textureLod(uQ,vec2(h1.x,h0.y),0.).rgb,textureLod(uQ,vec2(h0.x,h0.y),0.).rgb,g0.x),g0.y); return c*c*2.; }
  vec3 glow(vec2 uv,float reach){ float e=length((uv-clamp(uv,0.,1.))*uS.zw); return tint(uv)*(exp(-e/reach)*.85+exp(-e/(reach*3.4))*.30); }
  void main(){
    vec2 p=vec2(gl_FragCoord.x,uR.y*uPx-gl_FragCoord.y)/uPx; vec3 ro=vec3(uC.xy,uC.z), rd=normalize(vec3(p-uC.xy,-uC.z));
    vec3 c0=vec3(uS.xy+uS.zw*.5,0.), e=vec3(cos(uA),0.,-sin(uA)), m=vec3(sin(uA),0.,cos(uA));
    vec3 col; float y=p.y-uC.y;
    float s0=dot(c0-ro,m)/dot(rd,m); vec3 q0=ro+rd*s0-c0; vec2 uv0=vec2(dot(q0,e)/uS.z,q0.y/uS.w)+.5;
    if(uO>.5){ vec2 hid=abs(uv0-.5)*uS.zw-uS.zw*.5; if(max(hid.x,hid.y)<-9.){ o=vec4(0.,0.,0.,1.); return; } }   // the picture itself covers this: no light is worked out where nobody can see it
    vec3 sky=night(vec3(rd.x*1.5,-rd.y*1.6,rd.z)); float haze=exp(-abs(y)/(uR.y*.10));
    sky+=vec3(.0006,.0014,.0070)*haze; vec3 halo=glow(uv0,uS.w*uG)*2.9*uH*uL; sky+=halo;
    col=sky;
    if(y>0.){
      float t=(uW-uC.y)/(p.y-uC.y); vec3 P=ro+vec3(p-uC.xy,-uC.z)*t; float far=max(t-1.,0.), dist=length(P-ro);
      // long slow swells, small ripples, and a ring from the studio's foot for every kick
      vec2 x=P.xz; float a1=uT*.42, amp=uIn; vec2 n=vec2(0.);
      vec2 k1=vec2(.0036,.0091), k2=vec2(-.0074,.0128), k3=vec2(.0121,.0187), k4=vec2(-.021,.034), k5=vec2(.047,.061);
      n+=k1*3.4*cos(dot(x,k1)-a1); n+=k2*2.3*cos(dot(x,k2)-a1*1.45+1.7); n+=k3*1.35*cos(dot(x,k3)-a1*2.1+.6*sin(x.x*.004));
      float fine=1./(1.+far*1.6); n+=k4*.62*cos(dot(x,k4)-a1*3.1+vn(x*.006)*5.)*fine; n+=k5*.30*cos(dot(x,k5)-a1*4.6+vn(x*.013)*6.)*fine;
      vec2 g=vec2(vn(x*.018+a1*.30),vn(x*.018+7.3-a1*.26))-.5; n+=g*vec2(.026,.044)*fine; n*=amp;
      vec2 foot=vec2(uS.x+uS.z*.5,0.); for(int i=0;i<6;i++){ float ag=uAge[i]; if(ag<0.) continue; vec2 dq=(x-vec2(uRip[i].x,0.))*vec2(1.,1.35); float r=length(dq), fr=ag*430., w=exp(-pow((r-fr)/70.,2.))*exp(-ag*1.7)*uRip[i].y; n+=dq/max(r,1.)*cos((r-fr)*.085)*w*.055; }
      vec3 N=normalize(vec3(-n.x,-1.,-n.y)), I=normalize(P-ro);
      float cosv=clamp(-dot(I,N),0.,1.), F=.035+.965*pow(1.-cosv,4.2);
      float rise=mix(smoothstep(0.,uS.w*.30,p.y-uW),1.,uO), dm=dot(c0-P,m);   // (a sign has no foot in the water: its mirror fades in)
      vec3 R0=reflect(I,N); if(R0.y>0.) R0.y=-R0.y*.4; R0=normalize(R0); float s1=dm/dot(R0,m), near=min(1.,1.+s1/(uS.w*uF)); vec3 refl=night(vec3(R0.x*1.5,-R0.y*1.6,R0.z));
      if(near>0.){
        // the glow is soft, so one look is enough; the light spills a little way behind its foot too, so there is no line where the glass meets the water
        vec3 q=P+R0*max(s1,0.)-c0, bk=refl+glow(vec2(dot(q,e)/uS.z,q.y/uS.w)+.5,uS.w*uG)*2.2*uL*rise, acc=vec3(0.); float W0=0.;
        // the picture in the mirror, a little rough: a few looks up and down blur it the way moving water does
        for(int i=0;i<5;i++){ float f=float(i)-2.; vec3 R=reflect(I,normalize(N+vec3(f*.0016,0.,f*(.0085+.004*far)))); if(R.y>0.) R.y=-R.y*.4; R=normalize(R);
          float s=max(dm/dot(R,m),0.); q=P+R*s-c0; vec2 uv=vec2(dot(q,e)/uS.z,q.y/uS.w)+.5; vec2 in2=smoothstep(vec2(-.012,-.02),vec2(.012,.02),uv)*smoothstep(vec2(-.012,-.02),vec2(.012,.02),1.-uv); float ins=in2.x*in2.y, w=1.-abs(f)*.24; vec3 L=bk;
          if(ins>0.){ vec3 pn=studio(clamp(uv,0.,1.),1.1+min(2.6,s/uS.w*1.7))*3.6*uL*rise; L=mix(bk,mix(bk+pn,pn,uO),ins); } acc+=L*w; W0+=w; }
        refl=mix(refl,acc/W0,near*near*(3.-2.*near)); }
      // a skin of colour on the swells, thin as oil
      float film=dot(n,vec2(9.,26.))+cosv*2.2; vec3 iri=.5+.5*cos(6.2831*(film+vec3(.0,.33,.62))); float crest=smoothstep(.010,.055,length(n));
      refl+=refl*iri*crest*.55; 
      vec3 deep=vec3(.0002,.0005,.0024); vec3 water=deep*(1.+.6*haze)+refl*F*1.35*mix(1.,uM*exp(-max(p.y-uW,0.)/(uS.w*.9)),smoothstep(-6.,30.,p.y-uW));
      water+=glow(vec2(uv0.x,1.),uS.w*.30)*exp(-(p.y-uW)/(uS.w*.42))*.10*uL;
      float edge=smoothstep(uW-mix(40.,14.,uO),uW+mix(26.,6.,uO),p.y); vec3 behind=water+halo*.72; col=mix(mix(sky,behind,smoothstep(0.,uR.y*.06,y)),water+halo*uB*exp(-max(p.y-uW,0.)/(uS.w*.2)),edge);
    }
    col*=1.+uK*.10; 
    // a camera's curve, and grain so the dark never bands
    col=1.-exp(-col*1.9); col=pow(col,vec3(1./2.05)); col=mix(col,col*col*(3.-2.*col),.22); float gr=h1(gl_FragCoord.xy+fract(uT)*61.)-.5; col+=gr*(1.6/255.);
    o=vec4(col,1.);
  }`;
  // the soft light, worked out once for each picture and size, and kept in a texture no bigger than a stamp
  const MAP = `#version 300 es
  precision highp float; out vec4 o; uniform sampler2D uP; uniform vec2 uZ,uN; uniform float uE,uO;
  vec3 soft(vec2 uv,int l){ vec2 z=vec2(textureSize(uP,l)), p=uv*z-.5, i=floor(p), f=p-i, f2=f*f, f3=f2*f; vec2 w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3; vec2 g0=w0+w1, g1=w2+w3, h0=(i-.5+w1/g0+0.)/z, h1=(i+1.5+w3/g1)/z; float L=float(l);
    vec3 a=mix(textureLod(uP,vec2(h1.x,h1.y),L).rgb,textureLod(uP,vec2(h0.x,h1.y),L).rgb,g0.x), b=mix(textureLod(uP,vec2(h1.x,h0.y),L).rgb,textureLod(uP,vec2(h0.x,h0.y),L).rgb,g0.x); return pow(mix(a,b,g0.y),vec3(2.05)); }
  void main(){ vec2 m=1.5*uE/uZ, uv=gl_FragCoord.xy/uN*(1.+2.*m)-m, c=clamp(uv,0.,1.), k=clamp(uv,vec2(.10,.14),vec2(.90,.86)); float e=length((uv-c)*uZ);
    vec3 a=mix(soft(k,4)*.9+soft(mix(k,vec2(.5),.22),5)*.9,soft(mix(k,vec2(.5),.30),6)*1.8,smoothstep(0.,uE*1.5,e)*(1.-.6*uO)); a=mix(a,soft(mix(k,vec2(.5),.12),6)*1.7,.42*(1.-uO)); float g=dot(a,vec3(.3,.5,.2)); a=max(vec3(0.),mix(vec3(g),a,1.9)); o=vec4(sqrt(min(a*.5,1.)),1.); }`;
  const compile = (gl, t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); return null; } return x; };
  const MW = 160, MH = 112;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  class Scene {
    // box: the section; studio: the picture's frame, whose place on the page the light follows
    constructor(box) {
      this.box = box; this.frame = box.querySelector('[data-studio]'); this.canvas = box.querySelector('.water');
      const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', depth: false, stencil: false }); if (!gl) return;
      const v = compile(gl, gl.VERTEX_SHADER, VS), f = compile(gl, gl.FRAGMENT_SHADER, FS); if (!v || !f) { this.gl = null; return; }
      const mf = compile(gl, gl.FRAGMENT_SHADER, MAP), join = fs => { const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, fs); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null; }; const p = this.prog = join(f), q = this.map = mf && join(mf); if (!p || !q) { this.gl = null; return; }
      gl.useProgram(p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.u = {}; for (const n of ['uR', 'uS', 'uC', 'uT', 'uW', 'uA', 'uK', 'uL', 'uPx', 'uP', 'uIn', 'uRip', 'uAge', 'uM', 'uO', 'uG', 'uB', 'uH', 'uQ']) this.u[n] = gl.getUniformLocation(p, n); this.v = {}; for (const n of ['uP', 'uZ', 'uN', 'uE', 'uO']) this.v[n] = gl.getUniformLocation(q, n);
      // ten bits a colour where the device can paint them, eight where it can't
      this.soft = gl.createTexture(); this.fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.soft); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); for (const [k, t] of [[gl.RGB10_A2, gl.UNSIGNED_INT_2_10_10_10_REV], [gl.RGBA8, gl.UNSIGNED_BYTE]]) { gl.texImage2D(gl.TEXTURE_2D, 0, k, MW, MH, 0, gl.RGBA, t, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.soft, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) break; }
      for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
      this.tex = gl.createTexture(); this.rings = Array.from({ length: 6 }, () => [0, 0, -1]); this.ri = 0; this.q = 1; this.slow = 0; this.t = 14; this.last = 0; this.light = 1; this.ready = false; this.on = false; this.turn = 0;
      this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ready = false; this.canvas.classList.remove('up'); this.box.classList.remove('lit'); });
      new ResizeObserver(() => this.fit()).observe(box); new IntersectionObserver(es => { this.on = es[es.length - 1].isIntersecting; this.on && W.wake(); }, { rootMargin: '60px' }).observe(box);
      W.scenes.push(this); this.paint();
    }
    async paint(src) {
      const img = new Image(); img.decoding = 'async'; img.src = src || this.src(); try { await img.decode(); } catch (e) { return; }
      const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); this.fresh = true;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (!this.ready) { this.ready = true; this.fit(); this.draw(performance.now()); requestAnimationFrame(() => { this.canvas.classList.add('up'); this.box.classList.add('lit'); }); } else this.draw(performance.now()); W.wake();
    }
    src() { const cs = getComputedStyle(this.frame), v = cs.getPropertyValue('--light').trim().replace(/^["']|["']$/g, ''); return v || this.frame.dataset.studio; }
    fit() {
      const r = this.box.getBoundingClientRect(), f = this.frame.getBoundingClientRect(), cs = getComputedStyle(this.frame); this.w = r.width; this.h = r.height;
      // the frame's own box, before it was turned: its layout size, about the same middle
      const W0 = this.frame.offsetWidth, H0 = this.frame.offsetHeight; let x = 0, y = 0, n = this.frame; while (n && n !== this.box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } if (n !== this.box) { x = f.left - r.left; y = f.top - r.top; }
      this.s = [x, y, W0, H0]; this.angle = (parseFloat(cs.getPropertyValue('--turn')) || 0) * Math.PI / 180; this.dist = parseFloat(cs.getPropertyValue('--eye')) || 1500;
      const cy = parseFloat(cs.getPropertyValue('--eye-y')) || .5; this.c = [x + W0 * .5, y + H0 * cy, this.dist]; this.line = y + H0 + (parseFloat(cs.getPropertyValue('--gap')) || 10); const num = (k, d) => { const v = parseFloat(cs.getPropertyValue(k)); return isNaN(v) ? d : v; }; this.mirror = num('--mirror', 1); this.solid = num('--solid', 1); this.reach = num('--reach', .15); this.spill = num('--spill', .1); this.halo = num('--halo', 1);
      this.fresh = true; const next = Math.min(1.5, devicePixelRatio || 1) * .72 * this.q, max = 1500; this.px = Math.min(next, max / this.w); const cw = Math.max(2, Math.round(this.w * this.px)), ch = Math.max(2, Math.round(this.h * this.px)); if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
      if (this.ready) this.draw(performance.now());
    }
    ring(x, v) { const k = this.rings[this.ri = (this.ri + 1) % 6]; k[0] = this.s[0] + this.s[2] * x; k[1] = v; k[2] = 0; }
    light1() { const gl = this.gl, v = this.v; this.fresh = false; gl.useProgram(this.map); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, MW, MH); gl.uniform1i(v.uP, 0); gl.uniform2f(v.uZ, this.s[2], this.s[3]); gl.uniform2f(v.uN, MW, MH); gl.uniform1f(v.uE, this.s[3] * this.reach); gl.uniform1f(v.uO, this.solid); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.prog); }
    draw() {
      const gl = this.gl, u = this.u; if (!this.ready || gl.isContextLost()) return; if (this.fresh) this.light1(); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.uniform2f(u.uR, this.w, this.canvas.height / this.px); gl.uniform4f(u.uS, ...this.s); gl.uniform3f(u.uC, ...this.c); gl.uniform1f(u.uT, this.t); gl.uniform1f(u.uW, this.line); gl.uniform1f(u.uA, this.angle + this.turn); gl.uniform1f(u.uK, W.kick); gl.uniform1f(u.uL, this.light); gl.uniform1f(u.uPx, this.px); gl.uniform1f(u.uIn, 1); gl.uniform1f(u.uM, this.mirror); gl.uniform1f(u.uO, this.solid); gl.uniform1f(u.uG, this.reach); gl.uniform1f(u.uB, this.spill); gl.uniform1f(u.uH, this.halo); gl.uniform1i(u.uP, 0); gl.uniform1i(u.uQ, 1);
      gl.uniform2fv(u.uRip, this.rings.flatMap(r => [r[0], r[1]])); gl.uniform1fv(u.uAge, this.rings.map(r => r[2])); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  let raf = 0, prev = 0, seen = 0, gaps = [], bad = 0;
  const loop = now => {
    // this screen's own rhythm, and how often a picture missed it. Two bad spells in a row and the water gets softer, so the page never gets slower
    if (now - seen < 250) gaps.push(now - seen); seen = now;
    if (gaps.length > 140) { const g = gaps.sort((a, b) => a - b), mid = g[70], late = g.filter(x => x > mid * 1.7).length; gaps = []; bad = late > 7 ? bad + 1 : 0; if (bad > 1) { bad = 0; for (const s of W.scenes) if (s.on && s.q > .55) { s.q *= .85; s.fit(); } } }
    if (now - prev < 11.5) { raf = requestAnimationFrame(loop); return; }   // a 120 Hz screen keeps its 120 for scrolling: slow water looks the same at 60
    raf = 0; const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; let any = false; W.kick *= Math.exp(-dt * 7);
    for (const s of W.scenes) if (s.on && s.ready) { any = true; s.t += dt; for (const r of s.rings) if (r[2] >= 0) { r[2] += dt; if (r[2] > 3) r[2] = -1; } s.draw();
      // a slower device gets a softer picture, never a slower page
      s.slow = s.slow * .95 + (dt > .024 ? 1 : 0) * .05; if (s.slow > .5 && s.q > .45) { s.q *= .8; s.slow = 0; s.fit(); } }
    if (any && !W.calm && !document.hidden) raf = requestAnimationFrame(loop);
  };
  W.wake = () => { if (!raf && !W.calm && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  W.hit = (row, v) => { if (W.calm) return; if (row === 0) { W.kick = Math.max(W.kick, v); for (const s of W.scenes) if (s.on && s.ready) s.ring(.5, v); } else if (row === 1) for (const s of W.scenes) if (s.on && s.ready) s.ring(.72, v * .7); W.wake(); };
  W.rest = v => { W.calm = v || still.matches; if (!W.calm) W.wake(); };
  W.add = box => { try { return new Scene(box); } catch (e) { return null; } };
  W.calm = still.matches; still.addEventListener && still.addEventListener('change', () => W.rest(still.matches)); document.addEventListener('visibilitychange', () => W.wake());
})();
