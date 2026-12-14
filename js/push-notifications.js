(() => {
  'use strict';
  const button=document.getElementById('enablePush');
  const status=document.getElementById('pushStatus');
  const invite=document.getElementById('pushInvite');
  const dismissButtons=document.querySelectorAll('#dismissPushInvite');
  if(!button||!invite)return;
  const VAPID_PUBLIC_KEY='BJUkZ3qO_GhUMalfWw8D8FQ5yL9APtk_QaVrE0d3iDWuLRXNxTqV3RFx-VCrYIJY__YIJYwU4f0fOCNMoYh55i0';
  const client=window.gorodSupabase;
  const say=message=>{if(status)status.textContent=message;};
  const HIDE_KEY='gorod_push_invite_dismissed_v1';
  const hide=remember=>{invite.hidden=true;if(remember)try{localStorage.setItem(HIDE_KEY,'1');}catch{}};
  const decodeKey=value=>{const padding='='.repeat((4-value.length%4)%4);const base=(value+padding).replace(/-/g,'+').replace(/_/g,'/');const raw=atob(base);return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));};
  async function checkSubscription(){
    if(!('Notification'in window))return false;
    if(Notification.permission==='denied')return false;
    if(Notification.permission==='granted'&&'serviceWorker'in navigator){
      try{
        const registration=await navigator.serviceWorker.getRegistration('./sw.js');
        const subscription=registration&&await registration.pushManager.getSubscription();
        if(subscription)return true;
      }catch(error){console.warn('Не удалось проверить подписку:',error);}
    }
    return false;
  }
  async function showInvite(){
    if(await checkSubscription())return;
    try{if(localStorage.getItem(HIDE_KEY)==='1')return;}catch{}
    // Приглашение появляется только на главной странице при первом посещении.
    window.setTimeout(()=>{if(!document.hidden)invite.hidden=false;},1100);
  }
  dismissButtons.forEach(item=>item.addEventListener('click',()=>hide(true)));
  button.addEventListener('click',async()=>{
    if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window)){say('Этот браузер не поддерживает push-уведомления.');return;}
    if(!client){say('Не удалось подключиться к сервису уведомлений.');return;}
    button.disabled=true;say('Подключаем уведомления…');
    try{
      const permission=await Notification.requestPermission();
      if(permission!=='granted'){say('Разрешение не предоставлено. Его можно изменить в настройках браузера.');return;}
      const registration=await navigator.serviceWorker.register('./sw.js');
      let subscription=await registration.pushManager.getSubscription();
      if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(VAPID_PUBLIC_KEY)});
      const json=subscription.toJSON();
      const {error}=await client.rpc('register_push_subscription',{p_endpoint:json.endpoint,p_p256dh:json.keys.p256dh,p_auth:json.keys.auth});
      if(error)throw error;
      button.textContent='Уведомления включены';say('Готово! Теперь ты будешь получать новости «Города ЧУДЕС».');
      window.setTimeout(()=>hide(true),900);
    }catch(error){console.error(error);say('Не удалось включить уведомления: '+(error.message||'попробуй позже.'));}
    finally{button.disabled=false;}
  });
  showInvite();
})();