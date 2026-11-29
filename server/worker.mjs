import {fetchScores} from './scoreboard.mjs';

let last, inFlight;
function refreshed() {
  if (!inFlight) inFlight = fetchScores().then(snapshot => {
    last = snapshot;
    return snapshot;
  }).finally(() => { inFlight = undefined; });
  return inFlight;
}
async function scoreboard(request, ctx) {
  const cache = globalThis.caches?.default;
  const key = new Request(new URL('/api/stadan',request.url).href);
  const hit = await cache?.match(key);
  if (hit) return hit;
  try {
    const fresh = last && Date.now()-Date.parse(last.updatedAt)<25000 ? last : await refreshed();
    const response=Response.json(fresh,{headers:{'Cache-Control':'public, max-age=25'}});
    if (cache) ctx.waitUntil(cache.put(key,response.clone()));
    return response;
  } catch {
    return last ? Response.json({...last,stale:true},{headers:{'Cache-Control':'no-store'}}) :
      Response.json({error:'Upplýsingar frá Fantrax eru ekki tiltækar.'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
}

export default {async fetch(request,env,ctx) {
  const url=new URL(request.url);
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  if (url.pathname==='/api/stadan') return scoreboard(request,ctx);
  let path;
  try {path=decodeURIComponent(url.pathname);} catch {return new Response(null,{status:400});}
  if (path.endsWith('/')) path+='index.html';
  if (!Object.hasOwn(assets,path)) {
    if (Object.hasOwn(assets,path+'/index.html')) return Response.redirect(new URL(url.pathname+'/'+url.search,url),308);
    return new Response('Síðan fannst ekki.',{status:404});
  }
  const [mime,etag,encoded]=assets[path];
  const headers={'Content-Type':mime,'ETag':etag,'Cache-Control':'public, max-age=0, must-revalidate'};
  if(request.headers.get('If-None-Match')===etag) return new Response(null,{status:304,headers});
  const body=request.method==='HEAD' ? null : Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  return new Response(body,{headers});
}};
