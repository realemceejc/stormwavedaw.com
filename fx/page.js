/* STORMWAVE homepage: the page as a song. © Storm Forge Studios */
(() => {
  const SW = window.SW, S = SW.sound, W = SW.world, root = document.documentElement;
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(pointer:fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = x => 1 - (1 - x) ** 3;
  if (!reduce) root.classList.add('motion');

  // ---- big titles arrive a word at a time ----
  $$('h1,.head h2,.fcopy h2,.final h2').forEach(h => {
    let n = 0; const walk = el => [...el.childNodes].forEach(c => {
      if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.data.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) { f.append(' '); return; } const w = document.createElement('span'), i = document.createElement('i'); w.className = 'w'; i.textContent = t; i.style.setProperty('--n', n++); w.append(i); f.append(w); }); c.replaceWith(f); }
      else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
    }); h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim()); walk(h); h.classList.add('split');
  });
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('.split').forEach(h => seen.observe(h));

  // ---- the song: which part of it each bit of the page is ----
  const PARTS = [
    ['hero', { cut: 620, drums: .5, bass: .5, pad: .55, arp: .22 }, 1], ['try', { cut: 19000, drums: 1, pad: 0, arp: 0 }, .8], ['watch', { cut: 5200, drums: .8, pad: .4, arp: .35 }, .55],
    ['rack', { cut: 12000, drums: .85, pad: .4, arp: .6 }, .8], ['how', { cut: 2600, drums: .55, pad: .45, arp: .3 }, .5], ['features', { cut: 7000, drums: .8, pad: .4, arp: .4 }, .5],
    ['next', { cut: 16000, drums: 1, pad: .45, arp: .6 }, .55], ['themes', { cut: 9000, drums: .7, pad: .55, arp: .7 }, .9], ['story', { cut: 3000, drums: 0, pad: .6, arp: .08 }, .45],
    ['help', { cut: 1200, drums: .4, pad: .4, arp: .2 }, .4], ['pricing', { cut: 19000, drums: 1, pad: .5, arp: .55 }, .6], ['final', { cut: 19000, drums: 1, pad: .7, arp: .8 }, 1],
  ].map(([id, scene, dim]) => ({ el: document.getElementById(id), id, scene, dim })).filter(p => p.el);
  const song = $('#song'), ph = $('.ph', song), links = $$('a', song); let part = null;
  links.forEach(a => a.addEventListener('click', () => S.blip()));

  // ---- layers of the app ----
  const screen = $('#screen'), stage = $('.stage'), LAY = [
    ['Play, record, tempo, key', 0, 0, 100, 8.9, 0, -70, 190, '--cyan'], ['Your tools', 0, 8.9, 100, 4.4, 0, -20, 90, '--violet'], ['Your tracks', .4, 13.4, 20.9, 51.4, -150, 0, 150, '--mint'],
    ['Your song', 21.3, 13.4, 63.5, 51.4, 0, 0, 40, '--cyan'], ['Moves, sounds and transitions', 85.3, 13.4, 14.5, 83.4, 150, 0, 210, '--gold'], ['The Beat Maker', .4, 64.7, 84.4, 32, 0, 95, 270, '--pink'] ];
  if (!reduce) {
    LAY.forEach(([t, x, y, w, h, dx, dy, dz, c]) => { const d = document.createElement('div'); d.className = 'lay'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = `<span>${t}</span>`;
      d.style.cssText = `--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%;--wn:${w};--hn:${h};--bx:${w > 99 ? 0 : x / (100 - w) * 100}%;--by:${y / (100 - h) * 100}%;--dx:${dx};--dy:${dy};--dz:${dz};--c:var(${c})`; screen.append(d); });
    screen.classList.add('apart'); stage.classList.add('pin');
  }
  // ---- the rack ----
  const rack = $('#rack'), cards = $$('.rcard'); let at = -1; if (rack) rack.style.setProperty('--n', cards.length);
  const big = () => innerWidth > 860;
  function layRack(y) {
    if (reduce || !big()) { cards.forEach(c => c.style.cssText = c.style.cssText.replace(/transform:[^;]+;?|opacity:[^;]+;?|z-index:[^;]+;?|visibility:[^;]+;?/g, '')); return; }
    const top = rack.offsetTop, len = rack.offsetHeight - innerHeight, raw = clamp((y - top) / len) * (cards.length - 1), whole = Math.floor(raw), part = clamp((raw - whole - .28) / .44), p = whole + part * part * (3 - 2 * part);   // each one lands and holds
    if (y + innerHeight < top || y > top + rack.offsetHeight) return;
    cards.forEach((c, i) => { let d = i - p; const s = Math.sign(d), a = Math.abs(d), near = Math.min(a, 1), e = near * near * (3 - 2 * near);
      c.style.transform = `translate3d(${s * (e * 62 + Math.max(0, a - 1) * 16)}%,${e * 4}%,${-e * 420 - Math.max(0, a - 1) * 160}px) rotateY(${-s * e * 52}deg)`; c.style.opacity = a > 2.6 ? 0 : 1 - Math.max(0, a - 1.2) * .6; c.style.zIndex = 50 - Math.round(a * 10); c.style.visibility = a > 2.7 ? 'hidden' : 'visible'; });
    const now = Math.round(p); if (now !== at) { if (at >= 0) { S.blip(now + 2); W.kick = Math.max(W.kick, .45); } at = now; }
  }

  let mx = 0, my = 0, ly = scrollY, vel = 0;
  function onScroll() {
    const y = scrollY, H = root.scrollHeight - innerHeight, mid = y + innerHeight * .5;
    W.scroll = H > 0 ? y / H : 0; vel = Math.min(1, Math.abs(y - ly) / 260); ly = y;
    let now = PARTS[0]; for (const p of PARTS) if (p.el.getBoundingClientRect().top <= innerHeight * .5) now = p;
    if (now !== part) { part = now; S.scene(now.scene, .45); W.dim = now.dim; links.forEach(a => a.classList.toggle('on', a.dataset.for.split(' ').includes(now.id))); }
    // the playhead crosses each part as you do
    const on = links.find(a => a.classList.contains('on')); if (on && big()) { const ids = on.dataset.for.split(' '), a = document.getElementById(ids[0]), b = document.getElementById(ids[ids.length - 1]), t0 = a.offsetTop, t1 = b.offsetTop + b.offsetHeight; ph.style.transform = `translateX(${(on.offsetLeft + clamp((mid - t0) / (t1 - t0)) * on.offsetWidth).toFixed(1)}px)`; }
    $('#dock').classList.toggle('up', y > innerHeight * .35);
    if (!reduce) { place(); layRack(y); }
  }
  function place() {
    const r = stage.getBoundingClientRect(), pin = big(), p = pin ? clamp(-(r.top - innerHeight * .62) / (stage.offsetHeight - innerHeight * .35)) : clamp(1 - (screen.getBoundingClientRect().top - innerHeight * .12) / (innerHeight * .75));
    const k = 1 - ease(clamp((p - .16) / .62)), s = screen.style, m = pin ? 1 : .32;
    s.setProperty('--k', (k * m).toFixed(4)); screen.classList.toggle('apart', k > .004);
    s.setProperty('--rx', (k * 34 - my * 7).toFixed(2)); s.setProperty('--ry', (k * -13 * (pin ? 1 : .5) + mx * 9).toFixed(2)); s.setProperty('--sc', (.96 - k * (pin ? .19 : .06)).toFixed(3)); s.setProperty('--ty', (k * (pin ? 105 : 12)).toFixed(1));
    if (k <= .004 && !screen.done) { screen.done = true; if (p < 1) { W.bolt && W.bolt(1); W.kick = 1; S.zap(); } } else if (k > .3) screen.done = false;
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); addEventListener('load', onScroll); onScroll();
  if (fine && !reduce) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; W.mx = mx * 2; W.my = my * 2; if (scrollY < innerHeight * 2.6) place(); }, { passive: true });
  if (!reduce) setInterval(() => { vel *= .8; if (!W.rise && W.speed >= 1) W.speed = 1 + vel * 1.6; }, 60);

  // ---- sound on, sound off ----
  const togs = $$('[data-sound]'), bars = $$('.bars').map(b => $$('i', b));
  togs.forEach(b => b.addEventListener('click', async () => { await S.toggle(); if (S.on) S.zap(.4); }));
  addEventListener('sw:sound', e => { const on = e.detail; togs.forEach(b => { b.setAttribute('aria-pressed', on); $('.t', b).textContent = on ? b.dataset.on : b.dataset.off; }); if (!on) bars.flat().forEach(i => i.style.height = ''); });
  if (!reduce) setInterval(() => { if (!S.on) return; const s = S.spectrum(48); if (s) bars.forEach(b => b.forEach((i, n) => i.style.height = 3 + Math.min(1, s[3 + n * 9] * 1.5) * 13 + 'px')); }, 60);
  // small notes under the pointer, in the song's key
  let lastBlip = 0; if (fine) document.addEventListener('pointerover', e => { const t = e.target.closest('.btn,.tile,.step,.tier,.new,.rcard,.mv,.wear button,.trk,.sw-nav a'); if (!t || t === lastBlip || t.contains(e.relatedTarget)) return; lastBlip = t; S.blip(); });
  if (!reduce) addEventListener('pointerdown', e => { const r = document.createElement('i'); r.className = 'rip'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.append(r); setTimeout(() => r.remove(), 720); W.kick = Math.max(W.kick, .35); });
  if (fine && !reduce) $$('.btn').forEach(b => { b.classList.add('mag'); b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .22}px ${(e.clientY - r.top - r.height / 2) * .3}px`; }); b.addEventListener('pointerleave', () => { b.style.transition = 'translate .5s cubic-bezier(.2,1.6,.4,1),transform .2s,box-shadow .3s'; b.style.translate = ''; setTimeout(() => b.style.transition = '', 500); }); });

  // ---- Moves ----
  const mvs = $$('.mv'); mvs.forEach(b => b.addEventListener('click', async () => { const t = await S.move(b.dataset.move); if (!t) return; b.style.setProperty('--t', t + 's'); b.classList.add('go'); setTimeout(() => b.classList.remove('go'), t * 1000); }));

  // ---- then and now ----
  $$('.ba').forEach(b => { const i = $('input', b); let touched = false; const set = v => b.style.setProperty('--at', v + '%'); let n = 0;
    i.addEventListener('input', () => { touched = true; set(i.value); if (n++ % 6 === 0) S.blip(Math.round(i.value / 12)); }); set(i.value);
    new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); if (reduce) return; const t0 = performance.now(), go = t => { if (touched) return; const p = clamp((t - t0) / 2200), v = 50 + 42 * Math.sin(p * Math.PI * 2) * (1 - p * .35); set(v); i.value = v; if (p < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }, { threshold: .45 }).observe(b); });

  // ---- wear a theme ----
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const LOOKS = { 'Neon Spectrum': ['#22E3FF', '#FF3DDB', '#8A5CFF', '#FFB54A'], 'Forge Gold': ['#FFC65C', '#FF7A2E', '#B9722A', '#FFE3A8'], 'Midnight Sapphire': ['#6FA8FF', '#7DE3FF', '#3C5BFF', '#C9DAFF'], 'Onyx Crimson': ['#FF6A6A', '#FF2E63', '#A3223F', '#FFB199'], 'Emerald Reserve': ['#4DF0A8', '#C8E86B', '#12906A', '#E9D48A'], 'Imperial Amethyst': ['#C79BFF', '#FF8AE2', '#7A3CFF', '#F3C1FF'], 'Monaco Teal': ['#3FE9DC', '#6BC2FF', '#0E8F9B', '#FFD9A0'], 'Rosé Champagne': ['#FFB3BE', '#FFD9A6', '#C26B86', '#FFE8CF'] };
  const wear = $('#wear'), pick = name => { const c = LOOKS[name]; if (!c) return; ['--cyan', '--pink', '--violet', '--gold'].forEach((v, i) => root.style.setProperty(v, c[i])); W.setColours(c.map(hex)); $$('button', wear).forEach(b => b.setAttribute('aria-pressed', b.dataset.look === name)); try { sessionStorage.setItem('sw-look', name); } catch (e) {} };
  wear.innerHTML = Object.entries(LOOKS).map(([n, c]) => `<button type="button" data-look="${n}" aria-pressed="${n === 'Neon Spectrum'}" style="--a:${c[0]};--b:${c[1]};--d:${c[2]}"><i></i>${n}</button>`).join('');
  const put = n => { pick(n); S.strike(2); S.zap(.35); };
  wear.addEventListener('click', e => { const b = e.target.closest('button'); if (b) put(b.dataset.look); });
  $$('.ring figure').forEach(f => f.addEventListener('click', () => { const t = $('figcaption', f).textContent.trim().toLowerCase().replace('rose', 'rosé'); const n = Object.keys(LOOKS).find(k => k.toLowerCase() === t); if (n) put(n); }));
  try { const s = sessionStorage.getItem('sw-look'); if (s && s !== 'Neon Spectrum') pick(s); } catch (e) {}

  // the last door
  const fin = $('#final .btn.cyan'); if (fin && fine) fin.addEventListener('pointerenter', () => S.strike(3));
})();
