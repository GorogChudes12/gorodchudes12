'use strict';

const CACHE_NAME='gorod-chudes-mobile-v3';
const APP_SHELL=[
  './',
  './index.html',
  './team.html',
  './projects.html',
  './ideas.html',
  './faq.html',
  './admin.html',
  './offline.html',
  './css/style.css?v=172',
  './css/mobile-first-holiday.css?v=1',
  './css/modern-overrides.css?v=1',
  './js/supabase.js',
  './js/default-data.js',
  './js/app.js?v=48',
  './js/dock.js?v=10',
  './js/faq.js?v=5',
  './js/push-notifications.js?v=8',
  './js/pwa.js?v=1',
  './manifest.webmanifest?v=3',
  './images/logo-no-fon.png',
  './images/logo-no-fon.png?v=3',
  './images/new-year-hero.webp',
  './images/vklogo.png',
  './images/max-icon.png',
  './images/IMG_6560.png',
  './images/IMG_6561.png'
];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(
      keys.filter(key=>key.startsWith('gorod-chudes-mobile-')&&key!==CACHE_NAME)
        .map(key=>caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.headers.has('range'))return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;

  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request);
        if(response.ok){
          const cache=await caches.open(CACHE_NAME);
          await cache.put(request,response.clone());
        }
        return response;
      }catch(error){
        return await caches.match(request)
          ||await caches.match('./index.html')
          ||await caches.match('./offline.html');
      }
    })());
    return;
  }

  if(/\.(?:mp4|webm|mov)$/i.test(url.pathname))return;

  // JavaScript stays network-first so visitors do not keep an outdated app bundle.
  if(/\.js$/i.test(url.pathname)){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request,{cache:'no-store'});
        if(response.ok&&response.type==='basic'){
          const cache=await caches.open(CACHE_NAME);
          await cache.put(request,response.clone());
        }
        return response;
      }catch(error){
        return await caches.match(request)||Response.error();
      }
    })());
    return;
  }

  event.respondWith((async()=>{
    const cached=await caches.match(request);
    if(cached)return cached;
    try{
      const response=await fetch(request);
      if(response.ok&&response.type==='basic'){
        const cache=await caches.open(CACHE_NAME);
        await cache.put(request,response.clone());
      }
      return response;
    }catch(error){
      return cached||Response.error();
    }
  })());
});

self.addEventListener('push',event=>{
  let payload={title:'Город ЧУДЕС',body:'На сайте появились новости.',url:'./'};
  try{if(event.data)payload={...payload,...event.data.json()};}catch{}
  event.waitUntil(self.registration.showNotification(payload.title,{
    body:payload.body,
    icon:'./images/logo-no-fon.png',
    badge:'./images/logo-no-fon.png',
    data:{url:payload.url||'./',id:payload.id||null},
    renotify:true,
    tag:'gorod-chudes-'+String(payload.id||Date.now())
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
