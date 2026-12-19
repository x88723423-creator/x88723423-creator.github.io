// 仅在访客选择离线保存后启用。优先访问在线版本，断网再读快照。
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin||request.destination===''||
     (!url.pathname.startsWith('/static/')&&request.mode!=='navigate'))return;
  event.respondWith((async()=>{
    try{return await fetch(request)}
    catch{
      const state=await caches.match('/snapshot-version',{cacheName:'zhaoping3-meta'});
      if(state){
        const {name}=await state.json();
        const path=url.pathname.replace(/index\.html$/,'');
        const saved=await caches.match(path,{cacheName:name,ignoreSearch:true});
        if(saved)return saved;
      }
      return new Response('请联网后重试，或在旅行夹内保存离线版。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
    }
  })());
});
