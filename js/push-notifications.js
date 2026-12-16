(() => {
  'use strict';
  const VAPID_PUBLIC_KEY='BJUkZ3qO_GhUMalfWw8D8FQ5yL9APtk_QaVrE0d3iDWuLRXNxTqV3RFx-VCrYIJY__YIJYwU4f0fOCNMoYh55i0';
  const client=window.gorodSupabase;
  const HIDE_KEY='gorod_push_invite_dismissed_v1';
  const ENABLED_KEY='gorod_push_enabled_v1';
  const INVITE_HTML='<section class="push-optin push-invite glass-panel" id="pushInvite" aria-label="Приглашение включить уведомления" hidden><button type="button" class="push-invite-close" id="dismissPushInvite" aria-label="Закрыть">×</button><div class="push-invite-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M37 20a13 13 0 0 0-26 0c0 14-5 14-5 18h36c0-4-5-4-5-18ZM20 43h8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="push-invite-copy"><b>Не пропускай важные новости</b><p>Включи уведомления, чтобы узнавать все новости о самоуправлении.</p><small class="push-invite-hint">НОВОСТИ · СОБЫТИЯ · НОВЫЕ ИСТОРИИ</small><small id="pushStatus" role="status"></small></div><div class="push-invite-actions"><button type="button" class="soft-button" id="enablePush">Включить</button></div></section>';
  let invite=document.getElementById('pushInvite');
  if(!invite){document.body.insertAdjacentHTML('beforeend',INVITE_HTML);invite=document.getElementById('pushInvite');}
  const button=document.getElementById('enablePush');
  const status=document.getElementById('pushStatus');
  const dismissButton=document.getElementById('dismissPushInvite');
  const say=message=>{if(status)status.textContent=message;};
  const hideAllInvites=remember=>{
    document.querySelectorAll('.push-optin,#pushInvite').forEach(el=>{el.hidden=true;});
    if(remember)try{localStorage.setItem(ENABLED_KEY,'1');}catch{}
  };
  const decodeKey=value=>{
    const padding='='.repeat((4-value.length%4)%4);
    const raw=atob((value+padding).replace(/-/g,'+').replace(/_/g,'/'));
    return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));
  };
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
    if(!('Notification'in window)){hideAllInvites(false);return;}
    try{if(localStorage.getItem(ENABLED_KEY)==='1'||localStorage.getItem(HIDE_KEY)==='1'){hideAllInvites(false);return;}}catch{}
    if(Notification.permission==='denied'){hideAllInvites(false);return;}
    if(await checkSubscription()){hideAllInvites(true);return;}
    window.setTimeout(()=>{if(!document.hidden)invite.hidden=false;},1100);
  }
  dismissButton?.addEventListener('click',()=>{
    invite.hidden=true;
    try{localStorage.setItem(HIDE_KEY,'1');}catch{}
  });
  button?.addEventListener('click',async()=>{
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
      say('Готово! Теперь ты будешь получать новости «Города ЧУДЕС».');
      hideAllInvites(true);
    }catch(error){console.error(error);say('Не удалось включить уведомления: '+(error.message||'попробуй позже.'));}
    finally{button.disabled=false;}
  });
  showInvite();
})();