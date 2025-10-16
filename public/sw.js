self.addEventListener("install", (e)=>{ self.skipWaiting(); });
self.addEventListener("activate", (e)=>{ self.clients.claim(); });
self.addEventListener("fetch", (e)=>{
  const { request } = e;
  if (request.method !== "GET") return;
  e.respondWith((async ()=>{
    try { return await fetch(request); } catch {
      const cache = await caches.open("offline"); const resp = await cache.match(request);
      return resp || new Response("offline", { status: 503 });
    }
  })());
});
