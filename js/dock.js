/* Shared dock lens: track the actual icon center; no scroll polling or competing transforms. */
(()=>{
 const init=()=>{
  document.querySelectorAll('nav.mobile-dock').forEach(dock=>{
   if(dock.dataset.liquidDockReady==='4')return;
   dock.dataset.liquidDockReady='4';
   const links=[...dock.querySelectorAll(':scope > .dock-link')];
   if(!links.length)return;
   const lens=document.createElement('span');
   lens.className='dock-lens';lens.setAttribute('aria-hidden','true');
   dock.insertBefore(lens,links[0]);
   let active=links.find(a=>a.classList.contains('is-active'))||links[0],raf=0,shown=false;
   const place=()=>{
    raf=0;if(!dock.isConnected||!active)return;
    const d=dock.getBoundingClientRect(),r=active.getBoundingClientRect();
    if(!d.width||!r.width||!r.height)return;
    const x=r.left-d.left-dock.clientLeft+r.width/2;
    const y=r.top-d.top-dock.clientTop+r.height/2;
    lens.style.setProperty('--lens-x',x+'px');
    lens.style.setProperty('--lens-y',y+'px');
    lens.style.setProperty('--lens-width',Math.max(0,r.width-8)+'px');
    lens.style.setProperty('--lens-height',Math.max(0,r.height-8)+'px');
    if(!shown){lens.classList.add('is-positioned');dock.classList.add('dock-ready');shown=true;}
   };
   const schedule=()=>{if(!raf)raf=requestAnimationFrame(place);};
   const activate=link=>{
    if(!links.includes(link))return;
    active=link;links.forEach(a=>a.classList.toggle('is-active',a===link));schedule();
   };
   links.forEach(a=>{a.addEventListener('pointerdown',()=>activate(a),{passive:true});a.addEventListener('click',()=>activate(a));});
   const sections=links.map(link=>{
    const href=link.getAttribute('href')||'';
    if(!href.startsWith('#'))return null;
    let section=null;try{section=href==='#home'?(document.querySelector('.hero-section')||document.querySelector('#home')):document.querySelector(href);}catch{}
    return section?{link,section}:null;
   }).filter(Boolean);
   if('IntersectionObserver'in window&&sections.length){
    let queued=false;
    const observer=new IntersectionObserver(()=>{
     if(queued)return;queued=true;
     requestAnimationFrame(()=>{
      queued=false;const marker=innerHeight*.38;let nearest=null,min=Infinity;
      sections.forEach(item=>{const r=item.section.getBoundingClientRect();if(r.bottom<=0||r.top>=innerHeight)return;const dist=Math.abs((r.top+r.bottom)/2-marker);if(dist<min){min=dist;nearest=item;}});
      if(nearest)activate(nearest.link);
     });
    },{rootMargin:'-25% 0px -45% 0px',threshold:[0,.2,.5]});
    sections.forEach(item=>observer.observe(item.section));
   }
   if('ResizeObserver'in window){const ro=new ResizeObserver(schedule);ro.observe(dock);links.forEach(a=>{const i=a.querySelector('.dock-icon');if(i)ro.observe(i);});}
   window.addEventListener('resize',schedule,{passive:true});
   window.addEventListener('orientationchange',schedule,{passive:true});
   window.addEventListener('pageshow',schedule,{passive:true});
   if(document.fonts?.ready)document.fonts.ready.then(schedule);
   requestAnimationFrame(schedule);
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();