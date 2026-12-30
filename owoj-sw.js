self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',e=>{
  const n=e.notification,a=e.action,id=(n.data||{}).id;n.close();
  e.waitUntil((async()=>{
    const cl=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of cl)c.postMessage({type:'call-action',action:a||'open',id});
    if(a!=='decline'){
      if(cl[0]&&cl[0].focus){try{await cl[0].focus()}catch(x){}}
      else await self.clients.openWindow('./');
    }
  })());
});
