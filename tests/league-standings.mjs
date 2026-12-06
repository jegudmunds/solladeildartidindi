import assert from 'node:assert/strict';
import test from 'node:test';
import {leagueStandings} from '../server/standings.mjs';

const official=['a','b','c','d'].map((id,i)=>({teamId:id,teamName:id,rank:i+1,points:'1-0-1'}));
const side=(id,adjusted,games=1)=>({id,adjusted,starters:[{games}]});
const board={period:3,updatedAt:'2026-12-03T20:00:00Z',matchups:[
  {home:side('a',2),away:side('b',4)}, {home:side('c',2),away:side('d',4)}]};
const calc=(records,live)=>leagueStandings(records,live,board.updatedAt);
test('bench-adjusted winners share the provisional lead without changing official records',()=>{
  const state=calc(official,board);
  assert.deepEqual(state.rows.map(r=>[r.id,r.projectedPoints,r.projectedRank,r.points,r.rank]),
    [['b',6,1,3,2],['d',6,1,3,4],['a',3,3,3,1],['c',3,3,3,3]]);
});
test('posted results are never counted twice, including partial posting',()=>{
  const posted=official.map(r=>({...r,points:'2-0-1'}));
  for (const records of [posted,[posted[0],...official.slice(1)]]) {
    const view=calc(records,board); assert.equal(view.projected,false);
    assert.ok(view.rows.every(r=>r.projectedPoints===undefined));
  }
});
test('an unstarted match earns no points, a played zero-zero earns one each',()=>{
  const blank={home:side('c',0,0),away:side('d',0,0)};
  const live={...board,matchups:[board.matchups[0],blank]};
  assert.equal(calc(official,live).rows.find(r=>r.id==='c').projectedPoints,3);
  blank.home.starters[0].games=1;
  assert.equal(calc(official,live).rows.find(r=>r.id==='c').projectedPoints,4);
});
test('missing or mismatched live data still yields official standings',()=>{
  for (const live of [null,{...board,matchups:[]},{...board,period:4}]) {
    assert.equal(calc(official,live).projected,false);
  }
});
