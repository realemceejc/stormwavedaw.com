/* STORMWAVE: where the chrome waves sit on the inside pages. Behind the main picture, and under the last word. © Storm Forge Studios */
(() => {
  const W = window.SW && SW.world; if (!W || !W.ok) return;
  const topOf = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
  const hero = document.querySelector('.page-hero,.hero'), fin = document.querySelector('.final');
  const pic = hero && hero.querySelector('.stage,.shot,.waveslot');
  function set() {
    const v = innerHeight, b = [];
    if (pic) b.push(pic.className === 'waveslot' ? { y: topOf(pic) + pic.offsetHeight / 2, big: .13 } : { y: topOf(pic) + Math.min(pic.offsetHeight / 2, v * .12), big: innerWidth > 760 ? .27 : .24 });
    if (fin) b.push({ y: topOf(fin) + fin.offsetHeight - (innerWidth > 760 ? 160 : 125), big: .15 });
    W.bands = b.map(o => ({ big: o.big, at: s => o.y - s }));
  }
  let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(set, 120); }).observe(document.body); addEventListener('load', set); set();
})();
/* short silent films play only while they're on the screen */
(() => { const v = document.querySelectorAll('video[data-loop]'); if (!v.length || matchMedia('(prefers-reduced-motion:reduce)').matches) { v.forEach(x => x.controls = true); return; } const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .2 }); v.forEach(x => io.observe(x)); })();
