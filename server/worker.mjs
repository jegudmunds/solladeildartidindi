import {fetchScores,fetchLineups} from './scoreboard.mjs';

let last;
async function scoreboard() {
  try {
    if (!last || Date.now()-Date.parse(last.updatedAt)>=25000) last=await fetchScores();
    return Response.json(last,{headers:{'Cache-Control':'public, max-age=25'}});
  } catch(error) {
    console.warn('Fantrax scoreboard refresh:',error.message);
    return last ? Response.json({...last,stale:true},{headers:{'Cache-Control':'no-store'}}) :
      Response.json({error:'Upplýsingar frá Fantrax eru ekki tiltækar.'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
}

const lineupKey='fantrax/8qomzc1pmr4opt2u/current-lineups.json';
let pendingLineups,previewLineups;
async function lineupResponse(url,bucket) {
  const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
  let saved;
  try {
    const stored=bucket?await bucket.get(lineupKey):null;
    saved=stored?await stored.json():previewLineups;
    if(url.searchParams.get('saved')==='1')
      return bucket && stored?json(saved):json({error:'Engin uppstilling hefur verið vistuð.'},404);
    const ttl=url.searchParams.get('refresh')==='1'?10000:300000;
    if(saved && Date.now()-Date.parse(saved.updatedAt)<ttl)return json(saved);
    if(!pendingLineups) {
      pendingLineups=(async()=>{
        const next=await fetchLineups();
        if(bucket) {
          // Do not overwrite a newer fetch if two Worker instances refresh at once.
          const result=await bucket.put(lineupKey,JSON.stringify(next),{
            onlyIf:stored?{etagMatches:stored.etag}:{etagDoesNotMatch:'*'},
            httpMetadata:{contentType:'application/json'}
          });
          if(!result)return (await bucket.get(lineupKey)).json();
        } else previewLineups=next;
        return next;
      })().finally(()=>{pendingLineups=null;});
    }
    return json(await pendingLineups);
  } catch(error) {
    console.warn('Lineup refresh:',error.message);
    return saved?json({...saved,stale:true}):json({error:'Ekki tókst að sækja uppstillingar.'},503);
  }
}

export default {async fetch(request,env,ctx) {
  const url=new URL(request.url);
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  if (url.pathname==='/api/uppstillingar') return lineupResponse(url,env.BUCKET);
  if (url.pathname==='/api/stadan') return scoreboard();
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
