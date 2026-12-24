// Deja abrir Hay Jale aunque falle el internet. Siempre pide primero la versión nueva; la guardada es solo respaldo.
// No toca nada de fuera de esta carpeta: ni Firebase, ni el servidor, ni los pagos.
const CACHE='hayjale-1';
const BASE=['./','config.js','fb.js','vendor/leaflet.js','vendor/leaflet.css','manifest.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('hayjale-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url),dir=new URL('./',self.location).pathname;
 if(r.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(dir))return;
 u.search='';const llave=u.href; // sin ?ine= ni ?pago=
 e.respondWith(fetch(r).then(resp=>{if(resp.ok&&!resp.redirected){const copia=resp.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(llave,copia)))}return resp})
  .catch(async()=>(await caches.match(llave))||Response.error()));
});
