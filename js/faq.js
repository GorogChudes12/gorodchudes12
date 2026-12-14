document.getElementById('year').textContent=new Date().getFullYear();

// Shared animated mobile dock behavior for standalone pages.
(()=>{
  const setup=()=>{
    document.querySelectorAll('.mobile-dock').forEach(dock=>{
      const links=[...dock.querySelectorAll('.dock-link')];
      if(!links.length)return;
      dock.style.setProperty('--dock-count',String(links.length));
      const activate=link=>{
        const index=links.indexOf(link);
        if(index<0)return;
        dock.style.setProperty('--dock-index',String(index));
        links.forEach(item=>item.classList.toggle('is-active',item===link));
      };
      activate(links.find(link=>link.classList.contains('is-active'))||links[0]);
      requestAnimationFrame(()=>dock.classList.add('dock-ready'));
      links.forEach(link=>link.addEventListener('click',()=>activate(link)));
    });
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});
  else setup();
})();
