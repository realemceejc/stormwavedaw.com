(function(){
  var top=document.getElementById('top'); if(!top) return;
  var sale=document.querySelector('.sw-sale'), tall=sale&&Date.now()<Date.UTC(2027,0,10,16)?sale.offsetHeight:0;   // (the sale line above: the bar sits under it, then follows it up)
  var solid=function(){top.classList.toggle('solid',scrollY>10); if(sale) top.style.top=Math.max(0,tall-scrollY)+'px'}; solid(); addEventListener('scroll',solid,{passive:true});
  var burger=top.querySelector('.sw-burger');
  function shut(){top.classList.remove('open');document.documentElement.classList.remove('sw-lock');burger.setAttribute('aria-expanded','false')}
  burger.addEventListener('click',function(){var o=top.classList.toggle('open');document.documentElement.classList.toggle('sw-lock',o);burger.setAttribute('aria-expanded',o)});
  top.querySelectorAll('.sw-dd>button').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();var d=b.parentNode,o=d.classList.toggle('open');b.setAttribute('aria-expanded',o)})});
  document.addEventListener('click',function(e){if(!e.target.closest('.sw-dd'))top.querySelectorAll('.sw-dd.open').forEach(function(d){d.classList.remove('open');d.querySelector('button').setAttribute('aria-expanded','false')})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){var open=top.classList.contains('open'), dropdown=top.querySelector('.sw-dd.open');shut();top.querySelectorAll('.sw-dd.open').forEach(function(d){d.classList.remove('open');d.querySelector('button').setAttribute('aria-expanded','false')});if(open)burger.focus();else if(dropdown)dropdown.querySelector('button').focus()}});
  top.querySelectorAll('.sw-nav a').forEach(function(a){a.addEventListener('click',shut)}); matchMedia('(min-width:1061px)').addEventListener('change',shut);
})();
/* STORMWAVE runs on a Mac or a Windows PC. On a PC, the Windows download sits beside the trial. On a phone, a tablet or anything
   else, offer to send the link to a computer: it opens the visitor's own email, messages or share menu, and nothing is sent to us or kept. */
(function(){
  var n=navigator, mac=/Mac/.test(n.platform||n.userAgent)&&!(n.maxTouchPoints>1)&&!/iPhone|iPad|iPod/.test(n.userAgent);
  var win=/Win/.test(n.platform||n.userAgent)&&!/Android|iPhone|iPad|iPod/.test(n.userAgent), here=location.pathname.indexOf('/windows/')===0, test=location.hash==='#send-to-mac';
  if(mac&&!test) return;
  var spots='.hero .ctas,.page-hero .ctas,.final .ctas,.price.trial';
  if(win&&!test){
    if(!here) document.querySelectorAll(spots).forEach(function(c){
      if(c.querySelector('a[href="/windows/"]')) return;
      var a=document.createElement('a'), first=c.querySelector('.btn'); a.className='btn ghost'; a.href='/windows/'; a.textContent='Download for Windows'; first?first.parentNode.insertBefore(a,first.nextSibling):c.appendChild(a);
    });
    return;
  }
  var touch=matchMedia('(pointer:coarse)').matches, url='https://stormwavedaw.com/'+(here?'windows/':''), line='Open this on your computer to get STORMWAVE, free for 30 days: '+url, box, last;
  function build(){
    box=document.createElement('dialog'); box.className='sw-send'; box.setAttribute('aria-labelledby','swSendT');
    box.innerHTML='<h2 id="swSendT">Send it to your computer</h2><p>'+(here?'It runs on a Windows PC.':'STORMWAVE runs on a Mac or a Windows PC.')+' Send yourself the link and open it there.</p>'
      +'<a href="mailto:?subject='+encodeURIComponent('STORMWAVE for my computer')+'&body='+encodeURIComponent(line)+'">Email it to myself</a>'
      +(touch?'<a href="sms:?&body='+encodeURIComponent(line)+'">Text it to myself</a>':'')
      +(n.share?'<button type="button" data-do="share">More ways to send it</button>':'')
      +'<button type="button" data-do="copy">Copy the link</button>'
      +'<small>This opens your own apps. We never see your email or number.</small><button type="button" class="x" data-do="shut" aria-label="Close">×</button>';
    document.body.appendChild(box);
    box.addEventListener('click',function(e){
      var d=e.target.dataset?e.target.dataset.do:''; if(e.target===box||d==='shut') box.close();
      if(d==='share') n.share({title:'STORMWAVE',text:'STORMWAVE for my computer',url:url}).catch(function(){});
      if(d==='copy'){ var b=e.target, ok=function(){b.textContent='Copied'; setTimeout(function(){b.textContent='Copy the link'},2200)}, no=function(){b.textContent='stormwavedaw.com'}; n.clipboard?n.clipboard.writeText(url).then(ok,no):no(); }
    });
    box.addEventListener('close',function(){ if(last) last.focus({preventScroll:true}); });
  }
  document.querySelectorAll(spots).forEach(function(c){
    var b=document.createElement('button'), down=c.querySelector('a[download]'); b.type='button'; b.className='btn '+(down?'gold':'ghost')+' sw-tomac'; b.textContent='Send it to my computer';
    b.addEventListener('click',function(){ last=b; if(!box) build(); box.showModal(); });
    if(down){ down.className='btn ghost'; down.parentNode.insertBefore(b,down); return; }   // (on a phone, sending it comes before downloading it)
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
