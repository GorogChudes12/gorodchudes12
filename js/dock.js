/* Lightweight shared Liquid Glass dock lens. */
(()=>{
 const init=()=>{
  document.querySelectorAll('nav.mobile-dock').forEach(dock=>{
   if(dock.dataset.liquidDockReady==='2')return;
   dock.dataset.liquidDockReady='2';
   const links=[...dock.querySelectorAll('.dock-link')];
   if(!links.length)return;
   const lens=document.createElement('span');
   lens.className='dock-lens';
   lens.setAttribute('aria-hidden','true');
   dock.insertBefore(lens,dock.firstChild);
   let active=links.find(link=>link.classList.contains('is-active'))||links[0];
   let frame=0;
   const place=()=>{
    frame=0;
    if(!active||!dock.isConnected)return;
    const icon=active.querySelector('.dock-icon')||active;
    const dockRect=dock.getBoundingClientRect();
    const iconRect=icon.getBoundingClientRect();
    if(!dockRect.width||!iconRect.width)return;
    const x=iconRect.left+iconRect.width/2-dockRect.left-dock.clientLeft;
    const y=iconRect.top+iconRect.height/2-dockRect.top-dock.clientTop;
    lens.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate(-50%,-50%)';
    lens.classList.add('is-positioned');
   };
   const schedule=()=>{if(!frame)frame=requestAnimationFrame(place);};
   const activate=link=>{
    if(!links.includes(link)||link===active)return;
    active=link;
    links.forEach(item=>item.classList.toggle('is-active',item===active));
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
    const observer=new IntersectionObserver(()=>{
     const marker=innerHeight*.38;
     let nearest=null,distance=Infinity;
     sections.forEach(item=>{
      const rect=item.section.getBoundingClientRect();
      if(rect.bottom<=0||rect.top>=innerHeight)return;
      const d=Math.abs((rect.top+rect.bottom)/2-marker);
      if(d<distance){distance=d;nearest=item;}
     });
     if(nearest)activate(nearest.link);
    },{rootMargin:'-28% 0px -48% 0px',threshold:[0,.15,.35,.6]});
    sections.forEach(item=>observer.observe(item.section));
   }
   if('ResizeObserver'in window){
    const resizeObserver=new ResizeObserver(schedule);
    resizeObserver.observe(dock);
    links.forEach(link=>{const icon=link.querySelector('.dock-icon');if(icon)resizeObserver.observe(icon);});
   }
   window.addEventListener('resize',schedule,{passive:true});
   window.addEventListener('orientationchange',schedule,{passive:true});
   if(document.fonts?.ready)document.fonts.ready.then(schedule);
   requestAnimationFrame(schedule);
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
 else init();
})();
