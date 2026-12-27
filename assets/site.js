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

  // Enlarged figures. A picture opens as large as the window allows. "Zoom in", or a click on the spot you want,
  // always makes it clearly larger; pictures with nothing more to show do not offer it.
  var lb=d.getElementById('lb'),im=d.getElementById('lbImg'),cap=d.getElementById('lbCap'),view=lb.querySelector('.lb-body'),size=lb.querySelector('[data-lb=size]');
  var nw=1,nh=1,fit=1,full=1,big=false,grab=null,dragged=false;
  function show(on,fx,fy,px,py){              // fx, fy: the spot in the picture; px, py: where it should sit in the view
    big=on&&!size.hidden;var w=big?full:fit;
    im.style.width=Math.round(w)+'px';im.style.height=Math.round(w*nh/nw)+'px';
    view.classList.toggle('big',big);size.textContent=big?'Fit to screen':'Zoom in';
    if(big)view.tabIndex=0;else view.removeAttribute('tabindex');
    if(big){var h=w*nh/nw;view.scrollLeft=fx*w-px;view.scrollTop=fy*h-py}
  }
  function measure(){
    var aw=lb.clientWidth-28,ah=view.offsetHeight-14;
    fit=Math.min(aw,ah*nw/nh,nw*1.5);           // a small picture may grow by half, more would only blur it
    full=Math.min(Math.max(nw/nh>2.3?nw:Math.min(nw,fit*5),fit*2),nw*1.5);   // long maps go to full size, the rest stop at five times
    size.hidden=full<fit*1.15;view.classList.toggle('still',size.hidden);
  }
  function press(){                              // from the button: start where reading starts
    var r=nw/nh,vw=view.clientWidth,vh=view.clientHeight;
    show(!big,r>2?0:.5,r<.8?0:.5,vw/2,vh/2);
  }
  im.addEventListener('load',function(){im.style.backgroundImage=''});
  view.addEventListener('pointerdown',function(e){if(big&&e.pointerType==='mouse'&&e.button===0)grab={x:e.clientX,y:e.clientY,l:view.scrollLeft,t:view.scrollTop}});
  addEventListener('pointermove',function(e){
    if(!grab)return;var x=e.clientX-grab.x,y=e.clientY-grab.y;
    if(!dragged&&Math.abs(x)+Math.abs(y)<5)return;
    dragged=true;view.classList.add('drag');view.scrollLeft=grab.l-x;view.scrollTop=grab.t-y;
  });
  function drop(){grab=null;view.classList.remove('drag');if(dragged)setTimeout(function(){dragged=false},0)}
  addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
  addEventListener('resize',function(){
    if(!lb.open)return;var on=big,fx=(view.scrollLeft+view.clientWidth/2)/im.offsetWidth,fy=(view.scrollTop+view.clientHeight/2)/im.offsetHeight;
    measure();show(on,fx,fy,view.clientWidth/2,view.clientHeight/2);
  });
  d.addEventListener('click',function(e){
    if(dragged)return;                          // the end of a drag is not a click
    var z=e.target.closest('.zoom');
    if(z){
      var s=z.querySelector('img'),best=s.src,w=0;
      (s.srcset||'').split(',').forEach(function(c){var q=c.trim().split(/\s+/);if(q[1]&&parseInt(q[1],10)>w){w=parseInt(q[1],10);best=q[0]}});
      nw=+s.getAttribute('width');nh=+s.getAttribute('height');
      im.style.backgroundImage=s.complete&&s.currentSrc?'url("'+s.currentSrc+'")':'';   // the picture you clicked stands in while the large one loads
      im.src=best;im.alt=s.alt;if(im.complete)im.style.backgroundImage='';
      var f=z.closest('figure'),fc=f&&f.querySelector('figcaption');cap.textContent=fc?fc.textContent:'';cap.hidden=!fc;
      lb.showModal();measure();show(false);return;
    }
    if(e.target===im){
      if(big)show(false);
      else{var r=im.getBoundingClientRect(),v=view.getBoundingClientRect();show(true,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,e.clientX-v.left,e.clientY-v.top)}
      return;
    }
    var b=e.target.closest('[data-lb]');
    if(b){if(b.dataset.lb==='close')lb.close();else press();return}
    if(e.target===view||e.target===lb)lb.close();
  });

  root.classList.remove('top-hidden');
  window.PF={dock:setDock,lines:lines,move:move};
  if(!all){setDock();lines();}
})();
