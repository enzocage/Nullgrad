// Imported from sw.js. The opt-in installation caches only the shipped
// files in this scope. Never store requests to unrelated pages or services.
const scope=self.registration.scope;
const prefix='nullgrad:'+scope+':';
const name=prefix+bundle.version;
const urls=new Set(bundle.files.map(path=>new URL(path,scope).href));
const index=new URL('index.html',scope).href;
async function install(){
  const cache=await caches.open(name);
  const clients=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
  const send=done=>{
    for(const client of clients){
      if(client.url.startsWith(scope))client.postMessage({type:'ng-download',done,total:urls.size});
    }
  };
  // Limit parallel transfers on a mobile connection. A failed transfer
  // aborts installation, so an earlier working version remains available.
  let done=0;
  const pending=[...urls];
  async function fetchNext(){
    while(pending.length){
      const url=pending.shift();
      const request=new Request(url,{cache:'reload',credentials:'same-origin',mode:'same-origin'});
      const response=await fetch(request);
      if(!response.ok||response.redirected)throw Error('Missing file '+url);
      await cache.put(url,response);
      done++;
      if(done%4===0||done===urls.size)send(done);
    }
  }
  const status=await Promise.allSettled(Array.from({length:5},fetchNext));
  if(done!==urls.size){
    await caches.delete(name);
    throw status.find(r=>r.status==='rejected').reason;
  }
}
self.addEventListener('install',event=>event.waitUntil(install()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key!==name&&key.startsWith(prefix))await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.headers.has('range'))return;
  const url=new URL(request.url);
  if(url.origin!==location.origin)return;
  url.hash='';
  if(request.mode==='navigate')url.search='';
  const key=url.href===scope?index:url.href;
  if(!urls.has(key))return;
  event.respondWith(caches.match(key,{cacheName:name}).then(found=>found||fetch(request)));
});
