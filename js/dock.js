/* One shared, lightweight dock lens. Coordinates are measured from the real icon box. */
(()=>{
 const init=()=>{
  document.querySelectorAll('nav.mobile-dock').forEach(dock=>{
   if(dock.dataset.liquidDockReady==='3')return;
   dock.dataset.liquidDockReady='3';
   const links=Array.from(dock.querySelectorAll(':scope > .dock-link'));
   if(!links.length)return;
   const lens=document.createElement('span');
   lens.className='dock-lens';
   lens.setAttribute('aria-hidden','true');
   dock.insertBefore(lens,links[0]);
   let active=links.find(link=>link.classList.contains('is-active'))||links[0];
   let raf=0;
   let ready=false;
   const position=()=>{
    raf=0;
    if(!dock.isConnected||!active)return;
    const icon=active.querySelector('.dock-icon')||active;
    const dr=dock.getBoundingClientRect();
    const ir=icon.getBoundingClientRect();
    if(!dr.width||!dr.height||!ir.width||!ir.height)return;
    const x=ir.left-dr.left-dock.clientLeft+ir.width/2;
    const y=ir.top-dr.top-dock.clientTop+ir.height/2;
    lens.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';
    if(!ready){
     requestAnimationFrame(()=>{lens.classList.add('is-positioned');dock.classList.add('dock-ready');ready=true;});
    }
   };
   const schedule=()=>{if(!raf)raf=requestAnimationFrame(position);};
   const activate=link=>{
    if(!links.includes(link))return;
    active=link;
    links.forEach(item=>item.classList.toggle('is-active',item===link));
    schedule();
   };
   links.forEach(link=>{
    link.addEventListener('pointerdown',()=>activate(link),{passive:true});
    link.addEventListener('click',()=>activate(link));
   });
   const sections=links.map(link=>{
    const href=link.getAttribute('href')||'';
    if(!href.startsWith('#'))return null;
    let section=null;
    try{section=href==='#home'?(document.querySelector('.hero-section')||document.querySelector('#home')):document.querySelector(href);}catch{}
    return section?{link,section}:null;
   }).filter(Boolean);
   if('IntersectionObserver'in window&&sections.length){
    let observerRaf=0;
    const observer=new IntersectionObserver(()=>{
     if(observerRaf)return;
     observerRaf=requestAnimationFrame(()=>{
      observerRaf=0;
      const marker=innerHeight*.38;
      let nearest=null,best=Infinity;
      for(const item of sections){
       const rect=item.section.getBoundingClientRect();
       if(rect.bottom<=0||rect.top>=innerHeight)continue;
       const distance=Math.abs((rect.top+rect.bottom)/2-marker);
       if(distance<best){best=distance;nearest=item;}
      }
      if(nearest)activate(nearest.link);
     });
    },{rootMargin:'-25% 0px -45% 0px',threshold:[0,.2,.5]});
    sections.forEach(item=>observer.observe(item.section));
   }
   if('ResizeObserver'in window){
    const ro=new ResizeObserver(schedule);
    ro.observe(dock);
    links.forEach(link=>{const icon=link.querySelector('.dock-icon');if(icon)ro.observe(icon);});
   }
   window.addEventListener('resize',schedule,{passive:true});
   window.addEventListener('orientationchange',schedule,{passive:true});
   window.addEventListener('pageshow',schedule,{passive:true});
   if(document.fonts?.ready)document.fonts.ready.then(schedule);
   window.addEventListener('load',schedule,{once:true});
   schedule();
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
 else init();
})();