self.addEventListener('push',event=>{
  let payload={title:'Город ЧУДЕС',body:'На сайте появились новости.',url:'./'};
  try{if(event.data)payload={...payload,...event.data.json()};}catch{}
  event.waitUntil(self.registration.showNotification(payload.title,{
    body:payload.body,
    icon:'./images/logo-no-fon.png',
    badge:'./images/logo-no-fon.png',
    data:{url:payload.url||'./'},
    tag:'gorod-chudes-update'
  }));
});

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const scope=self.registration.scope;
  const target=new URL(event.notification.data?.url||'./',scope).href;
  event.waitUntil((async()=>{
    const windows=await clients.matchAll({type:'window',includeUncontrolled:true});
    const existing=windows.find(client=>client.url.startsWith(scope));
    if(existing){
      try{
        await existing.navigate(target);
        await existing.focus();
        return;
      }catch(error){
        console.warn('Не удалось перейти в уже открытую вкладку:',error);
      }
    }
    await clients.openWindow(target);
  })());
});
