
/* Anonymous session-based page view counter */
(()=> {
  const supabase=window.gorodSupabase;
  if(!supabase)return;
  try{
    let visitorId=sessionStorage.getItem('gorod-chudes-visit-session');
    if(!visitorId){
      visitorId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():
        'xxxxxxxxyxxx4xxxyxxxyxxxxxxxxxxx'.replace(/[xy]/g,ch=>{const r=Math.random()*16|0;return(ch==='x'?r:(r&3|8)).toString(16);});
      sessionStorage.setItem('gorod-chudes-visit-session',visitorId);
    }
    supabase.from('site_visits').insert({visitor_id:visitorId,page_path:(location.pathname||'/').slice(0,200)})
      .then(({error})=>{if(error)console.warn('Не удалось записать посещение:',error.message);});
  }catch(error){console.warn('Аналитика посещаемости недоступна:',error);}
})();

document.getElementById('year').textContent=new Date().getFullYear();
