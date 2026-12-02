/* Digestion-Simulator release protocol 1. Keep this worker stable between content releases. */
'use strict';
const scope=self.registration.scope;
const prefix='digestion-release:'+scope+':';
const metaName=prefix+'meta';
const url=x=>new URL(x,scope).href;
const pointer=url('__digestion_current__');
const clientKey=id=>url('__digestion_client__/'+id);
const REQUIRED=['index.html','home-button.js','site-controls.js','manifest.webmanifest','icon-192.png','icon-512.png','master.png'];
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
async function getPointer(){const m=await caches.open(metaName);const r=await m.match(pointer);return r?await r.json():null;}
async function current(){const p=await getPointer();if(!p)throw Error('尚未完成離線安裝');return p;}
async function fetchRelease(){const r=await fetch(url('version.json'),{cache:'no-store'});if(!r.ok)throw Error('無法讀取版本檔');const v=await r.json();if(!/^\d+\.\d+(?:\.\d+)?$/.test(v.version)||!v.files||REQUIRED.some(k=>!/^[a-f0-9]{64}$/.test(v.files[k]||'')))throw Error('版本檔不完整');return v;}
let pending=Promise.resolve();
function serial(fn){const job=pending.then(fn);pending=job.catch(()=>{});return job;}
async function stageRelease(v){
 const old=await getPointer();const name=prefix+v.version;
 if(old?.cache===name)return old;
 const c=await caches.open(name);
 // Never publish a version until every required byte matches its release manifest.
 for(const path of REQUIRED){const r=await fetch(url(path),{cache:'no-store'});if(!r.ok||await digest(await r.clone().arrayBuffer())!==v.files[path])throw Error('檔案尚未完整上傳：'+path);await c.put(url(path),r);}
 await c.put(url('version.json'),new Response(JSON.stringify(v),{headers:{'Content-Type':'application/json'}}));
 const next={version:v.version,cache:name,previous:old?.cache||null};
 await (await caches.open(metaName)).put(pointer,new Response(JSON.stringify(next)));
 return next;
}
self.addEventListener('install',e=>{e.waitUntil(serial(async()=>{if(!await getPointer())await stageRelease(await fetchRelease());}));});
self.addEventListener('activate',e=>{e.waitUntil(Promise.resolve());}); // no skipWaiting/clients.claim; no cross-unit cache deletion
self.addEventListener('message',e=>{
 const port=e.ports[0];if(!port)return;
 e.waitUntil(serial(async()=>{try{const type=e.data?.type;if(type==='STATUS'){port.postMessage({ok:true,...await current()});return;}if(type==='UPDATE'){const v=await fetchRelease();if(v.version!==e.data.version)throw Error('伺服器版本已變更，請重新檢查');const p=await stageRelease(v);port.postMessage({ok:true,...p});return;}throw Error('未知操作');}catch(err){port.postMessage({ok:false,error:String(err.message||err)});}}));
});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||!r.url.startsWith(scope))return;
 const relative=u.pathname.slice(new URL(scope).pathname.length);
 // Version checks are explicitly network-only. All other requests outside our release list are untouched.
 if(relative==='version.json'){e.respondWith(fetch(r,{cache:'no-store'}));return;}
 const nav=r.mode==='navigate'&&(relative===''||relative==='index.html');
 if(!nav&&!REQUIRED.includes(relative))return;
 e.respondWith((async()=>{const meta=await caches.open(metaName);let p=await current();
  if(nav){if(e.resultingClientId)await meta.put(clientKey(e.resultingClientId),new Response(JSON.stringify(p)));}
  else if(e.clientId){const pinned=await meta.match(clientKey(e.clientId));if(pinned)p=await pinned.json();}
  const c=await caches.open(p.cache);const result=await c.match(url(nav?'index.html':relative));
  return result||new Response('離線檔案不完整，請連線後重新檢查更新。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
 })());
});
