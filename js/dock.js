/* Mobile navigation with a springy liquid-glass selection lens. */
(()=>{
 'use strict';
 const init=()=>{
  document.querySelectorAll('nav.mobile-dock').forEach(dock=>{
   if(dock.dataset.liquidDockReady==='1')return;
   dock.dataset.liquidDockReady='1';
   const links=[...dock.querySelectorAll(':scope > .dock-link')];
   if(!links.length)return;
   let lens=dock.querySelector(':scope > .dock-lens');
   if(!lens){lens=document.createElement('span');lens.className='dock-lens';lens.setAttribute('aria-hidden','true');dock.prepend(lens);}
   const path=location.pathname.split('/').pop()||'index.html';
   const hash=location.hash;
   let active=links.find(link=>{
    const href=link.getAttribute('href')||'';
    if(href.startsWith('#'))return hash&&href===hash;
    return href.split('#')[0].split('/').pop()===path;
   })||links.find(link=>link.classList.contains('is-active'))||links[0];
   const moveLens=(link,animate=true)=>{
    if(!links.includes(link))return;
    active=link;
    links.forEach(item=>item.classList.toggle('is-active',item===active));
    const dockRect=dock.getBoundingClientRect(),r=link.getBoundingClientRect();
    const x=r.left-dockRect.left+dock.scrollLeft;
    lens.style.setProperty('--dock-lens-x',x+'px');
    lens.style.setProperty('--dock-lens-width',r.width+'px');
    lens.style.opacity='1';
    if(!animate)lens.style.transition='none';
    else lens.style.removeProperty('transition');
   };
   moveLens(active,false);
   requestAnimationFrame(()=>{lens.style.removeProperty('transition');moveLens(active,true)});
   links.forEach(link=>link.addEventListener('click',()=>moveLens(link,true),{passive:true}));
   window.addEventListener('resize',()=>moveLens(active,false),{passive:true});
   window.addEventListener('pageshow',()=>moveLens(active,false),{passive:true});
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();