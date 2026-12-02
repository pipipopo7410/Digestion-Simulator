/* Bio-PK isolated offline release. No automatic skipWaiting. */
'use strict';
const VERSION='0.10.13';
const PREFIX='gg-bio-pk-offline:' + self.registration.scope + ':';
const CACHE=PREFIX+VERSION;
const files=['index.html','home-button.js','version.json','manifest.webmanifest','icon-192.png','icon-512.png'];
const url=p=>new URL(p,self.registration.scope).href;
async function complete(){const c=await caches.open(CACHE);return (await Promise.all(files.map(p=>c.match(url(p))))).every(Boolean);}
let filling=null;
function fillCache(){if(filling)return filling;filling=(async()=>{
  const responses=await Promise.all(files.map(async p=>{const r=await fetch(url(p),{cache:'no-store'});if(!r.ok)throw Error('Missing '+p);return r;}));
  const [html,home,version,manifest]=await Promise.all(responses.slice(0,4).map(r=>r.clone().text()));
  if(!html.includes('name="bio-pk-version" content="'+VERSION+'"')||!home.includes('release '+VERSION)||JSON.parse(version).version!==VERSION||JSON.parse(manifest).version!==VERSION)throw Error('Incomplete release '+VERSION);
  const c=await caches.open(CACHE);await Promise.all(files.map((p,i)=>c.put(url(p),responses[i])));if(!await complete())throw Error('Incomplete offline cache');
})().finally(()=>{filling=null;});return filling;}
self.addEventListener('install',event=>event.waitUntil(fillCache()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  if(!await complete())throw Error('Incomplete offline cache');
  // Only our own versioned caches, never other teaching units. Reset does not access CacheStorage.
  const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data?.type==='VERSION')event.waitUntil(complete().then(ready=>event.ports[0]?.postMessage({version:VERSION,ready})).catch(()=>event.ports[0]?.postMessage({version:VERSION,ready:false})));
  if(event.data?.type==='ACTIVATE'&&event.data.version===VERSION)event.waitUntil(complete().then(ready=>{if(ready)return self.skipWaiting();}));
});
self.addEventListener('fetch',event=>{
  const u=new URL(event.request.url),scope=new URL(self.registration.scope);
  if(event.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
  const path=u.pathname.slice(scope.pathname.length);
  if(path==='version.json'){event.respondWith(fetch(event.request,{cache:'no-store'}));return;}
  const file=path===''||path==='index.html'?'index.html':files.includes(path)?path:null;
  if(file)event.respondWith((async()=>{const c=await caches.open(CACHE);const r=await c.match(url(file));if(r)return r;try{await fillCache();const repaired=await c.match(url(file));if(repaired)return repaired;}catch{}return new Response('離線資源不完整，請重新連線確認版本。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});})());
});
