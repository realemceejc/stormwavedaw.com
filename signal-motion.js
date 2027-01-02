(() => {
  // Original visual-only motion; no audio, scroll interception, data collection or network calls.
  const html = document.documentElement, body = document.body;
  if (!body.matches('.signal-home,.signal-inner')) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const progress = document.createElement('div');
  progress.className = 'signal-scroll-progress'; progress.setAttribute('aria-hidden','true');
  const progressLine = document.createElement('i'); progress.append(progressLine); body.prepend(progress);
  const header = document.querySelector('.hero,.page-hero');
  if (header) {
    const light = document.createElement('div');
    light.className='signal-aurora';light.setAttribute('aria-hidden','true');
    light.innerHTML='<i></i><i></i><i></i>';header.prepend(light);
  }
  let frame = 0;
  const update = () => { frame=0;const max=html.scrollHeight-innerHeight;progressLine.style.transform='scaleX('+Math.max(0,Math.min(1,max>0?scrollY/max:0))+')';};
  const schedule = () => {if(!frame)frame=requestAnimationFrame(update)};
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});schedule();
  let stopped=false;
  try {stopped=sessionStorage.getItem('signal-motion')==='off'}catch{}
  const toggles=[];
  const motion = () => {const pause=preference.matches||stopped;html.toggleAttribute('data-signal-motion-off',pause);document.dispatchEvent(new CustomEvent('signal-motion-change',{detail:{paused:pause}}));toggles.forEach(t=>{t.setAttribute('aria-pressed',String(pause));t.disabled=preference.matches;t.textContent=preference.matches?'Motion paused by device settings':pause?'Motion paused · Enable effects':'Motion on · Pause effects'});};
  const footer=document.querySelector('footer:not(.tour)');
  if(footer){
    const btn=document.createElement('button');btn.type='button';btn.className='signal-motion-toggle';btn.setAttribute('aria-label','Toggle decorative website motion');toggles.push(btn);
    const cell=document.createElement('div');cell.className='signal-motion-control';cell.append(btn);footer.append(cell);
    btn.addEventListener('click',()=>{ if(preference.matches){btn.textContent='Motion paused by device settings';return}stopped=!stopped;try{sessionStorage.setItem('signal-motion',stopped?'off':'on')}catch{}motion();});
  }
  preference.addEventListener('change',motion);motion();
  if(!('IntersectionObserver' in window))return;
  const candidates=[...document.querySelectorAll('.signal-workflow,.signal-card,.signal-plugin,.sec>.head,.sec>.show,.sec>.offer,.sec>.tale,.feature>.head,.feature>.shot,.feature>.split,.plug,.page-hero .stage,.price-grid,.facts,.gallery figure,.final')];
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(!e.isIntersecting)continue;
      observer.unobserve(e.target);
      if(preference.matches||stopped)continue;
      e.target.classList.add('signal-rise-in');
    }
  },{rootMargin:'0px 0px -4% 0px',threshold:.14});
  candidates.forEach(e=>observer.observe(e));
})();