const CACHE="arrcc-v2";
const ASSETS=["./","./index.html","./styles.css","./app.js","./locales.js","./manifest.webmanifest"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  e.respondWith((async()=>{
    const cached=await caches.match(e.request);
    if(cached)return cached;
    try {
      const response=await fetch(e.request);
      if(response.ok) {
        const copy=response.clone();
        caches.open(CACHE).then(cache=>cache.put(e.request,copy));
      }
      return response;
    } catch(error) {
      // Only document navigations may fall back to the offline application shell.
      // Failed scripts, styles, APIs and other subresources must not receive HTML.
      if(e.request.mode==="navigate") {
        const shell=await caches.match("./index.html");
        if(shell)return shell;
      }
      throw error;
    }
  })());
});
