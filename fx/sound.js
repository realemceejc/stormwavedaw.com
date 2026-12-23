/* STORMWAVE: the page's band. One small studio in the browser: the beat you tap, chords and a lead in its key, and Moves
   that bend it all. Silent until someone asks for sound. © Storm Forge Studios */
(() => {
  const SW = window.SW = window.SW || {};
  const mtof = m => 440 * 2 ** ((m - 69) / 12), rnd = Math.random;
  let ac = null, N = {}, noiseBuf, timer = null, step = 0, bar = 0, nextT = 0, busy = 0, bins, scene = null, hushed = 0;
  const S = SW.sound = { on: false, ready: false, bpm: 140, half: true, notes: [29, 29, 32, 27], pattern: [[], [], [], []], onStep() {}, onKick() {}, onState() {}, onMove() {} };
  const g = (v = 1) => { const n = ac.createGain(); n.gain.value = v; return n; };
  const shape = a => { const c = new Float32Array(513); for (let i = 0; i < 513; i++) c[i] = Math.tanh(a * (i / 256 - 1)) / Math.tanh(a); const w = ac.createWaveShaper(); w.curve = c; return w; };

  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    N.drums = g(1); N.bass = g(1); N.pad = g(0); N.arp = g(0); N.pre = g(1); N.sum = g(1); N.ui = g(.5);
    N.duck = g(1);   // the kick moves the chords out of its way
    N.pad.connect(N.duck); N.arp.connect(N.duck); N.duck.connect(N.sum); N.drums.connect(N.sum); N.bass.connect(N.sum);
    N.lp = ac.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.frequency.value = 700; N.lp.Q.value = .8;
    N.hp = ac.createBiquadFilter(); N.hp.type = 'highpass'; N.hp.frequency.value = 18; N.hp.Q.value = .9;
    N.sum.connect(N.lp).connect(N.hp).connect(N.pre);
    // stutter: a loop that's always listening; shut its ear and open its mouth and it repeats the last slice
    N.dry = g(1); N.ear = g(1); N.loop = ac.createDelay(1); N.fb = g(0); N.mouth = g(0); N.mix = g(1);
    N.pre.connect(N.dry).connect(N.mix); N.pre.connect(N.ear).connect(N.loop); N.loop.connect(N.fb).connect(N.loop); N.loop.connect(N.mouth).connect(N.mix);
    // tape: a delay that grows drags the pitch down with it
    N.tape = ac.createDelay(2); N.tapeOut = g(1); N.mix.connect(N.tape).connect(N.tapeOut);
    // throw: echoes that bounce side to side
    N.send = g(0); N.eL = ac.createDelay(2); N.eR = ac.createDelay(2); N.efb = g(.55); N.elp = ac.createBiquadFilter(); N.elp.frequency.value = 2600; const pl = ac.createStereoPanner(), pr = ac.createStereoPanner(); pl.pan.value = -.75; pr.pan.value = .75;
    N.ehp = ac.createBiquadFilter(); N.ehp.type = 'highpass'; N.ehp.frequency.value = 260; N.mix.connect(N.send).connect(N.ehp).connect(N.eL); N.eL.connect(N.elp).connect(N.eR); N.eR.connect(N.efb).connect(N.eL); N.eL.connect(pl); N.eR.connect(pr); N.echo = g(1.15); pl.connect(N.echo); pr.connect(N.echo);
    // a room
    const len = ac.sampleRate * 2.2, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); for (let i = 0; i < len; i++) b[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    N.room = ac.createConvolver(); N.room.buffer = ir; N.roomIn = g(.22); N.duck.connect(N.roomIn).connect(N.room); N.roomOut = g(.8); N.room.connect(N.roomOut).connect(N.sum);
    N.fx = g(1);
    N.master = g(0); N.comp = ac.createDynamicsCompressor(); N.comp.threshold.value = -12; N.comp.ratio.value = 5; N.comp.attack.value = .004; N.comp.release.value = .12;
    N.tapeOut.connect(N.comp); N.echo.connect(N.comp); N.fx.connect(N.comp); N.lim = ac.createDynamicsCompressor(); N.lim.threshold.value = -8; N.lim.knee.value = 2; N.lim.ratio.value = 20; N.lim.attack.value = .001; N.lim.release.value = .08; N.trim = g(.62); N.soft = shape(1.3); N.comp.connect(N.trim).connect(N.lim).connect(N.soft).connect(N.master); N.ui.connect(ac.destination);
    N.an = ac.createAnalyser(); N.an.fftSize = 2048; N.an.smoothingTimeConstant = .55; N.an.minDecibels = -78; N.an.maxDecibels = -16; bins = new Uint8Array(N.an.frequencyBinCount);
    N.master.connect(N.an); N.master.connect(ac.destination); S.out = N.master; S.ready = true;
    if (scene) S.scene(scene, 0);
  }
  const env = (n, t, a, p, d) => { n.gain.setValueAtTime(.0001, t); n.gain.exponentialRampToValueAtTime(Math.max(.0002, p), t + a); n.gain.exponentialRampToValueAtTime(.0001, t + d); };
  const noise = (t, type, f, p, d, to, q, f2) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = g(0); s.buffer = noiseBuf; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); if (q) b.Q.value = q; env(e, t, .002, p, d); s.connect(b).connect(e).connect(to || N.drums); s.start(t, rnd()); s.stop(t + d + .05); };
  const osc = (type, t, d, to) => { const o = ac.createOscillator(); o.type = type; o.connect(to); o.start(t); o.stop(t + d); return o; };

  const hits = [
    t => { const e = g(0); env(e, t, .002, 1, .34); e.connect(N.drums); const o = osc('sine', t, .4, e); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(47, t + .11); noise(t, 'highpass', 3000, .22, .012);
      N.duck.gain.cancelScheduledValues(t); N.duck.gain.setValueAtTime(.42, t); N.duck.gain.linearRampToValueAtTime(1, t + .26); },
    t => { noise(t, 'bandpass', 2100, .75, .19, null, .8); noise(t, 'highpass', 5200, .22, .12); const e = g(0); env(e, t, .002, .34, .12); e.connect(N.drums); const o = osc('triangle', t, .2, e); o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(165, t + .08); },
    (t, j) => noise(t, 'highpass', 8200, j % 4 === 0 ? .30 : .18, .042),
    t => { const n = S.notes[bar % 4], len = S.half ? .95 : .46, e = g(0), sh = shape(2.2); env(e, t, .004, .55, len); sh.connect(e).connect(N.bass); const o = osc('sine', t, len + .05, sh); o.frequency.setValueAtTime(mtof(n + 12), t); o.frequency.exponentialRampToValueAtTime(mtof(n), t + .05); },
  ];
  const lead = [0, 7, 12, 15, 19, 15, 12, 7, 3, 10, 12, 17, 15, 12, 10, 7];
  function chords(t, dur) {
    const r = S.notes[bar % 4] + 24;
    for (const [i, n] of [0, 7, 12, 15, 22].entries()) { const e = g(0), f = ac.createBiquadFilter(), p = ac.createStereoPanner(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + dur * .5); f.frequency.linearRampToValueAtTime(600, t + dur * 1.05); p.pan.value = (i - 2) * .35;
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.06, t + .25); e.gain.setValueAtTime(.06, t + dur * .85); e.gain.linearRampToValueAtTime(0, t + dur * 1.12); f.connect(e).connect(p).connect(N.pad);
      for (const c of [-7, 7]) { const o = osc('sawtooth', t, dur * 1.15, f); o.frequency.value = mtof(r + n); o.detune.value = c; } }
  }
  function pluck(m, t, v = .16, to) { const e = g(0), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(700, t + .3); env(e, t, .003, v, .42); f.connect(e).connect(to || N.arp); for (const [ty, c] of [['triangle', 0], ['sawtooth', 6]]) { const o = osc(ty, t, .5, f); o.frequency.value = mtof(m); o.detune.value = c; } }

  const sixteenth = () => 60 / S.bpm / 4;
  function tick() {
    const d = sixteenth();
    if (nextT < ac.currentTime - .3) nextT = ac.currentTime + .05;   // (a sleeping tab: carry on from now)
    while (nextT < ac.currentTime + .13) {
      const t = nextT, j = step;
      if (t >= hushed) for (let r = 0; r < 4; r++) if (S.pattern[r][j]) { hits[r](t, j); if (r === 0) later(t, S.onKick); }
      if (j === 0) chords(t, d * 16);
      if (j % 2 === 0) pluck(S.notes[bar % 4] + 36 + lead[(j + bar * 6) % 16], t, j % 8 === 0 ? .17 : .11);
      later(t, () => S.onStep(j)); step = (step + 1) % 16; if (step === 0) bar++; nextT += d;
    }
  }
  const later = (t, f) => setTimeout(f, Math.max(0, (t - ac.currentTime) * 1000));
  const nextBar = (min = .12) => { let t = nextT + ((16 - step) % 16) * sixteenth(); while (t < ac.currentTime + min) t += 16 * sixteenth(); return t; };
  const ramp = (p, v, s = .35) => { const t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, s); };

  S.start = async () => { try { if (!ac) build(); if (ac.state !== 'running') await ac.resume(); } catch (e) { return false; } if (S.on) return true;
    S.on = true; step = 0; bar = 0; hushed = 0; nextT = ac.currentTime + .06; ramp(N.master.gain, .78, .12); clearInterval(timer); timer = setInterval(tick, 25); S.onState(true); return true; };
  S.stop = () => { if (!S.on) return; S.on = false; clearInterval(timer); ramp(N.master.gain, 0, .06); S.onState(false); };
  S.toggle = () => S.on ? (S.stop(), Promise.resolve(false)) : S.start();
  S.hit = (r, j) => { if (ac && !S.on) { ramp(N.master.gain, .78, .01); hits[r](ac.currentTime + .01, j); } };
  S.scene = (s, time = .5) => { scene = s; if (!S.ready) return; ramp(N.lp.frequency, s.cut, time); ramp(N.drums.gain, s.drums, time); ramp(N.bass.gain, s.bass ?? s.drums, time); ramp(N.pad.gain, s.pad, time); ramp(N.arp.gain, s.arp, time); };
  S.spectrum = n => { if (!S.on) return null; N.an.getByteFrequencyData(bins); const o = S._o || (S._o = new Float32Array(n)), hz = ac.sampleRate / 2 / bins.length;
    for (let i = 0; i < n; i++) { const lo = 34 * (9500 / 34) ** (i / n), hi = 34 * (9500 / 34) ** ((i + 1) / n); let a = Math.floor(lo / hz), b = Math.max(a + 1, Math.ceil(hi / hz)), m = 0; for (; a < b && a < bins.length; a++) m = Math.max(m, bins[a]); o[i] = (m / 255) ** 1.7 * (.72 + i / n * .75); } return o; };
  // little sounds for the page, always notes that fit
  const penta = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24]; let pi = 0;
  S.blip = (i = pi++) => { if (S.on) pluck(S.notes[bar % 4] + 48 + penta[Math.abs(i) % penta.length], ac.currentTime, .10, N.ui); };
  S.zap = (v = .3) => { if (S.on) noise(ac.currentTime, 'bandpass', 900, v, .5, N.ui, 1.2, 5200); };
  S.boom = () => { if (!S.on) return; slam(ac.currentTime + .01); };

  function slam(t) { const e = g(0); env(e, t, .003, .95, 1.5); e.connect(N.fx); const o = osc('sine', t, 1.6, e); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(29, t + .5); noise(t, 'highpass', 4200, .34, 1.3, N.fx); noise(t, 'lowpass', 900, .5, .4, N.fx); }
  const hush = (from, to) => { N.pre.gain.setValueAtTime(1, from); N.pre.gain.linearRampToValueAtTime(0, from + .012); N.pre.gain.setValueAtTime(0, to - .004); N.pre.gain.linearRampToValueAtTime(1, to); };
  const W = () => SW.world || {};
  const MOVES = {
    build() { const d = sixteenth(), end = nextBar(d * 14), from = ac.currentTime + .02, L = end - from, rest = d * 2;
      N.hp.frequency.setValueAtTime(18, from); N.hp.frequency.exponentialRampToValueAtTime(900, end - rest); N.hp.frequency.setValueAtTime(18, end);
      noise(from, 'bandpass', 300, .5, L - rest, N.fx, 1.1, 7000);
      const s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = g(0); s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.Q.value = 1.4; b.frequency.setValueAtTime(260, from); b.frequency.exponentialRampToValueAtTime(8000, end - rest); e.gain.setValueAtTime(.0001, from); e.gain.exponentialRampToValueAtTime(.42, end - rest); e.gain.linearRampToValueAtTime(0, end - rest + .02); s.connect(b).connect(e).connect(N.fx); s.start(from); s.stop(end);
      for (let t = nextT; t < end - rest; ) { const p = (t - from) / L; noise(t, 'bandpass', 1500 + p * 1800, .16 + p * .4, .09, N.fx, .8); t += p < .5 ? d * 2 : p < .75 ? d : d / 2; }
      hush(end - rest, end); slam(end); const t0 = performance.now(); const iv = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / (L * 1000)); W().rise = p * p; W().speed = 1 + p * p * 3.4; if (p >= 1) { clearInterval(iv); W().rise = 0; W().speed = 1; strike(3); } }, 30); return end; },
    slam() { const d = sixteenth(), end = nextBar(d * 5), from = Math.max(ac.currentTime + .02, end - d * 4); hush(from, end); slam(end); later(from, () => { W().speed = .06; }); later(end, () => { W().speed = 1; strike(3); }); return end; },
    tape() { const t = ac.currentTime + .03, T = 1.05, end = nextBar(T + .35), c = new Float32Array(64); for (let i = 0; i < 64; i++) { const x = i / 63; c[i] = x * x * T / 2; } N.tape.delayTime.setValueAtTime(0, t); N.tape.delayTime.setValueCurveAtTime(c, t, T); N.tapeOut.gain.setValueAtTime(1, t + T * .72); N.tapeOut.gain.linearRampToValueAtTime(0, t + T); N.tape.delayTime.setValueAtTime(0, t + T + .02); N.tapeOut.gain.setValueAtTime(0, end - .005); N.tapeOut.gain.linearRampToValueAtTime(1, end);
      const t0 = performance.now(); const iv = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / (T * 1000)); W().speed = Math.max(.02, 1 - p); if (p >= 1) clearInterval(iv); }, 30); later(end, () => { W().speed = 1; strike(1); }); return end; },
    stutter() { const d = sixteenth(), t = ac.currentTime + .02, end = nextBar(d * 6); N.loop.delayTime.setValueAtTime(d, t); for (const [p, v] of [[N.ear, 0], [N.dry, 0], [N.fb, 1], [N.mouth, 1]]) { p.gain.setValueAtTime(1 - v, t); p.gain.linearRampToValueAtTime(v, t + .004); p.gain.setValueAtTime(v, end - .004); p.gain.linearRampToValueAtTime(1 - v, end); }
      const mid = t + (end - t) * .5; N.loop.delayTime.setValueAtTime(d / 2, mid); N.loop.delayTime.setValueAtTime(d / 4, t + (end - t) * .8);
      let n = 0; const iv = setInterval(() => { W().glitch = 1; document.documentElement.classList.toggle('glitch', n++ % 2 === 0); if (ac.currentTime > end) { clearInterval(iv); document.documentElement.classList.remove('glitch'); } }, d * 500); return end; },
    throw() { const d = sixteenth(), t = ac.currentTime + .02, L = d * 4; for (const x of [N.eL, N.eR]) x.delayTime.setValueAtTime(d * 3, t); N.send.gain.setValueAtTime(0, t); N.send.gain.linearRampToValueAtTime(.75, t + .02); N.send.gain.setValueAtTime(.75, t + L); N.send.gain.linearRampToValueAtTime(0, t + L + .03); N.dry.gain.setValueAtTime(1, t + L); N.dry.gain.linearRampToValueAtTime(0, t + L + .02); const end = nextBar(L + d * 8); N.dry.gain.setValueAtTime(0, end - .005); N.dry.gain.linearRampToValueAtTime(1, end);
      for (let i = 1; i < 6; i++) later(t + L + i * d * 3 * .9, () => { W().kick = 1 - i * .15; W().bolt && W().bolt(.8 - i * .12, (i % 2 ? -1 : 1) * 9); }); later(end, () => strike(1)); return end; },
  };
  const strike = n => { const w = W(); w.kick = 1; w.flash = 1; for (let i = 0; i < n; i++) w.bolt && w.bolt(1.1, (i - (n - 1) / 2) * 11 + (rnd() - .5) * 4); document.documentElement.classList.add('struck'); setTimeout(() => document.documentElement.classList.remove('struck'), 420); };
  S.strike = strike;
  S.move = async name => { if (!S.on && !await S.start()) return 0; if (ac.currentTime < busy) return 0; const end = MOVES[name](); busy = end + .05; S.onMove(name, end - ac.currentTime); return end - ac.currentTime; };
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.on) { S._was = true; S.stop(); } else if (!document.hidden && S._was) { S._was = false; S.start(); } });
})();
