(() => {
 'use strict';
 const VERSION='1.7.1',button=document.getElementById('checkUpdate'),notice=document.getElementById('updateNotice');
 let timeout,registration;
 function say(s){clearTimeout(timeout);notice.textContent=s;notice.hidden=false;timeout=setTimeout(()=>notice.hidden=true,5200);}
 function message(worker,data){return new Promise((resolve,reject)=>{const channel=new MessageChannel();const timer=setTimeout(()=>{channel.port1.close();reject(Error('更新逾時，原版本仍可使用，請稍後再檢查。'));},25000);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();e.data.ok?resolve(e.data):reject(Error(e.data.error));};worker.postMessage(data,[channel.port2]);});}
 const supported=location.protocol!=='file:'&&window.isSecureContext&&'serviceWorker' in navigator&&!window.DIGESTION_PREVIEW;
 // First install only. No periodic version check or background content update.
 if(supported){registration=navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});registration.catch(()=>{});}
 button.addEventListener('click',async()=>{
  if(!supported){say('此為單檔測試版；請在 GitHub Pages 正式網址檢查更新。');return;}
  if(!navigator.onLine){say('目前離線，保留既有版本。');return;}
  button.disabled=true;button.textContent='檢查中…';
  try{
   const reg=await registration.catch(()=>navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}));registration=Promise.resolve(reg);
   // A first install can fail if the GitHub upload is incomplete; retry on explicit action.
   if(!reg.active){await reg.update();}
   const response=await fetch('./version.json',{cache:'no-store'});if(!response.ok)throw Error('無法讀取版本');const remote=await response.json();
   if(!/^\d+\.\d+(?:\.\d+)?$/.test(remote.version))throw Error('版本格式不正確');
   const worker=reg.active||await Promise.race([navigator.serviceWorker.ready.then(x=>x.active),new Promise((_,reject)=>setTimeout(()=>reject(Error('離線安裝尚未完成，請再試一次。')),10000))]);
   const state=await message(worker,{type:'STATUS'});
   if(remote.version===VERSION&&state.version===VERSION){say('目前已是最新版 v'+VERSION);return;}
   if(!confirm('發現版本 v'+remote.version+'。更新會重新載入本單元，尚未完成的遊戲將重設。要更新嗎？')){say('已取消更新，保留目前版本。');return;}
   button.textContent='下載中…';const updated=await message(worker,{type:'UPDATE',version:remote.version});
   if(updated.version!==remote.version)throw Error('版本驗證失敗');
   // First installation may not yet control this page; normal navigation will attach the worker.
   location.reload();
  }catch(err){say('更新未完成：'+err.message);}finally{button.disabled=false;button.textContent='檢查更新';}
 });
})();
