(function(){
  var d=document,root=d.documentElement,ROOT=root.dataset.root||'';
  var calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var all=root.classList.contains('all-views');           // in-app preview: every view in one page
  var VIEWS=['muse-explorer','decentralized-mr','ctbc-hr-system','bring-back-the-lights','cold-chain','hydro-glide','cv','about'];

  // Old links such as /#muse-explorer now live at /muse-explorer/.
  if(!all&&root.dataset.page==='home'&&VIEWS.indexOf(location.hash.slice(1))>-1){
    location.replace(ROOT+location.hash.slice(1)+'/'+(location.protocol==='file:'?'index.html':''));return;
  }
  // Opened from a folder instead of a server: point links at the actual files.
  if(location.protocol==='file:'&&!all){
    [].forEach.call(d.querySelectorAll('a[href]'),function(a){
      var h=a.getAttribute('href');
      if(/^(https?:|mailto:|#)/.test(h))return;
      a.setAttribute('href',h.replace(/(^|\/)(#.*)?$/,function(m,s,hash){return s+'index.html'+(hash||'')}));
    });
  }

  // The header leaves while you read and returns when you scroll up or tab into it.
  var last=scrollY,acc=0;
  function head(){
    var y=Math.max(0,scrollY),dy=y-last;last=y;
    root.classList.toggle('past',y>innerHeight*.3);
    if(y<120){root.classList.remove('top-hidden');acc=0;return}
    acc=(dy>0)===(acc>0)?acc+dy:dy;
    if(acc>24)root.classList.add('top-hidden');
    else if(acc<-48)root.classList.remove('top-hidden');
  }
  d.addEventListener('focusin',function(e){if(e.target.closest&&e.target.closest('.top'))root.classList.remove('top-hidden')});

  // Section line: the dot sits under the section you are in and moves towards the next one.
  var dock=null;
  function setDock(scope){
    dock=null;root.style.setProperty('--dock','0px');
    var el=(scope||d).querySelector('.dock');if(!el)return;
    var items=[].slice.call(el.querySelectorAll('li')).map(function(li){
      var a=li.querySelector('a[href]');return {li:li,a:a,t:a?d.getElementById(a.getAttribute('href').slice(1)):null,name:li.textContent.trim()};
    });
    var end=el.dataset.end?d.getElementById(el.dataset.end):null;
    dock={el:el,items:items,line:el.querySelector('.dock-line'),now:el.querySelector('.dock-now'),ol:el.querySelector('ol'),end:end,cur:-2};
    root.style.setProperty('--dock',el.offsetHeight+'px');move();
  }
  function move(){
    if(!dock)return;
    var line=innerHeight*.36,its=dock.items.filter(function(i){return i.t}),cur=-1,p=0;
    for(var i=0;i<its.length;i++){if(its[i].t.getBoundingClientRect().top<=line)cur=i}
    if(cur>-1){
      var a=its[cur].t.getBoundingClientRect().top,nx=its[cur+1]?its[cur+1].t:dock.end;
      var b=nx?nx.getBoundingClientRect().top:its[cur].t.getBoundingClientRect().bottom;
      p=Math.min(1,Math.max(0,(line-a)/Math.max(1,b-a)));
    }
    var box=dock.ol.getBoundingClientRect(),x=0;
    if(cur>-1){
      var l=its[cur].li.getBoundingClientRect().left-box.left+dock.ol.scrollLeft,n=its[cur+1];
      var r=n?n.li.getBoundingClientRect().left-box.left+dock.ol.scrollLeft:dock.ol.scrollWidth-5;
      x=l+(r-l)*p;
    }
    dock.line.style.setProperty('--x',Math.max(4,x-dock.ol.scrollLeft)+'px');
    if(cur!==dock.cur){
      dock.cur=cur;
      its.forEach(function(it,k){if(k===cur)it.a.setAttribute('aria-current','true');else it.a.removeAttribute('aria-current')});
      if(dock.now){
        dock.now.children[0].textContent=cur>-1?its[cur].name:its[0].name;
        dock.now.children[1].textContent=(cur>-1?dock.items.indexOf(its[cur])+1:1)+' / '+dock.items.length;
      }
      if(cur>-1&&dock.ol.scrollWidth>dock.ol.clientWidth+4){
        var li=its[cur].li;dock.ol.scrollTo({left:li.offsetLeft-dock.ol.clientWidth/3,behavior:calm?'auto':'smooth'});
      }
    }
  }
  var busy=false;
  addEventListener('scroll',function(){if(busy)return;busy=true;requestAnimationFrame(function(){busy=false;head();move()})},{passive:true});
  addEventListener('resize',function(){if(dock){root.style.setProperty('--dock',dock.el.offsetHeight+'px');move()}});

  // Lines draw themselves once, when they come into view.
  var io='IntersectionObserver' in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.35}):null;
  function lines(scope){[].forEach.call((scope||d).querySelectorAll('.draw'),function(x){if(io)io.observe(x);else x.classList.add('in')})}

  // Journey map on small screens: the overview shows which stages are in view and jumps to the one you tap.
  [].forEach.call(d.querySelectorAll('.lanes'),function(L){
    var x=L.querySelector('.lane-x'),h=[].slice.call(L.querySelectorAll('thead th')),b=[].slice.call(L.querySelectorAll('.lane-map button')),q=false;
    function off(i){return h[i].getBoundingClientRect().left-h[0].getBoundingClientRect().left}
    function at(){
      q=false;var v=x.getBoundingClientRect();
      b.forEach(function(e,i){var c=h[i].getBoundingClientRect();e.classList.toggle('at',Math.min(c.right,v.right)-Math.max(c.left,v.left)>c.width*.6)});
    }
    x.addEventListener('scroll',function(){if(!q){q=true;requestAnimationFrame(at)}},{passive:true});
    b.forEach(function(e,i){e.addEventListener('click',function(){x.scrollTo({left:off(i),behavior:calm?'auto':'smooth'})})});
    addEventListener('resize',at);at();
  });

  // Enlarged figures
  var lb=d.getElementById('lb'),im=d.getElementById('lbImg'),cap=d.getElementById('lbCap'),bodyEl=lb.querySelector('.lb-body'),size=lb.querySelector('[data-lb=size]');
  function big(on,fx,fy){
    bodyEl.classList.toggle('big',on);size.textContent=on?'Fit to screen':'Actual size';
    if(on){bodyEl.scrollLeft=(bodyEl.scrollWidth-bodyEl.clientWidth)*(fx==null?0:fx);bodyEl.scrollTop=(bodyEl.scrollHeight-bodyEl.clientHeight)*(fy==null?0:fy)}
  }
  d.addEventListener('click',function(e){
    var z=e.target.closest('.zoom');
    if(z){
      var s=z.querySelector('img'),best=s.src,w=0;
      (s.srcset||'').split(',').forEach(function(c){var q=c.trim().split(/\s+/);if(q[1]&&parseInt(q[1],10)>w){w=parseInt(q[1],10);best=q[0]}});
      im.src=z.dataset.full||best;im.alt=s.alt;
      var f=z.closest('figure'),fc=f&&f.querySelector('figcaption');cap.textContent=fc?fc.textContent:'';cap.hidden=!fc;
      big(false);lb.showModal();return;
    }
    if(e.target===im){var r=im.getBoundingClientRect();big(!bodyEl.classList.contains('big'),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);return}
    var b=e.target.closest('[data-lb]');
    if(b){if(b.dataset.lb==='close')lb.close();else big(!bodyEl.classList.contains('big'));return}
    if(e.target===bodyEl||e.target===lb)lb.close();
  });

  root.classList.remove('top-hidden');
  window.PF={dock:setDock,lines:lines,move:move};
  if(!all){setDock();lines();}
})();
