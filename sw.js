var C='tracking-trip-sun-my30a8kw';
self.addEventListener('install',function(e){ self.skipWaiting(); e.waitUntil(caches.open(C).then(function(c){ return c.addAll(['./','index.html','manifest.webmanifest','ikon/ikon-192.png','ikon/logo.png']); })); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.keys().then(function(k){ return Promise.all(k.filter(function(x){ return x!==C; }).map(function(x){ return caches.delete(x); })); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener('fetch',function(e){ var u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin||/versi\.json$/.test(u.pathname)) return; // penanda versi selalu dari jaringan
  e.respondWith(fetch(e.request).then(function(r){ if(r.ok&&r.status===200){ var s=r.clone(); caches.open(C).then(function(c){ c.put(e.request,s); }); } return r; }).catch(function(){ return caches.match(e.request).then(function(r){ return r||caches.match('index.html'); }); })); });
