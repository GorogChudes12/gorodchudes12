/* Lightweight mobile navigation: static active state, no moving lens or scroll observers. */
(()=>{
 'use strict';
 const init=()=>{
  document.querySelectorAll('nav.mobile-dock').forEach(dock=>{
   if(dock.dataset.simpleDockReady==='1')return;
   dock.dataset.simpleDockReady='1';
   const links=[...dock.querySelectorAll(':scope > .dock-link')];
   if(!links.length)return;
   const path=location.pathname.split('/').pop()||'index.html';
   const hash=location.hash;
   let active=links.find(link=>{
    const href=link.getAttribute('href')||'';
    if(href.startsWith('#'))return hash&&href===hash;
    return href.split('#')[0].split('/').pop()===path;
   })||links.find(link=>link.classList.contains('is-active'))||links[0];
   const setActive=link=>{
    if(!links.includes(link))return;
    active=link;
    links.forEach(item=>item.classList.toggle('is-active',item===active));
   };
   setActive(active);
   links.forEach(link=>link.addEventListener('click',()=>setActive(link),{passive:true}));
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();