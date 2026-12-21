(function(){
  var top=document.getElementById('top'); if(!top) return;
  var solid=function(){top.classList.toggle('solid',scrollY>10)}; solid(); addEventListener('scroll',solid,{passive:true});
  var burger=top.querySelector('.sw-burger');
  function shut(){top.classList.remove('open');document.documentElement.classList.remove('sw-lock');burger.setAttribute('aria-expanded','false')}
  burger.addEventListener('click',function(){var o=top.classList.toggle('open');document.documentElement.classList.toggle('sw-lock',o);burger.setAttribute('aria-expanded',o)});
  top.querySelectorAll('.sw-dd>button').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();var d=b.parentNode,o=d.classList.toggle('open');b.setAttribute('aria-expanded',o)})});
  document.addEventListener('click',function(e){if(!e.target.closest('.sw-dd'))top.querySelectorAll('.sw-dd.open').forEach(function(d){d.classList.remove('open')})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){shut();top.querySelectorAll('.sw-dd.open').forEach(function(d){d.classList.remove('open')})}});
  top.querySelectorAll('.sw-nav a').forEach(function(a){a.addEventListener('click',shut)});
})();
