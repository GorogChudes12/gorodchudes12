(() => {
  'use strict';
  const button=document.getElementById('enablePush');
  const status=document.getElementById('pushStatus');
  if(!button)return;
  // Public VAPID key; the private key stays in Supabase Function Secrets.
  const VAPID_PUBLIC_KEY='BJUkZ3qO_GhUMalfWw8D8FQ5yL9APtk_QaVrE0d3iDWuLRXNxTqV3RFx-VCrYIJY__YIJYwU4f0fOCNMoYh55i0';
  const client=window.gorodSupabase;
  const say=message=>{if(status)status.textContent=message;};
  const optin=button.closest('.push-optin');
  const hideOptin=()=>{if(optin)optin.hidden=true;};
  // Не показываем приглашение тем, кто уже подписан на уведомления.
  async function checkExistingSubscription(){
    if(!('Notification'in window)||Notification.permission!=='granted'||!('serviceWorker'in navigator))return;
    try{
      const registration=await navigator.serviceWorker.getRegistration('./sw.js');
      const subscription=registration&&await registration.pushManager.getSubscription();
      if(subscription)hideOptin();
    }catch(error){console.warn('Не удалось проверить подписку на уведомления:',error);}
  }
  const decodeKey=value=>{const padding='='.repeat((4-value.length%4)%4);const base=(value+padding).replace(/-/g,'+').replace(/_/g,'/');const raw=atob(base);return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));};
  button.addEventListener('click',async()=>{
    if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window)){say('Этот браузер не поддерживает push-уведомления.');return;}
    if(!client){say('Не удалось подключиться к сервису уведомлений.');return;}
    button.disabled=true;say('Запрашиваем разрешение…');
    try{
      const permission=await Notification.requestPermission();
      if(permission!=='granted'){say('Разрешение не предоставлено. Его можно изменить в настройках браузера.');return;}
      const registration=await navigator.serviceWorker.register('./sw.js');
      const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(VAPID_PUBLIC_KEY)});
      const json=subscription.toJSON();
      const {error}=await client.rpc('register_push_subscription',{p_endpoint:json.endpoint,p_p256dh:json.keys.p256dh,p_auth:json.keys.auth});
      if(error)throw error;
      button.textContent='Уведомления включены';say('Готово! Будем сообщать о новых историях и обновлениях.');hideOptin();
    }catch(error){console.error(error);say('Не удалось включить уведомления: '+(error.message||'попробуй позже.'));}
    finally{button.disabled=false;}
  });
  checkExistingSubscription();
})();