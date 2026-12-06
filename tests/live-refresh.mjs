import assert from 'node:assert/strict';
import {test} from 'node:test';
import worker from '../server/worker.mjs';

test('a later visitor can refresh while a previous Fantrax request is stuck', async t=>{
  let clock=Date.UTC(2026,11,6);
  t.mock.method(Date,'now',()=>clock);
  const teamInfo={a:{name:'Home'},b:{name:'Away'}};
  const period={number:1,startDate:'2025-01-01T00:00:00Z',endDate:'2099-12-31T23:59:59Z'};
  const started=Promise.withResolvers(),release=Promise.withResolvers();
  let reads=0,offline=false;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    if(url.includes('getLeagueInfo'))return Response.json({scoringPeriods:[period],teamInfo});
    const {msgs}=JSON.parse(options.body);
    if(msgs[0].method==='getLiveScoringStats') {
      const points=++reads;
      if(points===1){started.resolve();await release.promise;}
      if(offline)return new Response(null,{status:503});
      return Response.json({responses:[{data:{
        displayedSelections:{period:1},matchups:['b_a'],fantasyTeamInfo:teamInfo,dates:[],
        scorerMap:{ACTIVE:{a:{},b:{}}},statsPerTeam:{allTeamsStats:{
          a:{ACTIVE:{totalFpts:points}},b:{ACTIVE:{totalFpts:0}}
        }}
      }}]});
    }
    return Response.json({responses:msgs.map(({data})=>({data:{
      displayedSelections:{displayedPeriod:1,displayedSeasonOrProjection:{code:data.seasonOrProjection,timeframeTypeCode:data.timeframeTypeCode}},
      tables:[{header:{cells:[{shortName:'GP'}]},rows:[]}]
    }}))});
  });
  const read=async(manual=false)=>{
    clock+=100;
    const headers=manual?{'X-Solla-Refresh':'1'}:{};
    const res=await worker.fetch(new Request('https://example.test/api/stadan',{headers}),{});
    assert.equal(res.status,200);
    return res.json();
  };
  const old=read();
  await started.promise;
  let timeout;
  try {
    const next=await Promise.race([read(),new Promise((_,reject)=>{
      timeout=setTimeout(()=>reject(Error('Refresh waited on an earlier visitor')),1000);
    })]);
    assert.equal(next.matchups[0].home.score,2);
    assert.deepEqual(await read(),next);
    assert.equal((await read(true)).matchups[0].home.score,3);
  } finally {clearTimeout(timeout);release.resolve();}
  await old;
  assert.equal((await read()).matchups[0].home.score,3);
  offline=true;
  const stale=await read(true);
  assert.equal(stale.stale,true);
  assert.equal(stale.matchups[0].home.score,3);
  offline=false;
  const recovered=await read(true);
  assert.equal(recovered.stale,undefined);
  assert.equal(recovered.matchups[0].home.score,5);
});
