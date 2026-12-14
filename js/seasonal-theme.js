(() => {
'use strict';
const KEY='gorod-chudes-season-preference-v1';
const seasons={winter:{label:'Зима',icon:'❄️',months:[11,0,1]},spring:{label:'Весна',icon:'🌷',months:[2,3,4]},summer:{label:'Лето',icon:'☀️',months:[5,6,7]},autumn:{label:'Осень',icon:'🍂',months:[8,9,10]}};
const order=['winter','spring','summer','autumn'];
const automatic=()=>{const month=new Date().getMonth();return order.find(key=>seasons[key].months.includes(month))||'winter';};
const readPreference=()=>{try{const value=localStorage.getItem(KEY);return value==='auto'||order.includes(value)?value:'auto';}catch{return 'auto';}};
let preference=readPreference();
const current=()=>preference==='auto'?automatic():preference;
const apply=()=>{
 const key=current(),item=seasons[key];document.body.dataset.season=key;document.documentElement.dataset.season=key;
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=key==='winter'?'#dceaf5':key==='spring'?'#e8f1df':key==='summer'?'#DDBB55':'#f2e3d5';
 const trigger=document.querySelector('.season-trigger');if(trigger){trigger.querySelector('.season-trigger-icon').textContent=item.icon;trigger.querySelector('.season-trigger-label').textContent=item.label;}
 document.querySelectorAll('.season-option').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.seasonChoice===preference)));
};
const init=()=>{
 const header=document.querySelector('.site-header');if(!header||document.querySelector('.season-switcher')){apply();return;}
 const host=header.querySelector('.header-tools')||header.querySelector('.social-links')||header;
 const wrap=document.createElement('div');wrap.className='season-switcher';
 wrap.innerHTML='<button class="season-trigger" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Выбрать сезонное оформление"><span class="season-trigger-icon" aria-hidden="true"></span><span class="season-trigger-label"></span><span aria-hidden="true">⌄</span></button><div class="season-menu" hidden role="group" aria-label="Сезонное оформление"><button class="season-option" type="button" data-season-choice="auto"><span>✨</span>Автоматически<small>По календарю</small></button><button class="season-option" type="button" data-season-choice="winter"><span>❄️</span>Зима</button><button class="season-option" type="button" data-season-choice="spring"><span>🌷</span>Весна</button><button class="season-option" type="button" data-season-choice="summer"><span>☀️</span>Лето</button><button class="season-option" type="button" data-season-choice="autumn"><span>🍂</span>Осень</button></div>';
 host.appendChild(wrap);
 const trigger=wrap.querySelector('.season-trigger'),menu=wrap.querySelector('.season-menu');
 const close=()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');};
 trigger.addEventListener('click',()=>{menu.hidden=!menu.hidden;trigger.setAttribute('aria-expanded',String(!menu.hidden));});
 wrap.querySelectorAll('[data-season-choice]').forEach(button=>button.addEventListener('click',()=>{preference=button.dataset.seasonChoice;try{localStorage.setItem(KEY,preference);}catch{}apply();close();}));
 document.addEventListener('click',event=>{if(!wrap.contains(event.target))close();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape')close();});
 apply();
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();