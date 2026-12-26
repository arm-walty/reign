// Lets the game run without a connection. The page itself (offline.js) stores the files, this hands them out.
// Every stored file is named path?hash, and the hashes come from the page being shown, so versions never mix.
const C="reign-files",ROOT=new URL("./",self.location).pathname,WAIT=4000;
let map=null;
const filesIn=t=>{const m=/id="files">([^<]+)</.exec(t);if(!m||!t.trimEnd().endsWith("</html>"))return null;try{return JSON.parse(m[1])}catch(e){return null}};
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{const q=e.request,u=new URL(q.url);if(q.method!=="GET"||u.origin!==self.location.origin||!u.pathname.startsWith(ROOT))return;
 const p=u.pathname.slice(ROOT.length);
 if(q.mode==="navigate"){if(p===""||p==="index.html")e.respondWith(page(q));return}
 if(p&&!u.search&&p!=="sw.js"&&p!=="index.html")e.respondWith(file(q,decodeURIComponent(p)))});
// the newest page when there is a connection, else the last one that was stored whole
async function page(q){let c,old;try{c=await caches.open(C);old=await c.match("index.html")}catch(e){return fetch(q)}
 let t=null,r=null;const net=fetch(ROOT,{cache:"no-cache"}).then(async a=>{r=a.clone();const b=await a.text();return a.ok&&filesIn(b)?b:null});net.catch(()=>{});
 try{t=await(old?Promise.race([net,new Promise(y=>setTimeout(y,WAIT,null))]):net)}catch(e){if(!old)throw e}
 if(!t){if(!old)return r||fetch(q);t=await old.text()}
 map=filesIn(t);try{await c.put("live",new Response(t))}catch(e){}
 return new Response(t,{headers:{"Content-Type":"text/html; charset=utf-8"}})}
async function file(q,p){let c;try{c=await caches.open(C);if(!map){const l=await c.match("live")||await c.match("index.html");map=l?filesIn(await l.text()):null}}catch(e){return fetch(q)}
 const hit=map&&map[p]&&await c.match(p+"?"+map[p][0]);if(hit)return part(q,hit);
 try{return await fetch(q)}catch(e){const any=await c.match(p,{ignoreSearch:true});if(any)return part(q,any);throw e}}
// iPhones ask for films in pieces and refuse them otherwise
async function part(q,r){const m=/^bytes=(\d*)-(\d*)$/.exec(q.headers.get("range")||"");if(!m||(!m[1]&&!m[2]))return r;
 const b=await r.blob(),n=b.size,a=m[1]?+m[1]:Math.max(0,n-m[2]),z=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
 if(a>z)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${n}`}});
 const type=r.headers.get("Content-Type")||"";return new Response(b.slice(a,z+1,type),{status:206,headers:{"Content-Type":type,"Content-Range":`bytes ${a}-${z}/${n}`,"Content-Length":String(z-a+1),"Accept-Ranges":"bytes"}})}
