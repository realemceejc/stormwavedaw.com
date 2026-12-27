/* STORMWAVE: a small drum machine for the page. It plays STORMWAVE's own drums, basses and grooves: eight bars as the app writes
   them, a different take of each drum every time, and hits that land the way hands do. Silent until someone asks, one sound at a
   time, and it stops when you leave. © Storm Forge Studios. Recordings in the public domain: Virtuosity Drums, Big Rusty Drums,
   Black And Blue Basses. */
(() => {
  const SW = window.SW = window.SW || {}, D = window.SW_BEATS, KEYS = ['trap', 'boombap', 'rnb', 'pop'], BARS = 8;
  const S = SW.sound = { state: 'stopped', mute: [false, false, false, false], bpm: 142, kit: 'trap', level: 1, bars: BARS, bar: 0, at: () => null, onStep() {}, onHit() {}, onState() {}, onMove() {} };
  let ac = null, N = null, timer = 0, step = 0, bar = 0, nextT = 0, stopAt = 0, busy = 0, stopTimer = 0;

  // ---- one thing plays at a time, whoever asks: the beat, the roll, a song, a demo ----
  SW.floor = { now: null, take(who, hush) { const old = this.now; this.now = { who, hush }; if (old && old.who !== who) old.hush(); }, leave(who) { if (this.now && this.now.who === who) this.now = null; } };

  // ---- the kits: fetched when the playground is close, decoded before the first tap ----
  const kits = {}, raw = {};
  const fetchKit = k => raw[k] || (raw[k] = fetch(D.kits[k].file).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).catch(e => { delete raw[k]; throw e; }));
  const decode = SW.decode = async a => { const o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 48000); return new Promise((y, n) => { const p = o.decodeAudioData(a, y, n); if (p && p.catch) p.catch(n); }); };
  const load = k => kits[k] || (kits[k] = fetchKit(k).then(async a => {
    const b = await decode(a.slice(0));
    // a tick at the very start says how much silence this browser's decoder added
    const x = b.getChannelData(0), end = Math.min(x.length, b.sampleRate * .12 | 0); let m = 0, at = 0; for (let i = 0; i < end; i++) if (Math.abs(x[i]) > m) { m = Math.abs(x[i]); at = i; }
    return { ...D.kits[k], buf: b, shift: at / b.sampleRate - D.kits[k].tick, notes: Object.keys(D.kits[k].b).map(Number) };
  }).catch(e => { delete kits[k]; throw e; }));
  S.ready = k => load(k || S.kit).then(() => true, () => false);

  // ---- the path the sound takes ----
  const gain = (c, v = 1) => { const n = c.createGain(); n.gain.value = v; return n; };
  const curve = (c, range, f) => { const n = 8193, y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = f((i / (n - 1) * 2 - 1) * range); const w = c.createWaveShaper(); w.curve = y; const i = gain(c, 1 / range); i.connect(w); return [i, w]; };
  // the drums together get a little warmth: quiet hits pass untouched, the loudest are rounded off by about 2 dB
  const glue = c => curve(c, 4, x => Math.tanh(x * .95) / .95);
  // nothing under -1.5 dB is touched; above it, a soft ceiling
  const ceiling = c => curve(c, 2.5, x => { const a = Math.abs(x), k = .84; return Math.sign(x) * (a < k ? a : k + (1 - k) * Math.tanh((a - k) / (1 - k))); });
  SW.ceiling = ceiling;
  function wire(c, kit, level) {
    const n = { rows: [0, 1, 2, 3].map(i => gain(c, S.mute[i] ? 0 : 1)), out: gain(c, level), duck: gain(c, 1) };
    [n.in, n.warm] = glue(c); for (let i = 0; i < 3; i++) n.rows[i].connect(n.in); n.warm.connect(n.out); n.rows[3].connect(n.duck).connect(n.out); return n;
  }

  // ---- one hit: which take, how hard, and never quite the same twice ----
  const fresh = () => ({ last: {}, r: Math.random });
  const pickTake = (takes, key, mem) => { let k = mem.r() * takes.length | 0; if (takes.length > 1 && mem.last[key] === k) k = (k + 1) % takes.length; mem.last[key] = k; return takes[k]; };
  function hit(c, n, kit, h, t, mem) {
    const [row, v, , vel, , a = 0, len = 0, slide = 0] = h, loose = v === 'h' || v === 'f' || vel < 60, lean = (mem.r() + mem.r() - 1);
    if (v === 'b') return low(c, n, kit, a, vel, len, slide, t, mem);
    const L = kit.v[v]; if (!L) return; let best = L[0]; for (const l of L) if (Math.abs(Math.log(l[0] / vel)) < Math.abs(Math.log(best[0] / vel))) best = l;
    const [at, d, g] = pickTake(best[1], v + best[0], mem), src = c.createBufferSource(), amp = c.createGain(); src.buffer = kit.buf; t += lean * (loose ? .0022 : .0006);
    amp.gain.value = g * vel / best[0] * (1 + (mem.r() - .5) * (loose ? .16 : .06)); src.playbackRate.value = 2 ** (a / 12) * (1 + (mem.r() - .5) * (v === 'k' ? .003 : .012));
    if (v === 'o') mem.open = { amp, end: t + d }; else if ((v === 'h' || v === 'f') && mem.open && mem.open.end > t) { mem.open.amp.gain.setTargetAtTime(0, t, .012); mem.open = null; }
    src.connect(amp).connect(n.rows[row]); src.start(Math.max(0, t), at + kit.shift, d);
    // the bass makes room for the kick
    if (v === 'k') { const p = n.duck.gain, [db, s] = kit.duck, to = 1 - (1 - 10 ** (-db / 20)) * Math.min(1, vel / 110); p.cancelScheduledValues(t); p.setValueAtTime(to, t); p.setTargetAtTime(1, t + .012, s); }
  }
  // the bass: one note at a time. Overlapping notes slide, the way an 808 does
  function low(c, n, kit, note, vel, len, slide, t, mem) {
    const d = Math.max(.09, len * 15 / S.bpm), near = kit.notes.reduce((a, b) => Math.abs(b - note) < Math.abs(a - note) ? b : a), rate = 2 ** ((note - near) / 12), was = mem.bass;
    if (was && was.slides && was.end > t - .02) { was.src.playbackRate.setValueAtTime(was.rate, t); was.src.playbackRate.exponentialRampToValueAtTime(was.rate * 2 ** ((note - was.note) / 12), t + .085); was.amp.gain.cancelScheduledValues(t); was.amp.gain.setValueAtTime(was.g, t); hold(was, t + d); was.slides = slide === 1; was.rate *= 2 ** ((note - was.note) / 12); was.note = note; was.end = t + d; return; }
    if (was && was.end > t) { was.amp.gain.cancelScheduledValues(t); was.amp.gain.setTargetAtTime(0, t, .006); }
    const [at, max, g0] = pickTake(kit.b[near], 'b' + near, mem), src = c.createBufferSource(), amp = c.createGain(), g = g0 * vel / 94 * (1 + (mem.r() - .5) * .08); src.buffer = kit.buf; src.playbackRate.setValueAtTime(rate, t); amp.gain.setValueAtTime(g, t);
    if (slide && slide !== 1) { src.playbackRate.setValueAtTime(rate, t + d * .4); src.playbackRate.exponentialRampToValueAtTime(rate * 2 ** (slide / 12), t + d * .9); }
    const me = mem.bass = { src, amp, g, note, rate, end: t + d, slides: slide === 1, let: kit.let }; hold(me, t + d); src.connect(amp).connect(n.rows[3]); src.start(Math.max(0, t), at + kit.shift, max);
  }
  const hold = (b, end) => { b.amp.gain.setValueAtTime(b.g, end - .008); b.amp.gain.setTargetAtTime(0, end - .008, b.let / 2.5); };
  const sixteenth = () => 15 / S.bpm;

  // ---- the desk: everything the Moves bend sits between the beat and your ears ----
  let noiseBuf = null, kitNow = null, mem = fresh();
  function desk() {
    ac = SW.ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); const c = ac, g = v => gain(c, v); N = {};
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    N.sum = g(1); N.hp = c.createBiquadFilter(); N.hp.type = 'highpass'; N.hp.frequency.value = 10; N.hp.Q.value = .7; N.pre = g(1); N.sum.connect(N.hp).connect(N.pre);
    N.dry = g(1); N.ear = g(1); N.loop = c.createDelay(1); N.fb = g(0); N.mouth = g(0); N.mix = g(1); N.pre.connect(N.dry).connect(N.mix); N.pre.connect(N.ear).connect(N.loop); N.loop.connect(N.fb).connect(N.loop); N.loop.connect(N.mouth).connect(N.mix);
    N.tape = c.createDelay(2); N.tapeOut = g(1); N.mix.connect(N.tape).connect(N.tapeOut);
    N.send = g(0); N.eL = c.createDelay(2); N.eR = c.createDelay(2); N.efb = g(.5); N.elp = c.createBiquadFilter(); N.elp.frequency.value = 2400; N.ehp = c.createBiquadFilter(); N.ehp.type = 'highpass'; N.ehp.frequency.value = 280; const pan = v => { if (!c.createStereoPanner) return g(1); const p = c.createStereoPanner(); p.pan.value = v; return p; }, pl = pan(-.7), pr = pan(.7);
    N.mix.connect(N.send).connect(N.ehp).connect(N.eL); N.eL.connect(N.elp).connect(N.eR); N.eR.connect(N.efb).connect(N.eL); N.eL.connect(pl); N.eR.connect(pr); N.echo = g(.95); pl.connect(N.echo); pr.connect(N.echo);
    N.fx = g(1); [N.top, N.soft] = ceiling(c); N.level = g(.88); N.master = g(0); N.tapeOut.connect(N.top); N.echo.connect(N.top); N.fx.connect(N.top); N.soft.connect(N.level).connect(N.master); N.master.connect(c.destination);
  }
  const ramp = (p, v, s) => { const t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, s); };
  const later = (t, f) => setTimeout(f, Math.max(0, (t - ac.currentTime) * 1000));
  // (a device with nothing to play through never wakes: say so, rather than wait for ever)
  const wake = S.wake = async () => { if (!ac) desk(); if (ac.state !== 'running') { let t; await Promise.race([ac.resume(), new Promise((_, no) => { t = setTimeout(() => no('deaf'), 4500); })]).finally(() => clearTimeout(t)); } };
  async function seat() { const k = S.kit, kit = await load(k); if (k !== S.kit || !ac) return false; if (kitNow !== kit) { if (N.beat) { const old = N.beat; old.out.gain.setTargetAtTime(0, ac.currentTime, .02); setTimeout(() => old.out.disconnect(), 400); } N.beat = wire(ac, kit, kit.trim * S.level); N.beat.out.connect(N.sum); kitNow = kit; mem = fresh(); } return true; }

  // ---- time ----
  const say = s => { if (S.state !== s) { S.state = s; if (s === 'stopped') SW.floor.leave('beat'); S.onState(s); } };
  function tick() {
    const d = sixteenth();
    if (nextT < ac.currentTime - .25) nextT = ac.currentTime + .05;   // (a busy moment: carry on from now, never catch up in a burst)
    while (nextT < ac.currentTime + .14) {
      if (stopAt && nextT >= stopAt - .001) { clearInterval(timer); return; }
      const j = step, b = bar, t = nextT;
      if (t >= (N.hushed || 0)) for (let r = 0; r < 4; r++) { const H = S.at(b, r, j); if (H) for (const h of H) { hit(ac, N.beat, kitNow, h, t + Math.max(-.04, (h[2] - j + h[4]) * d), mem); if (!S.mute[r]) later(t + (h[2] - j) * d, () => S.onHit(r, h[3] / 127)); } }
      later(t, () => { if (S.state !== 'stopped') { S.bar = b; S.onStep(j, b); } }); step = (step + 1) % 16; if (!step) bar = (bar + 1) % BARS; nextT += d;
    }
  }
  let asked = 0;
  S.play = async () => {
    const me = ++asked; SW.floor.take('beat', S.stop); if (S.state === 'stopped') say('loading');
    try { await wake(); if (!await seat()) throw 0; } catch (e) { if (me === asked) { S.trouble = e === 'deaf' ? 'deaf' : true; say('stopped'); } return false; }
    if (me !== asked) return false; S.trouble = false; clearTimeout(stopTimer); clearInterval(timer); stopAt = 0; step = bar = S.bar = 0; mem = fresh(); nextT = ac.currentTime + .06; N.hushed = 0; calmMoves(); N.master.gain.cancelScheduledValues(0); N.master.gain.setTargetAtTime(1, ac.currentTime, .004); timer = setInterval(tick, 25); tick(); say('playing'); return true;
  };
  // everything already lined up goes with the drums that were playing, so nothing left over can sound later
  S.stop = () => { asked++; clearInterval(timer); clearTimeout(stopTimer); stopAt = 0; S.bar = 0; if (N && N.beat) { const old = N.beat; ramp(N.master.gain, 0, .025); ramp(old.out.gain, 0, .025); setTimeout(() => old.out.disconnect(), 300); N.beat = kitNow = null; } say('stopped'); };
  // leave on the bar line, not in the middle of a word
  S.finish = () => { if (S.state !== 'playing') return; const d = sixteenth(), end = nextT + ((16 - step) % 16) * d; stopAt = end; const g = N.master.gain, from = Math.max(ac.currentTime + .02, end - d * 6); g.cancelScheduledValues(from); g.setValueAtTime(1, from); g.linearRampToValueAtTime(0, end + .05); say('ending'); clearTimeout(stopTimer); stopTimer = setTimeout(() => S.stop(), Math.max(0, end + .06 - ac.currentTime) * 1000); };
  S.stay = () => { if (S.state !== 'ending') return; clearTimeout(stopTimer); stopAt = 0; const g = N.master.gain; g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(1, ac.currentTime, .05); clearInterval(timer); timer = setInterval(tick, 25); say('playing'); };
  S.toggle = () => S.state === 'stopped' ? S.play() : (S.stop(), Promise.resolve(false));
  S.setMute = (r, m) => { S.mute[r] = m; if (N && N.beat) ramp(N.beat.rows[r].gain, m ? 0 : 1, .012); };
  // (every groove carries its own small level, measured, so the next one is never louder or quieter)
  // While a beat plays, the old one carries on until the new kit is ready, then they swap on the next step
  let wanted = 0;
  S.use = async (kit, bpm, level = 1, at = S.at) => { const me = ++wanted, playing = S.state === 'playing' || S.state === 'ending'; if (playing && kit !== S.kit) { try { await load(kit); } catch (e) { S.trouble = true; S.stop(); } if (me !== wanted) return; } const changed = kit !== S.kit; S.kit = kit; S.bpm = bpm; S.level = level; S.at = at; bar = 0; if (!changed && N && N.beat && kitNow) ramp(N.beat.out.gain, kitNow.trim * level, .02); if (changed && S.state === 'playing') { try { await wake(); await seat(); } catch (e) { S.stop(); } } };
  // a single tap on a square or a word, heard straight away
  S.tap = async (hits, always) => { try { await wake(); if (!await seat()) return; } catch (e) { return; } if (S.state === 'playing' && !always) return; if (S.state === 'stopped') { SW.floor.take('beat', S.stop); N.master.gain.cancelScheduledValues(0); N.master.gain.setTargetAtTime(1, ac.currentTime, .002); } const t = ac.currentTime + .004, m = S.state === 'playing' ? mem : (S._tm = S._tm || fresh()); for (const h of hits) hit(ac, N.beat, kitNow, h, t + (h[2] || 0) * sixteenth(), m); };
  // a phrase on its own, once: the roll in the picture
  S.phrase = async hits => { S.stop(); SW.floor.take('beat', S.stop); const me = ++asked; try { await wake(); if (!await seat()) return 0; } catch (e) { return 0; } if (me !== asked) return 0; N.master.gain.cancelScheduledValues(0); N.master.gain.setTargetAtTime(1, ac.currentTime + .03, .002); const t = ac.currentTime + .08, m = fresh(); let L = 0; for (const h of hits) { hit(ac, N.beat, kitNow, h, t + (h[2] + (h[4] || 0)) * sixteenth(), m); L = Math.max(L, h[2] * sixteenth()); } return { at: t, now: () => ac.currentTime, step: sixteenth(), len: L + .4, live: () => me === asked }; };

  // ---- Moves ----
  const root = () => kitNow ? ({ trap: 30, boombap: 38, rnb: 39, pop: 33 })[S.kit] : 30;
  const nextBar = min => { const d = sixteenth(); let t = nextT + ((16 - step) % 16) * d; while (t < ac.currentTime + min) t += 16 * d; return t; };
  const noise = (from, len, f0, f1, v0, v1, q = 1) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = gain(ac, 0); s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, from); b.frequency.exponentialRampToValueAtTime(f1, from + len); e.gain.setValueAtTime(Math.max(.0001, v0), from); e.gain.exponentialRampToValueAtTime(Math.max(.0001, v1), from + len); e.gain.linearRampToValueAtTime(0, from + len + .02); s.connect(b).connect(e).connect(N.fx); s.start(from); s.stop(from + len + .05); };
  const slam = t => { const n = wire(ac, kitNow, kitNow.trim * S.level * .9); n.out.connect(N.fx); const m = fresh(); hit(ac, n, kitNow, [0, 'k', 0, 122, 0], t, m); hit(ac, n, kitNow, [2, 'x', 0, 96, 0], t, m); hit(ac, n, kitNow, [3, 'b', 0, 90, 0, root(), 9, -5], t, m); later(t + 3, () => n.out.disconnect()); };
  const hush = (from, to) => { N.pre.gain.setValueAtTime(1, from); N.pre.gain.linearRampToValueAtTime(0, from + .012); N.pre.gain.setValueAtTime(0, to - .004); N.pre.gain.linearRampToValueAtTime(1, to); };
  function calmMoves() { const t = ac.currentTime; for (const [p, v] of [[N.pre.gain, 1], [N.dry.gain, 1], [N.ear.gain, 1], [N.fb.gain, 0], [N.mouth.gain, 0], [N.send.gain, 0], [N.tapeOut.gain, 1], [N.tape.delayTime, 0], [N.hp.frequency, 10]]) { p.cancelScheduledValues(t); p.setValueAtTime(v, t); } busy = 0; }
  const MOVES = {
    build() { const d = sixteenth(), end = nextBar(d * 14), from = ac.currentTime + .02, L = end - from, rest = d * 2; N.hp.frequency.setValueAtTime(10, from); N.hp.frequency.exponentialRampToValueAtTime(620, end - rest); N.hp.frequency.setValueAtTime(10, end); noise(from, L - rest, 260, 5200, .004, .16, 1.2);
      const n = wire(ac, kitNow, kitNow.trim * S.level * .62); n.out.connect(N.fx); const m = fresh(); for (let t = nextT; t < end - rest; ) { const p = (t - from) / L; hit(ac, n, kitNow, [1, 's', 0, 40 + p * 62, 0, p * 7], t, m); t += p < .5 ? d * 2 : p < .75 ? d : d / 2; } later(end + 1, () => n.out.disconnect()); hush(end - rest, end); slam(end); return end; },
    slam() { const d = sixteenth(), end = nextBar(d * 5), from = Math.max(ac.currentTime + .02, end - d * 4); hush(from, end); slam(end); return end; },
    tape() { const t = ac.currentTime + .03, T = 1.05, end = nextBar(T + .35), c = new Float32Array(64); for (let i = 0; i < 64; i++) { const x = i / 63; c[i] = x * x * T / 2; } N.tape.delayTime.setValueAtTime(0, t); N.tape.delayTime.setValueCurveAtTime(c, t, T); N.tapeOut.gain.setValueAtTime(1, t + T * .72); N.tapeOut.gain.linearRampToValueAtTime(0, t + T); N.tape.delayTime.setValueAtTime(0, t + T + .02); N.tapeOut.gain.setValueAtTime(0, end - .005); N.tapeOut.gain.linearRampToValueAtTime(1, end); return end; },
    stutter() { const d = sixteenth(), t = ac.currentTime + .02, end = nextBar(d * 6); N.loop.delayTime.setValueAtTime(d, t); for (const [p, v] of [[N.ear, 0], [N.dry, 0], [N.fb, 1], [N.mouth, 1]]) { p.gain.setValueAtTime(1 - v, t); p.gain.linearRampToValueAtTime(v, t + .004); p.gain.setValueAtTime(v, end - .004); p.gain.linearRampToValueAtTime(1 - v, end); } N.loop.delayTime.setValueAtTime(d / 2, t + (end - t) * .5); N.loop.delayTime.setValueAtTime(d / 4, t + (end - t) * .8); return end; },
    throw() { const d = sixteenth(), t = ac.currentTime + .02, L = d * 4; for (const x of [N.eL, N.eR]) x.delayTime.setValueAtTime(d * 3, t); N.send.gain.setValueAtTime(0, t); N.send.gain.linearRampToValueAtTime(.7, t + .02); N.send.gain.setValueAtTime(.7, t + L); N.send.gain.linearRampToValueAtTime(0, t + L + .03); N.dry.gain.setValueAtTime(1, t + L); N.dry.gain.linearRampToValueAtTime(0, t + L + .02); const end = nextBar(L + d * 8); N.dry.gain.setValueAtTime(0, end - .005); N.dry.gain.linearRampToValueAtTime(1, end); return end; },
  };
  S.move = async name => { if (S.state === 'ending') S.stay(); if (S.state !== 'playing' && !await S.play()) return 0; if (ac.currentTime < busy) return 0; const end = MOVES[name](); busy = end + .05; S.onMove(name, end - ac.currentTime); return end - ac.currentTime; };

  // away from the page: quiet, and it stays quiet until you press play again
  document.addEventListener('visibilitychange', () => { if (document.hidden) S.stop(); }); addEventListener('pagehide', () => S.stop());

  // the same playing, written to memory instead of the speakers (how the page's beats are measured). bars: a list of bars; seed: the same playing every time
  S.render = async (k, bpm, bars, tail = 1, { level = 1, seed = 7, lane = -1, finish = false } = {}) => {
    const kit = await load(k), was = S.bpm, muted = S.mute; S.bpm = bpm; S.mute = [0, 1, 2, 3].map(i => lane >= 0 && i !== lane); const d = 15 / bpm, c = new OfflineAudioContext(2, Math.ceil((bars.length * 16 * d + tail) * 48000), 48000), n = wire(c, kit, kit.trim * level); S.mute = muted; let z = seed >>> 0; const m = { last: {}, r: () => { z = z + 0x6D2B79F5 >>> 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; } };
    if (finish) { const [i, w] = ceiling(c), l = gain(c, .88); n.out.connect(i); w.connect(l).connect(c.destination); } else n.out.connect(c.destination);
    bars.forEach((H, b) => H.forEach(h => hit(c, n, kit, h, .05 + (b * 16 + h[2] + h[4]) * d, m))); S.bpm = was; return c.startRendering(); };
  S.keys = KEYS;
})();
