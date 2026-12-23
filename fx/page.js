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

  // ---- the song: which part of it each bit of the page is, how bright the ribbon is there and which side it keeps to ----
  const PARTS = [
    ['hero', { cut: 620, drums: .5, bass: .5, pad: .55, arp: .22 }, 1, 1], ['try', { cut: 19000, drums: 1, pad: 0, arp: 0 }, .5, 1], ['watch', { cut: 5200, drums: .8, pad: .4, arp: .35 }, .5, 1],
    ['rack', { cut: 12000, drums: .85, pad: .4, arp: .6 }, .7, -1], ['how', { cut: 2600, drums: .55, pad: .45, arp: .3 }, .42, 1], ['features', { cut: 7000, drums: .8, pad: .4, arp: .4 }, .5, 1],
    ['next', { cut: 16000, drums: 1, pad: .45, arp: .6 }, .42, 1], ['themes', { cut: 9000, drums: .7, pad: .55, arp: .7 }, .85, 1], ['story', { cut: 3000, drums: 0, pad: .6, arp: .08 }, .3, -1],
    ['help', { cut: 1200, drums: .4, pad: .4, arp: .2 }, .3, 1], ['pricing', { cut: 19000, drums: 1, pad: .5, arp: .55 }, .5, 1], ['final', { cut: 19000, drums: 1, pad: .7, arp: .8 }, 1, 1],
  ].map(([id, scene, dim, side]) => ({ el: document.getElementById(id), id, scene, dim, side, top: 0, end: 0 })).filter(p => p.el);
  const song = $('#song'), ph = $('.ph', song), dock = $('#dock'), stage = $('.stage');
  const links = $$('a', song).map(el => ({ el, ids: el.dataset.for.split(' '), x: 0, w: 0, top: 0, end: 0 })); let part = null, link = null;
  links.forEach(l => l.el.addEventListener('click', () => S.blip()));

  // Everything is measured once, here, and again only if the page changes shape. Scrolling never measures anything.
  let vh = innerHeight, st = 0, sl = 1, heroEnd = 0;
  const topOf = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
  function measure() {
    vh = innerHeight; PARTS.forEach(p => { p.top = topOf(p.el); p.end = p.top + p.el.offsetHeight; });
    st = topOf(stage); sl = st - vh + (innerWidth > 760 ? .5 : .66) * (vh + stage.offsetHeight); heroEnd = PARTS[0].end;
    links.forEach(l => { l.x = l.el.offsetLeft; l.w = l.el.offsetWidth; const a = PARTS.find(p => p.id === l.ids[0]), b = PARTS.find(p => p.id === l.ids[l.ids.length - 1]); l.top = a.top; l.end = b.end; });
    W.copy = (topOf($('.hero .copy')) + $('.hero .copy').offsetHeight) / vh; W.hero = Math.max(.6, heroEnd / vh - .75); setBands(); onScroll();
  }
  // phones: where the waves sit. Up top, behind the app, through the play button, under the theme picker, and at the end
  function setBands() {
    if (innerWidth > 760) { W.bands = []; return; }
    const mid = el => topOf(el) + el.offsetHeight / 2, fixed = (y, big) => ({ big, at: s => y - s });
    W.bands = [fixed(topOf($('.hero')) + 152, .12), fixed(mid(stage), .34),
      fixed(mid($('#play')), .13), fixed(topOf($('#wear')) + $('#wear').offsetHeight + 92, .14), fixed(topOf($('#final')) + $('#final').offsetHeight - 120, .16)];
  }
  let ly = scrollY, vel = 0, up = null, shut = false;
  function onScroll() {
    const y = scrollY, mid = y + vh * .5; vel = Math.min(1, Math.abs(y - ly) / 260); ly = y; W.heroOn = y < heroEnd;
    let now = PARTS[0]; for (const p of PARTS) if (p.top <= mid) now = p;
    if (now !== part) { part = now; S.scene(now.scene, .45); W.dim = now.dim; W.side = now.side; const l = links.find(l => l.ids.includes(now.id)); if (l !== link) { link && link.el.classList.remove('on'); (link = l) && l.el.classList.add('on'); } }
    if (link && link.w) ph.style.transform = `translateX(${(link.x + clamp((mid - link.top) / (link.end - link.top)) * link.w).toFixed(1)}px)`;   // the playhead crosses each part as you do
    const u = y > vh * .35; if (u !== up) dock.classList.toggle('up', up = u);
    if (reduce) return;
    const p = y - sl; if (p > -8 && !shut) { shut = true; if (p < vh * .3) { W.bolt(1); W.kick = 1; S.zap(); } } else if (p < -vh * .2) shut = false;   // the app snaps shut
  }
  addEventListener('scroll', onScroll, { passive: true }); let mt; new ResizeObserver(() => { clearTimeout(mt); mt = setTimeout(measure, 120); }).observe(document.body); addEventListener('resize', () => { clearTimeout(mt); mt = setTimeout(measure, 120); }); addEventListener('load', measure); measure();
  if (fine && !reduce) { const lean = $('#lean'); let on = 0; addEventListener('pointermove', e => { W.mx = e.clientX / innerWidth * 2 - 1; W.my = e.clientY / vh * 2 - 1; if (W.heroOn && !on) on = requestAnimationFrame(() => { on = 0; lean.style.transform = `rotateX(${(-W.my * 2.4).toFixed(2)}deg) rotateY(${(W.mx * 3.4).toFixed(2)}deg)`; }); }, { passive: true }); }
  if (!reduce) setInterval(() => { vel *= .8; if (!W.rise && W.speed >= 1) W.speed = 1 + vel * 1.6; }, 60);

  // ---- the plug-ins: swipe, trackpad, arrows or keys ----
  const deck = $('#deck'), dots = $$('#dots i'); let at = -1, step = 1;
  const card = () => { step = $$('.rcard', deck)[1].offsetLeft - $$('.rcard', deck)[0].offsetLeft; onDeck(); };
  function onDeck() { const c = Math.round(clamp(deck.scrollLeft / step, 0, dots.length - 1)); if (c === at) return; if (at >= 0) { dots[at].classList.remove('on'); S.blip(c + 2); W.kick = Math.max(W.kick, .45); } dots[at = c].classList.add('on'); }
  deck.addEventListener('scroll', onDeck, { passive: true }); addEventListener('resize', card); card();
  $$('.arrows button').forEach(b => b.addEventListener('click', () => deck.scrollBy({ left: b.dataset.go * step, behavior: reduce ? 'auto' : 'smooth' })));

  // ---- sound on, sound off ----
  const togs = $$('[data-sound]'), bars = $$('.bars').map(b => $$('i', b));
  togs.forEach(b => b.addEventListener('click', async () => { await S.toggle(); if (S.on) S.zap(.4); }));
  addEventListener('sw:sound', e => { const on = e.detail; togs.forEach(b => { b.setAttribute('aria-pressed', on); $('.t', b).textContent = on ? b.dataset.on : b.dataset.off; }); if (!on) bars.flat().forEach(i => i.style.transform = ''); });
  if (!reduce) setInterval(() => { if (!S.on) return; const s = S.spectrum(48); if (s) bars.forEach(b => b.forEach((i, n) => i.style.transform = `scaleY(${(.2 + Math.min(1, s[3 + n * 9] * 1.5) * .8).toFixed(2)})`)); }, 60);
  // small notes under the pointer, in the song's key
  let lastBlip = 0; if (fine) document.addEventListener('pointerover', e => { const t = e.target.closest('.btn,.tile,.step,.tier,.new,.rcard,.mv,.wear button,.trk,.sw-nav a'); if (!t || t === lastBlip || t.contains(e.relatedTarget)) return; lastBlip = t; S.blip(); });
  if (fine && !reduce) $$('.btn').forEach(b => { let r; b.addEventListener('pointerenter', () => { r = b.getBoundingClientRect(); b.style.transition = ''; }); b.addEventListener('pointermove', e => { if (r) b.style.translate = `${((e.clientX - r.left - r.width / 2) * .16).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * .24).toFixed(1)}px`; }); b.addEventListener('pointerleave', () => { b.style.transition = 'translate .5s cubic-bezier(.2,1.6,.4,1),transform .25s,background-color .25s'; b.style.translate = ''; }); });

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
