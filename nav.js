(function(){
  var top=document.getElementById('top'); if(!top) return;
  var sale=document.querySelector('.sw-sale'), tall=sale&&Date.now()<Date.UTC(2027,0,10,16)?sale.offsetHeight:0;   // (the sale line above: the bar sits under it, then follows it up)
  var solid=function(){top.classList.toggle('solid',scrollY>10); if(sale) top.style.top=Math.max(0,tall-scrollY)+'px'}; solid(); addEventListener('scroll',solid,{passive:true});
  var burger=top.querySelector('.sw-burger');
  function shut(){top.classList.remove('open');document.documentElement.classList.remove('sw-lock');burger.setAttribute('aria-expanded','false')}
  burger.addEventListener('click',function(){var o=top.classList.toggle('open');document.documentElement.classList.toggle('sw-lock',o);burger.setAttribute('aria-expanded',o)});
  top.querySelectorAll('.sw-dd>button').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();var d=b.parentNode,o=d.classList.toggle('open');b.setAttribute('aria-expanded',o)})});
  document.addEventListener('click',function(e){if(!e.target.closest('.sw-dd'))top.querySelectorAll('.sw-dd.open').forEach(function(d){d.classList.remove('open')})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){shut();top.querySelectorAll('.sw-dd.open').forEach(function(d){d.classList.remove('open')})}});
  top.querySelectorAll('.sw-nav a').forEach(function(a){a.addEventListener('click',shut)});
})();
/* STORMWAVE runs on a Mac. On a phone, tablet or PC, offer to send the link there.
   It opens the visitor's own email, messages or share menu: nothing is sent to us or kept. */
(function(){
  var n=navigator, mac=/Mac/.test(n.platform||n.userAgent)&&!(n.maxTouchPoints>1)&&!/iPhone|iPad|iPod/.test(n.userAgent);
  if(mac&&location.hash!=='#send-to-mac') return;
  var touch=matchMedia('(pointer:coarse)').matches, url='https://stormwavedaw.com/', line='Open this on your Mac to get STORMWAVE, free for 30 days: '+url, box, last;
  function build(){
    box=document.createElement('dialog'); box.className='sw-send'; box.setAttribute('aria-labelledby','swSendT');
    box.innerHTML='<h2 id="swSendT">Send it to your Mac</h2><p>STORMWAVE runs on a Mac. Send yourself the link and open it there.</p>'
      +'<a href="mailto:?subject='+encodeURIComponent('STORMWAVE for my Mac')+'&body='+encodeURIComponent(line)+'">Email it to myself</a>'
      +(touch?'<a href="sms:?&body='+encodeURIComponent(line)+'">Text it to myself</a>':'')
      +(n.share?'<button type="button" data-do="share">More ways to send it</button>':'')
      +'<button type="button" data-do="copy">Copy the link</button>'
      +'<small>This opens your own apps. We never see your email or number.</small><button type="button" class="x" data-do="shut" aria-label="Close">×</button>';
    document.body.appendChild(box);
    box.addEventListener('click',function(e){
      var d=e.target.dataset?e.target.dataset.do:''; if(e.target===box||d==='shut') box.close();
      if(d==='share') n.share({title:'STORMWAVE',text:'STORMWAVE for my Mac',url:url}).catch(function(){});
      if(d==='copy'){ var b=e.target, ok=function(){b.textContent='Copied'; setTimeout(function(){b.textContent='Copy the link'},2200)}, no=function(){b.textContent='stormwavedaw.com'}; n.clipboard?n.clipboard.writeText(url).then(ok,no):no(); }
    });
    box.addEventListener('close',function(){ if(last) last.focus({preventScroll:true}); });
  }
  document.querySelectorAll('.hero .ctas,.page-hero .ctas,.final .ctas,.price.trial').forEach(function(c){
    var b=document.createElement('button'); b.type='button'; b.className='btn ghost sw-tomac'; b.textContent='Send it to my Mac';
    b.addEventListener('click',function(){ last=b; if(!box) build(); box.showModal(); });
    var first=c.querySelector('.btn'); first?first.parentNode.insertBefore(b,first.nextSibling):c.appendChild(b);
  });
})();
/* The Christmas Special ends at midnight on Sunday 10 January 2027 in Perth (16:00 that day, UTC). From then every page
   shows the full price by itself: data-after is the new wording, data-after-href the new link, data-sale goes. */
(function(){
  if(Date.now()<Date.UTC(2027,0,10,16)) return;
  document.querySelectorAll('[data-after]').forEach(function(e){e.textContent=e.dataset.after});
  document.querySelectorAll('[data-after-href]').forEach(function(e){e.href=e.dataset.afterHref});
  document.querySelectorAll('[data-sale]').forEach(function(e){e.remove()});
})();
