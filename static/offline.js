'use strict';
if($('#download')){
  const note=$('#offnote'),saveButton=$('#download'),removeButton=$('#forget');
  const metaName='zhaoping3-meta',key='/snapshot-version';
  async function currentSnapshot(){
    const meta=await caches.open(metaName);
    const response=await meta.match(key);
    return response?await response.json():null;
  }
  async function refreshStatus(){
    const saved=await currentSnapshot();
    removeButton.hidden=!saved;
    saveButton.textContent=saved?'更新离线版':'保存离线版';
    note.textContent=saved?'已保存于 '+saved.time+'。清理浏览器数据会移除该版本。':'仅在此设备、此浏览器保存。';
  }
  if(!window.isSecureContext||!navigator.serviceWorker||!window.caches){
    saveButton.disabled=true;
    note.textContent='当前环境不支持离线存储。请使用 HTTPS 网站或本机地址。';
  }else{
    refreshStatus().catch(()=>note.textContent='当前浏览器不允许离线存储。');
    saveButton.onclick=async()=>{
      saveButton.disabled=removeButton.disabled=true;
      const name='zhaoping3-pages-'+Date.now();
      try{
        note.textContent='正在准备离线版…';
        await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
        const list=await fetch('/offline.json',{cache:'no-store'});
        if(!list.ok)throw Error();
        const files=await list.json();
        const cache=await caches.open(name);
        for(let i=0;i<files.length;i+=6){
          await cache.addAll(files.slice(i,i+6).map(url=>new Request(url,{cache:'reload'})));
          note.textContent='下载中 '+Math.min(i+6,files.length)+' / '+files.length;
        }
        const old=await currentSnapshot();
        const meta=await caches.open(metaName);
        await meta.put(key,new Response(JSON.stringify({name,time:new Date().toLocaleString('zh-CN')})));
        if(old)await caches.delete(old.name);
        await refreshStatus();
      }catch{
        await caches.delete(name).catch(()=>{});
        note.textContent='未能保存离线指南，请检查网络和浏览器可用空间后重试。';
      }finally{saveButton.disabled=removeButton.disabled=false}
    };
    removeButton.onclick=async()=>{
      const saved=await currentSnapshot();
      await caches.delete(metaName);
      if(saved)await caches.delete(saved.name);
      await refreshStatus();
    };
  }
}
