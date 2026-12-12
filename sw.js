self.addEventListener('push',event=>{
  let payload={title:'Город ЧУДЕС',body:'На сайте появились новости.',url:'./'};
  try{if(event.data)payload={...payload,...event.data.json()};}catch{}
  event.waitUntil(self.registration.showNotification(payload.title,{body:payload.body,icon:'./images/logo-no-fon.png',badge:'./images/logo-no-fon.png',data:{url:payload.url||'./'},tag:'gorod-chudes-update'}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=new URL(event.notification.data?.url||'./',self.location.origin).href;
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const client of list){if(client.url.startsWith(self.location.origin)&&'focus'in client)return client.focus().then(()=>client.navigate(target));}
    return clients.openWindow(target);
  }));
});