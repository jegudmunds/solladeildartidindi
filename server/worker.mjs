import {fetchScores,fetchLineups,fetchStandings} from './scoreboard.mjs';

import {leagueStandings} from './standings.mjs';

// Worker I/O belongs to the request that starts it. Only completed data can
// be reused by later visitors, even if an earlier refresh was interrupted.
let last, lastTable, previewLineups;
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});

async function currentScores(force=false) {
  const now=Date.now();
  if (!force && last && now-Date.parse(last.updatedAt)<25000) return last;
  const board=await fetchScores(now);
  if (!last || board.updatedAt>=last.updatedAt) last=board;
  return last;
}

async function standingsResponse() {
  try {
    const now=Date.now();
    if (!lastTable || now-Date.parse(lastTable.checkedAt)>=25000) {
      const [records,board]=await Promise.all([fetchStandings(),currentScores().catch(()=>null)]);
      const table=leagueStandings(records,board,new Date(now).toISOString());
      if (!lastTable || table.checkedAt>=lastTable.checkedAt) lastTable=table;
    }
    return json(lastTable);
  } catch (error) {
    console.warn('Standings refresh:',error.message);
    return lastTable ? json({...lastTable,stale:true}) : json({error:'Deildarstaðan er ekki tiltæk.'},503);
  }
}
async function scoreboard(force) {
  try {
    return json(await currentScores(force));
  } catch(error) {
    console.warn('Fantrax scoreboard refresh:',error.message);
    return last ? json({...last,stale:true}) : json({error:'Upplýsingar frá Fantrax eru ekki tiltækar.'},503);
  }
}

const lineupKey='fantrax/8qomzc1pmr4opt2u/current-lineups.json';
async function lineupResponse(url,bucket) {
  let saved;
  try {
    const stored=bucket?await bucket.get(lineupKey):null;
    saved=stored?await stored.json():previewLineups;
    if(url.searchParams.get('saved')==='1')
      return bucket && stored?json(saved):json({error:'Engin uppstilling hefur verið vistuð.'},404);
    const ttl=url.searchParams.get('refresh')==='1'?10000:300000;
    if(saved && Date.now()-Date.parse(saved.updatedAt)<ttl)return json(saved);
    const next=await fetchLineups();
    if(bucket) {
      const result=await bucket.put(lineupKey,JSON.stringify(next),{
        onlyIf:stored?{etagMatches:stored.etag}:{etagDoesNotMatch:'*'},
        httpMetadata:{contentType:'application/json'}
      });
      if(!result) {
        const winner=await bucket.get(lineupKey);
        if(winner)return json(await winner.json());
      }
      return json(next);
    }
    if(!previewLineups || next.updatedAt>=previewLineups.updatedAt)previewLineups=next;
    return json(previewLineups);
  } catch(error) {
    console.warn('Lineup refresh:',error.message);
    return saved?json({...saved,stale:true}):json({error:'Ekki tókst að sækja uppstillingar.'},503);
  }
}

export default {async fetch(request,env,ctx) {
  const url=new URL(request.url);
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  if (url.pathname==='/api/uppstillingar') return lineupResponse(url,env.BUCKET);
  if (url.pathname==='/api/deildarstada') return standingsResponse();
  if (url.pathname==='/api/stadan') return scoreboard(request.headers.get('X-Solla-Refresh')==='1');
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
