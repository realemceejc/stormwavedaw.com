/* STORMWAVE: the page's controls. The words, pictures, prices and links all work without this file. © Storm Forge Studios */
(() => {
  const SW = window.SW || {}, nothing = () => {}, no = async () => 0;
  const S = SW.sound || { state: 'stopped', stop: nothing, play: no, toggle: no, tap: no, move: no, phrase: no, use: no, ready: no, finish: nothing, stay: nothing, setMute: nothing }, W = SW.water || { add: nothing, hit: nothing, rest: nothing, scenes: [] }, D = window.SW_BEATS;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
  const press = (b, on) => b.setAttribute('aria-pressed', on), keep = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

  // (so keys go down under a finger on an iPhone, too)
  document.addEventListener('touchstart', nothing, { passive: true });

  // ---- the night, and one switch for everything that moves by itself ----
  const scenes = [$('#top'), $('#end')].map(b => W.add(b)), hero = scenes[0], still = matchMedia('(prefers-reduced-motion: reduce)'), calms = $$('[data-calm]');
  let calm = !!keep.get('sw-calm'); const sayCalm = () => calms.forEach(b => { b.hidden = still.matches || !hero || !hero.gl; press(b, calm); b.querySelector('b').textContent = calm ? 'Wake the storm' : 'Calm the storm'; b.querySelector('i').textContent = calm ? 'the water is still' : 'stops the water moving'; });
  document.addEventListener('signal-motion-change',e=>W.rest(calm||e.detail.paused)); W.rest(calm); sayCalm(); calms.forEach(b => b.addEventListener('click', () => { calm = !calm; keep.set('sw-calm', calm ? '1' : null); W.rest(calm||document.documentElement.hasAttribute('data-signal-motion-off')); sayCalm(); }));
  // with a mouse, the studio turns a little towards you
  const studio = $('.studio'); if (matchMedia('(hover: hover)').matches && getComputedStyle($('.wide')).display !== 'none' && hero && hero.gl) { let want = 0, at = 0, going = false; const step = () => { at += (want - at) * .09; if (Math.abs(want - at) < .004) { at = want; going = false; } studio.style.setProperty('--lean', at.toFixed(3) + 'deg'); hero.turn = at * Math.PI / 180; if (going) requestAnimationFrame(step); }; $('#top').addEventListener('pointermove', e => { if (calm || still.matches || document.documentElement.hasAttribute('data-signal-motion-off')) return; want = (e.clientX / innerWidth - .5) * 2.6; if (!going) { going = true; requestAnimationFrame(step); } }, { passive: true }); }

  // ---- the beat: eight bars of the groove, and whatever the visitor has taken over ----
  const KEYS = ['trap', 'boombap', 'rnb', 'pop'], NAMES = { trap: 'Trap', boombap: 'Boom Bap', rnb: 'R&B', pop: 'Pop' }, FEEL = { trap: .02, boombap: .17, rnb: .14, pop: .03 }, HOME = { trap: 30, boombap: 38, rnb: 39, pop: 33 };
  const grid = $('#grid'), cellsEl = [0, 1, 2, 3].map(r => $$(`.cell[data-r="${r}"]`, grid)), laneEl = $$('.lane', grid), nums = $$('.beats b', grid), words = $$('[data-word]'), plays = $$('[data-play]'), play = $('#play'), undoB = $('#undo'), resetB = $('#reset'), loopB = $('#loop'), say = $('#say'), barsEl = $$('#bars i'), dock = $('#dock');
  let g = 'trap', gi = 0, mine = [null, null, null, null], shown = 0, past = [], lastEdit = 0;
  const groove = () => D.grooves[g][gi], four = () => g === 'trap' ? '808' : 'Bass', laneName = r => ['kick', 'snare', 'hats', four() === '808' ? '808' : 'bass'][r];
  const chord = (v, b) => { const h = v.b[b].find(h => h[1] === 'b'); return h ? h[5] : HOME[g]; };
  // one lane of one bar: the groove's own hits, and for every empty square the hit it would play if you turned it on
  const kept = new WeakMap(), lane = (v, b, r) => {
    let m = kept.get(v); if (!m) kept.set(v, m = {}); const key = b * 4 + r; if (m[key]) return m[key];
    const H = v.b[b], out = Array.from({ length: 16 }, () => ({ on: 0, h: [] })), odd = H.filter(h => h[0] < 3 && h[2] % 2 === 1), lean = odd.length ? odd.reduce((a, h) => a + h[4], 0) / odd.length : FEEL[g], clap = v.b.some(B => B.some(h => h[1] === 'c')), low = H.filter(h => h[1] === 'b');
    for (const h of H) if (h[0] === r) { const c = out[Math.max(0, Math.min(15, Math.floor(h[2] + .001)))]; c.on = 1; c.h.push(h); }
    out.forEach((c, s) => { if (c.on) return; const o = s % 2 ? lean : .02;
      if (r === 0) c.h = [[0, 'k', s, s % 4 ? 98 : 112, o]]; else if (r === 1) { c.h = [[1, 's', s, 108, o]]; if (clap) c.h.push([1, 'c', s, 72, o + .02]); } else if (r === 2) c.h = [[2, 'h', s, s % 4 === 0 ? 84 : s % 2 === 0 ? 64 : 46, o]];
      else { const before = [...low].reverse().find(h => h[2] <= s), after = low.find(h => h[2] > s); c.h = [[3, 'b', s, 94, o, before ? before[5] : chord(v, b), Math.min(4, (after ? after[2] : 16) - s)]]; } });
    return m[key] = out;
  };
  const yours = (v, m, r) => m.cells || (m.cells = lane(v, m.from, r).map((c, s) => ({ on: m.bits[s], h: c.h })));
  const view = (r, b) => mine[r] ? yours(groove(), mine[r], r) : lane(groove(), b, r);
  // what sounds. A bass lane you've taken over still follows the chords
  const reader = (v, m) => (b, r, j) => { const c = (m[r] ? yours(v, m[r], r) : lane(v, b, r))[j]; if (!c.on) return null; const d = r === 3 && m[3] ? chord(v, b) - chord(v, m[3].from) : 0; return d ? c.h.map(h => [...h.slice(0, 5), h[5] + d, ...h.slice(6)]) : c.h; };
  const was = cellsEl.map(r => r.map(() => ''));
  const draw = b => { shown = b; for (let r = 0; r < 4; r++) { const L = view(r, b); for (let s = 0; s < 16; s++) { const c = L[s], roll = c.h.filter(h => h[1] === 'h').length > 1, k = c.on ? (Math.max(.26, Math.max(...c.h.map(h => h[3])) / 122)).toFixed(2) + roll : ''; if (was[r][s] === k) continue; was[r][s] = k; const el = cellsEl[r][s]; press(el, !!c.on); el.classList.toggle('roll', !!c.on && roll); if (c.on) el.style.setProperty('--v', parseFloat(k)); } } };
  const paint = () => { was.forEach(r => r.fill('?')); draw(S.state === 'stopped' ? 0 : shown); const v = groove(); $$('[data-groove]').forEach(e => e.textContent = v.n); $('#about').textContent = NAMES[g] + ', ' + v.bpm + ' BPM'; $$('#genres button').forEach(b => press(b, b.dataset.g === g)); thumb(); laneEl[3].querySelectorAll('.name span, .again').forEach(x => x.textContent = four()); laneEl[3].setAttribute('aria-label', four()); laneEl.forEach((l, r) => l.classList.toggle('mine', !!mine[r])); undoB.disabled = !past.length; resetB.disabled = !mine.some(Boolean); };
  // the lit genre slides across like a real switch
  const gen = $('#genres'), thumb = () => { const b = $('[aria-pressed="true"]', gen); if (!b || !b.offsetWidth) return; for (const [k, v] of [['--x', b.offsetLeft], ['--y', b.offsetTop], ['--w', b.offsetWidth], ['--h', b.offsetHeight]]) gen.style.setProperty(k, v + 'px'); gen.classList.add('slid'); };
  if (window.ResizeObserver) new ResizeObserver(() => thumb()).observe(gen); if (document.fonts && document.fonts.ready) document.fonts.ready.then(thumb);
  const copyMine = () => mine.map(m => m && { from: m.from, bits: [...m.bits] }), remember = () => { past.push([g, gi, copyMine()]); if (past.length > 60) past.shift(); }, store = () => { try { sessionStorage.setItem('sw-beat2', JSON.stringify([g, groove().id, copyMine()])); } catch (e) {} };
  const seatBeat = () => { const v = groove(); return S.use(g, v.bpm, v.g, reader(v, mine)); };
  function load(k, i, m) { g = k; gi = Math.min(i, D.grooves[k].length - 1); mine = m || [null, null, null, null]; seatBeat(); paint(); store(); }
  const HOW = say.textContent, tell = t => { say.textContent = t; say.classList.add('news'); clearTimeout(tell.t); tell.t = setTimeout(() => { say.textContent = HOW; say.classList.remove('news'); }, 5200); };
  $('#genres').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.g === g) return; remember(); lastEdit = Date.now(); load(b.dataset.g, 0); if (S.state === 'stopped') S.ready(g); });
  $('#genres').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b) S.ready(b.dataset.g); });
  $('#next').addEventListener('click', () => { remember(); lastEdit = Date.now(); load(g, (gi + 1) % D.grooves[g].length); if (S.state === 'stopped') S.play(); });
  undoB.addEventListener('click', () => { const p = past.pop(); if (!p) return; load(...p); tell('Back to how it was.'); if (undoB.disabled) play.focus({ preventScroll: true }); });
  resetB.addEventListener('click', e => { remember(); load(g, gi); if (!e.detail) play.focus({ preventScroll: true }); tell(groove().n + ', the way it started.'); });
  // tap on a phone, or press and sweep with a mouse. The first touch makes that lane yours; the rest of the band plays on
  const tick = navigator.vibrate ? e => { if (e.pointerType !== 'mouse') try { navigator.vibrate(7); } catch (x) {} } : nothing; $('.bench').addEventListener('pointerup', e => { if (e.target.closest('.cell, [data-word], [data-move]')) tick(e); });
  let brush = null; const set = (el, on) => { const r = +el.dataset.r, s = +el.dataset.s, c = view(r, shown)[s]; if (!!c.on === on) return; if (!mine[r]) { mine[r] = { from: shown, bits: view(r, shown).map(c => c.on) }; laneEl[r].classList.add('mine'); if (S.state !== 'stopped') tell('The ' + laneName(r) + (r === 2 ? ' are' : ' is') + ' yours now. The rest keeps playing.'); } mine[r].bits[s] = on ? 1 : 0; mine[r].cells = null; draw(shown); lastEdit = Date.now(); if (on) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 280); } if (on) S.tap(c.h.map(h => [...h.slice(0, 2), h[2] - s, ...h.slice(3)])); undoB.disabled = false; resetB.disabled = false; store(); };
  grid.addEventListener('pointerdown', e => { const b = e.target.closest('.cell'); if (b && e.pointerType === 'mouse' && e.button === 0) { remember(); brush = b.getAttribute('aria-pressed') !== 'true'; set(b, brush); } });
  grid.addEventListener('pointerover', e => { const b = e.target.closest('.cell'); if (b && brush !== null) set(b, brush); }); addEventListener('pointerup', () => setTimeout(() => brush = null));
  grid.addEventListener('click', e => { const m = e.target.closest('[data-mute]'); if (m) { const r = +m.dataset.mute, on = !S.mute[r]; S.setMute(r, on); press(m, on); m.parentElement.classList.toggle('muted', on); return; } const b = e.target.closest('.cell'); if (b && (e.detail === 0 || brush === null)) { remember(); set(b, b.getAttribute('aria-pressed') !== 'true'); } });
  grid.addEventListener('keydown', e => { const b = e.target.closest('.cell'), d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!b || !d) return; const n = (cellsEl[+b.dataset.r + d[0]] || [])[+b.dataset.s + d[1]]; if (n) { n.focus(); e.preventDefault(); } });
  grid.addEventListener('focusin', e => { const b = e.target.closest('.cell'); if (b) { $$('.cell[tabindex="0"]', grid).forEach(x => x.tabIndex = -1); b.tabIndex = 0; } });

  // the eight words are a drum kit
  const KIT = [() => [[0, 'k', 0, 114, 0]], () => [[2, 'h', 0, 86, 0]], () => [[1, 's', 0, 110, 0], [1, 'c', 0, 74, .02]], () => [[3, 'b', 0, 94, 0, HOME[g], 5], [0, 'k', 0, 104, 0]], () => [[2, 'o', 0, 82, 0]], () => [[1, 'r', 0, 112, 0]], () => [[1, 's', 0, 62, 0], [1, 's', .5, 84, 0], [1, 's', 1, 110, 0]], () => [[2, 'x', 0, 104, 0], [0, 'k', 0, 122, 0], [3, 'b', 0, 94, 0, HOME[g], 9, -5]]];
  const light = i => { const b = words[i]; b.classList.add('lit'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('lit'), 130); };
  words.forEach((b, i) => b.addEventListener('click', () => { S.tap(KIT[i](), true); light(i); }));

  // play, and what the page does while it plays
  let col = [], offscreen = true, leaving = 0, others = false; const dockSteps = $$('.steps i', dock);
  // the strip along the bottom only comes out when a beat you asked to keep is playing somewhere you can't see it. It has a place of its own: the page ends above it
  const offer = () => { const out = S.state === 'playing' && offscreen && loopB.checked; if (dock.hidden === !out) return; if (!out && dock.contains(document.activeElement)) play.focus({ preventScroll: true }); dock.hidden = !out; root.classList.toggle('docked', out); };
  S.onStep = (j, b) => { if (j === 0 || b !== shown) { draw(b); barsEl.forEach((x, i) => x.classList.toggle('at', i === b)); } col.forEach(x => x.classList.remove('at')); col = cellsEl.map(r => r[j]); col.push(dockSteps[j]); col.forEach(x => x.classList.add('at')); if (j % 4 === 0) nums.forEach((n, i) => n.classList.toggle('lit', i === j / 4)); if (j % 2 === 0) light(j / 2); };
  // the water at the top and the light behind the desk both move with the kick and the snare
  const lo = $('.pulse.lo'), hi = $('.pulse.hi'), breathe = (e, v, t) => { if (!still.matches && !offscreen && e.animate) e.animate([{ opacity: v }, { opacity: 0 }], { duration: t, easing: 'cubic-bezier(.2,.6,.3,1)' }); };
  S.onHit = (r, v) => { W.hit(r, v); if (r === 0) breathe(lo, .3 + v * .6, 520); else if (r === 1 && v > .5) breathe(hi, v * .8, 440); };
  S.onState = s => { const on = s !== 'stopped'; plays.forEach(p => { p.classList.toggle('on', on && s !== 'loading'); p.classList.toggle('busy', s === 'loading'); $('span', p).textContent = s === 'loading' ? 'Loading' : on ? 'Stop' : 'Play'; }); $('.desk').classList.toggle('live', on && s !== 'loading'); if (!on) { col.forEach(b => b.classList.remove('at')); col = []; nums.forEach(n => n.classList.remove('lit')); barsEl.forEach(x => x.classList.remove('at')); if (!auditing) draw(0); if (S.trouble) tell(S.trouble === 'deaf' ? 'No sound is getting out. Check your speakers or headphones, then press Play again.' : 'The drums didn\'t load. Check your connection, then press Play again.'); } if (s === 'playing' && !others && !saver) { others = true; setTimeout(() => KEYS.reduce((p, k) => p.then(() => S.ready(k)), Promise.resolve()), 2500); } offer(); };
  plays.forEach(p => p.addEventListener('click', () => S.toggle())); $('.halt', dock).addEventListener('click', () => S.stop());
  // scroll away and it finishes the bar and fades, unless you asked it to keep going. It never starts again by itself
  const wander = () => { clearTimeout(leaving); if (offscreen && S.state === 'playing' && !loopB.checked && !auditing) leaving = setTimeout(() => { if (!offscreen || loopB.checked) return; if (Date.now() - lastEdit < 1500) return wander(); S.finish(); }, 900); if (!offscreen && S.state === 'ending') S.stay(); offer(); };
  const saver = navigator.connection && navigator.connection.saveData; let auditing = false;
  // the drums load on the first sign of life near them (a scroll, a touch, the pointer moving): ready before anyone reaches Play, and never in the way of the opening picture
  let alive = false, due = false; const drums = () => { due = true; if (alive) S.ready(g); }, stir = () => { if (alive) return; alive = true; if (due) S.ready(g); }; for (const n of ['scroll', 'pointermove', 'pointerdown', 'touchstart', 'keydown']) addEventListener(n, stir, { once: true, passive: true });
  new IntersectionObserver(es => { offscreen = !es[es.length - 1].isIntersecting; if (!offscreen) drums(); wander(); }, { rootMargin: '-60px 0px' }).observe($('#beat')); loopB.addEventListener('change', wander); loopB.checked = false;
  // the kit is fetched as the playground comes close, so the first tap makes a sound straight away
  if (!saver) { const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); drums(); } }, { rootMargin: '500px' }); near.observe($('#beat')); }

  // Moves: one at a time; press another while it runs and that one goes next
  let after = null; const queue = b => { if (after) after.classList.remove('wait'); after = b; if (b) b.classList.add('wait'); };
  const move = async b => { const t = await S.move(b.dataset.move); if (!t) { if (S.state === 'playing') queue(b); return; } b.style.setProperty('--t', t + 's'); b.classList.add('run'); setTimeout(() => { b.classList.remove('run'); const n = after; queue(null); if (n && S.state === 'playing') move(n); }, t * 1000 + 90); };
  $$('[data-move]').forEach(b => b.addEventListener('click', () => { lastEdit = Date.now(); move(b); }));

  // a beat inside its link: the same kind of link the live site already opens
  const code = () => 'beat-' + KEYS.indexOf(g) + '-' + [0, 1, 2, 3].map(r => parseInt((mine[r] ? mine[r].bits : lane(groove(), 0, r).map(c => c.on)).join(''), 2).toString(16).padStart(4, '0')).join('') + (gi ? '-' + gi : '');
  const copy = async (text, b, done) => { const t = b.querySelector('span') || b, was = t.dataset.was || t.textContent; t.dataset.was = was; try { await navigator.clipboard.writeText(text); t.textContent = done; } catch (e) { t.textContent = text.replace('https://', ''); } clearTimeout(b._c); b._c = setTimeout(() => t.textContent = was, 2600); };
  $('#share').addEventListener('click', async e => { const b = e.currentTarget, url = 'https://stormwavedaw.com/#' + code(); if (navigator.share) { try { await navigator.share({ title: 'STORMWAVE', text: 'Listen to the beat I made on STORMWAVE', url }); return; } catch (x) { if (x.name === 'AbortError') return; } } copy(url, b, 'Copied. Paste it to your mate'); });
  const open = () => { const m = /^#beat-([0-3])-([0-9a-f]{16})(?:-([1-9]))?$/.exec(location.hash); if (!m) return false; const k = KEYS[m[1]], i = Math.min(+m[3] || 0, D.grooves[k].length - 1), v = D.grooves[k][i]; g = k; load(k, i, [0, 1, 2, 3].map(r => { const bits = parseInt(m[2].slice(r * 4, r * 4 + 4), 16).toString(2).padStart(16, '0').split('').map(Number); return bits.join('') === lane(v, 0, r).map(c => c.on).join('') ? null : { from: 0, bits }; })); $('#beat').scrollIntoView(); return true; };
  const start = () => { if (open()) return; let last = null; try { last = JSON.parse(sessionStorage.getItem('sw-beat2')); } catch (e) {} const i = last && D.grooves[last[0]] ? D.grooves[last[0]].findIndex(v => v.id === last[1]) : -1; if (i >= 0 && Array.isArray(last[2]) && last[2].length === 4 && last[2].every(m => !m || m.from >= 0 && m.from < 8 && m.bits.length === 16)) load(last[0], i, last[2]); else load('trap', 0); };
  if (D) { start(); addEventListener('hashchange', open); }

  // ---- hear the roll that's in the picture, lit as each hit really sounds ----
  const hear = $('#hear'), hits = $$('.hits i'), AT = [.1003, .2148, .3283, .4428, .5572, .6708, .7853, .8997], TOP = [71.8, 43.6, 20.8, 8, 8, 20.8, 43.6, 71.8]; hits.forEach((h, i) => { h.style.left = (AT[i] * 100 - 2.3) + '%'; h.style.top = TOP[i] + '%'; });
  const ROLL = [38, 74, 102, 118, 118, 102, 74, 38]; let rollOn = 0;
  const endRoll = () => { rollOn = 0; hear.classList.remove('on'); hits.forEach(h => h.classList.remove('lit')); };
  hear.addEventListener('click', async () => {
    if (rollOn) { endRoll(); S.stop(); seatBeat(); return; } const me = rollOn = Date.now(), v = D.grooves.trap[0], bar = v.b[1].filter(h => h[0] !== 2 || h[2] < 5 || h[2] >= 10).concat(ROLL.map((x, i) => [2, 'h', 6 + i / 2, x, 0]));
    S.stop(); hear.classList.add('on'); await S.use('trap', v.bpm, v.g, reader(v, [null, null, null, null])); const p = await S.phrase(bar); if (rollOn !== me) return; const end = () => { if (rollOn !== me) return; endRoll(); if (S.state === 'stopped') { S.stop(); seatBeat(); } }; if (!p) return end();
    const run = () => { if (rollOn !== me) return; if (!p.live()) return end(); const t = p.now() - p.at; hits.forEach((h, i) => { const s = t - (6 + i / 2) * p.step; h.classList.toggle('lit', s >= 0 && s < .07); }); if (t > p.len) return end(); requestAnimationFrame(run); }; run();
  });

  // ---- windows: see the whole thing ----
  // each view is a film of the real app. It loads when its tab is opened and plays without sound; nothing moves by itself for anyone who asked their device for less motion or less data
  const VIEWS = { arrange: ['Drag a section and everything in it moves with it, even while the song plays.', 'nw/img/studio.webp'], record: ['Arm the track, press record and sing. The red clip is the take going down.', 'nw/img/record.webp'], edit: ['Drag a note to move it. Pull its end to stretch it. Draw how hard each one hits.', 'nw/video/edit.webp'], mix: ['Raise the vocal until the marker turns green. That is where your genre usually sits it.', 'nw/img/mix.webp'] };
  const small = matchMedia('(max-width: 43.75em)'), tour = $('#tour'), tpic = $('#tpic'), tvid = $('#tvid'), tplay = $('#tplay'), tabs = $$('[data-view]', tour), tabRow = tabs[0].parentElement, look = $('#look');
  let onView = null, rolling = false;
  const sayFilm = () => { const on = !tvid.paused; tplay.classList.toggle('on', on); $('span', tplay).textContent = on ? 'Pause' : 'Play the film'; };
  const roll = () => { const p = tvid.play(); if (p) p.catch(sayFilm); sayFilm(); };
  const underTab = () => { const b = tabs.find(t => t.dataset.view === onView); if (!b || !b.offsetWidth) return; for (const [k, v] of [['--x', b.offsetLeft], ['--y', b.offsetTop], ['--w', b.offsetWidth], ['--h', b.offsetHeight]]) tabRow.style.setProperty(k, v + 'px'); tabRow.classList.add('slid'); };
  const visit = k => { onView = k; const base = 'nw/video/' + k + (small.matches ? '-p' : ''), cap = VIEWS[k][0], first = new Image(); tabs.forEach(t => { const on = t.dataset.view === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); underTab(); tour.dataset.view = k; $('#tpanel').setAttribute('aria-labelledby', 't-' + k); $('#tcap').textContent = cap; $('.real', tour).textContent = small.matches ? 'Phone close-up of the real app, without sound. Tap Whole window for the full studio.' : 'Filmed in the real app, without sound.';
    tvid.pause(); first.src = base + '.webp'; (first.decode ? first.decode() : Promise.resolve()).catch(nothing).then(() => { if (onView !== k) return; tvid.classList.remove('up'); tpic.src = first.src; tpic.alt = 'STORMWAVE on screen. ' + cap; tvid.src = base + '.mp4'; rolling ? roll() : sayFilm(); }); };
  tvid.addEventListener('playing', () => { tvid.classList.add('up'); sayFilm(); }); tvid.addEventListener('pause', sayFilm);
  tplay.addEventListener('click', () => { rolling = tvid.paused; rolling ? roll() : tvid.pause(); });
  $$('[data-tour]').forEach(b => b.addEventListener('click', () => { rolling = false; tour.showModal(); visit(b.dataset.tour); }));
  tour.addEventListener('close', () => { onView = null; rolling = false; tvid.pause(); tvid.classList.remove('up'); tvid.removeAttribute('src'); tvid.load(); });
  tabs.forEach((t, i) => { t.addEventListener('click', () => { if (onView !== t.dataset.view) visit(t.dataset.view); }); t.addEventListener('keydown', e => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const n = tabs[(to + tabs.length) % tabs.length]; n.focus(); visit(n.dataset.view); }); });
  addEventListener('resize', () => { if (onView) underTab(); }); small.addEventListener('change', () => { if (onView) visit(onView); });
  // on a phone the film is a close-up, so the whole window is one tap away
  const bigger = (src, cap) => { const p = $('#lpic'); p.src = src; p.alt = cap; $('#lcap').textContent = cap; look.showModal(); p.parentElement.scrollLeft = 0; };
  $('#twhole').addEventListener('click', () => { const was = !tvid.paused; tvid.pause(); bigger(VIEWS[onView][1], $('[aria-selected="true"]', tour).textContent + ', the whole window'); look.addEventListener('close', () => { if (was && onView) roll(); }, { once: true }); });
  document.addEventListener('click', e => { const b = e.target.closest('.shot'); if (b) bigger(b.dataset.big, b.dataset.cap); });
  $$('dialog').forEach(d => { $('.shut', d).addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); });
  // drag the big picture about with a mouse, too
  $$('.pan').forEach(p => { let from = null; p.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && p.scrollWidth > p.clientWidth) from = [e.clientX, p.scrollLeft]; }); addEventListener('pointermove', e => { if (from) p.scrollLeft = from[1] - (e.clientX - from[0]); }); addEventListener('pointerup', () => from = null); $('img', p).draggable = false; });

  // ---- themes ----
  const looks = $('#looks'), frame = $('#frame'), names = $$('[data-look]'); let want = 0;
  names.forEach(b => b.addEventListener('click', () => { const k = b.dataset.look, name = $('span', b).textContent, shot = $('.shot', frame), me = ++want; names.forEach(x => press(x, x === b)); looks.style.setProperty('--g', b.style.getPropertyValue('--c')); looks.style.setProperty('--g2', b.style.getPropertyValue('--d')); shot.dataset.big = `nw/img/look-${k}.webp`; shot.dataset.cap = name; shot.setAttribute('aria-label', 'See it bigger: the same song in ' + name);
    const i = new Image(); i.alt = ''; i.width = 1920; i.height = 1152; i.src = `nw/img/look-${k}${small.matches ? '-p' : ''}.webp`; const p = document.createElement('picture'); p.append(i); const lit = document.createElement('picture'), li = new Image(); lit.className = 'amb'; lit.setAttribute('aria-hidden', 'true'); li.alt = ''; li.src = `nw/img/glow-look-${k}${small.matches ? '-p' : ''}.webp`; lit.append(li); (i.decode ? i.decode() : Promise.resolve()).catch(nothing).then(() => { if (me !== want) return; const old = $$('picture', shot); old[old.length - 1].after(p); const olds = $$(':scope > .amb', frame); olds[olds.length - 1].after(lit); p.offsetWidth; p.classList.add('up'); lit.classList.add('up'); setTimeout(() => olds.forEach(o => o.remove()), 540); setTimeout(() => { old.forEach(o => o.remove()); }, 320); }); }));

  // ---- pictures are there before you are ----
  // the first move down the page fetches the drums if they're next, then the rest of the pictures in reading order; a theme starts loading as the pointer reaches it, and the first one you press brings the others. Never on a connection that asked to save data
  const thrifty = !!(navigator.connection && navigator.connection.saveData), wear = k => ['look-', 'glow-look-'].map(n => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = `nw/img/${n}${k}${small.matches ? '-p' : ''}.webp`; }));
  let ahead = () => { ahead = nothing; Promise.race([due ? S.ready(g) : 0, new Promise(r => setTimeout(r, 2500))]).catch(nothing).then(() => $$('img[loading=lazy]').forEach(i => { i.loading = 'eager'; })); }, rest = async () => { rest = nothing; for (const b of names) await Promise.all(wear(b.dataset.look)); };
  if (!thrifty) { for (const n of ['scroll', 'pointerdown', 'keydown']) addEventListener(n, () => ahead(), { once: true, passive: true }); names.forEach(b => { b.addEventListener('pointerenter', () => wear(b.dataset.look), { once: true, passive: true }); b.addEventListener('click', () => rest()); }); }

  // ---- the whole story takes the short one's place, and the button stays under your finger ----
  const whole = $('.whole'), handle = $('summary', whole); handle.addEventListener('click', e => { e.preventDefault(); const at = handle.getBoundingClientRect().top; whole.open = !whole.open; whole.parentElement.classList.toggle('full', whole.open); $('span', handle).textContent = whole.open ? 'Back to the short one' : 'Read the whole story'; scrollBy(0, handle.getBoundingClientRect().top - at); });

  // ---- then and now ----
  const ba = $('#ba'), slide = $('input', ba); slide.addEventListener('input', () => ba.style.setProperty('--at', slide.value + '%'));

  // ---- will it run on my computer? ----
  const os = $('#macos'), chip = $('#chip'), verdict = $('#verdict'), firstSay = verdict.textContent;
  const judge = () => {
    const o = os.value, c = chip.value; chip.hidden = o !== 'win'; let cls = '', say = firstSay;
    if (o === 'yes') { cls = 'yes'; say = 'Yes, STORMWAVE runs on your Mac.'; }
    if (o === 'no') { cls = 'no'; say = 'Not yet: STORMWAVE needs macOS 12 or newer. Your Mac may be able to update for free in System Settings, General, Software Update.'; }
    if (o === 'oldwin') { cls = 'no'; say = 'Not yet: STORMWAVE needs Windows 10 or 11, 64-bit.'; }
    if (o === 'win') { say = 'Nearly: which chip is in it?'; if (c === 'arm') { cls = 'no'; say = 'Not yet: STORMWAVE for Windows is made for Intel and AMD chips.'; } else if (c) { cls = 'yes'; say = 'Yes, STORMWAVE runs on your PC.'; } }
    verdict.className = cls; verdict.textContent = say;
  }; os.addEventListener('change', judge); chip.addEventListener('change', judge); judge();

  // ---- send it to my computer ----
  const send = $('#send'), LINK = 'https://stormwavedaw.com/'; $$('[data-send]').forEach(b => b.addEventListener('click', () => send.showModal())); $('#copy').addEventListener('click', e => copy(LINK, e.currentTarget, 'Copied. Open it on your computer')); if (navigator.share) { const b = $('#shareMac'); b.hidden = false; b.addEventListener('click', () => navigator.share({ title: 'STORMWAVE', text: 'Open this on your Mac or PC', url: LINK }).catch(e => { if (e.name !== 'AbortError') copy(LINK, b, 'Copied. Open it on your computer'); })); }

  // ---- menu ----
  const menu = $('.menu'); menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } }); document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });

  // ---- the sale ends by itself, at midnight on Sunday 10 January 2027 in Perth ----
  if (Date.now() >= Date.UTC(2027, 0, 10, 16)) { $$('[data-after]').forEach(e => e.textContent = e.dataset.after); $$('[data-after-href]').forEach(e => e.href = e.dataset.afterHref); $$('[data-sale]').forEach(e => e.remove()); }

})();

// Phone art direction: a readable framed detail or the entire workspace, never stretched.
(() => {
  const buttons = [...document.querySelectorAll('[data-signal-view]')], source = document.getElementById('signal-mobile-preview'), stage = document.querySelector('.signal-home .stage');
  if (!source || !stage) return;
  buttons.forEach(b => b.addEventListener('click', () => {
    const whole = b.dataset.signalView === 'whole'; stage.classList.toggle('signal-whole', whole);
    source.srcset = whole ? 'nw/img/studio-m.webp' : 'nw/img/studio-phone.webp';
    source.width = whole ? 1440 : 1200; source.height = whole ? 864 : 967;
    buttons.forEach(x => x.setAttribute('aria-pressed', String(x===b)));
  }));
})();
