// 설치할 때 앱 전체를 저장해 인터넷 없이도 열리게 함. 내용이 바뀌면 V가 바뀌어 다음에 열 때 새 버전이 됨. (V, FILES는 make-web.js가 채움)
const V='e45cad30ed',FILES=["./app.js","./data.js","./credits.js","./pics.js","./say.js","./teach_f.js","./teach_m.js","./style.css","./icon.svg","./icon-192.png","./icon-512.png","./manifest.webmanifest","./sound1.js","./sound2.js","./sound3.js","./sound4.js","./index.html"],P='phonics-',C=P+V;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C&&x!==P+'fonts').map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(u.origin===location.origin)e.respondWith(caches.open(C).then(async c=>await c.match(r.mode==='navigate'?'./index.html':r,{ignoreSearch:true})||fetch(r)));
  else if(/^fonts\./.test(u.hostname))e.respondWith(caches.open(P+'fonts').then(async c=>{const h=await c.match(r.url);if(h)return h;const n=await fetch(r);c.put(r.url,n.clone());return n}));
});
