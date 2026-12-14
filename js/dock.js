/* Shared Liquid Glass dock: one implementation on every page. */
(()=>{
 const init=()=>{
  document.querySelectorAll('nav.mobile-dock').forEach(dock=>{
   if(dock.dataset.liquidDockReady==='1')return;dock.dataset.liquidDockReady='1';
   const links=[...dock.querySelectorAll('.dock-link')];if(!links.length)return;
   let active=links.find(link=>link.classList.contains('is-active'))||links[0],raf=0;
   const place=()=>{if(!active||!dock.isConnected)return;const icon=active.querySelector('.dock-icon')||active,d=dock.getBoundingClientRect(),r=icon.getBoundingClientRect();
    dock.style.setProperty('--liquid-x',(r.left+r.width/2-d.left-dock.clientLeft).toFixed(2)+'px');
    dock.style.setProperty('--liquid-y',(r.top+r.height/2-d.top-dock.clientTop).toFixed(2)+'px');};
   const activate=link=>{if(!links.includes(link))return;active=link;links.forEach(item=>item.classList.toggle('is-active',item===link));place();};
   links.forEach(link=>{link.addEventListener('pointerdown',()=>activate(link),{passive:true});link.addEventListener('click',()=>activate(link),{passive:true});});
   const update=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;
    if(document.body.classList.contains('ideas-page')||document.body.classList.contains('faq-page')){place();return;}
    const marker=innerHeight*.38;let winner=null,distance=Infinity;
    links.forEach(link=>{const href=link.getAttribute('href')||'';if(!href.startsWith('#'))return;let section=null;
     try{section=href==='#home'?(document.querySelector('.hero-section')||document.querySelector('#home')):document.querySelector(href)}catch{}
     if(!section)return;const r=section.getBoundingClientRect(),gap=marker<r.top?r.top-marker:marker>r.bottom?marker-r.bottom:0;if(gap<distance){distance=gap;winner=link;}});
    if(winner)activate(winner);else place();});};
   activate(active);requestAnimationFrame(()=>{place();dock.classList.add('dock-ready');});
   addEventListener('scroll',update,{passive:true});addEventListener('resize',update,{passive:true});
   if('ResizeObserver'in window){const ro=new ResizeObserver(place);ro.observe(dock);links.forEach(link=>{const icon=link.querySelector('.dock-icon');if(icon)ro.observe(icon);});}
   if(document.fonts?.ready)document.fonts.ready.then(place);
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
