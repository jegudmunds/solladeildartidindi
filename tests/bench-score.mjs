import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyBench,currentPeriod,readScores} from '../server/scoreboard.mjs';

const p=(id,position,games,points,phase='finished')=>({id,name:id,position,games,points,phase,hasStartedFixture:phase!=='upcoming'});
const total=(starters,bench,score=0)=>applyBench({starters,bench,score});

test('two DNPs use two distinct highest scoring reserves in the same position',()=>{
  const t=total([p('d1','D',0,null),p('d2','D',0,null),p('g','G',0,null)],
    [p('m','M',1,90),p('lo','D',1,-2),p('hi','D',1,15),p('mid','D',1,4)]);
  assert.equal(t.adjusted,19);assert.deepEqual(t.changes.map(s=>s.sub.id),['hi','mid']);
});
test('zero-point appearances, empty slots, missing GP and unfinished fixtures stay unchanged',()=>{
  const t=total([p('zero','F',1,0),p('pending','F',0,null,'upcoming'),
    p('double-week','F',0,null,'playing'),p('unknown','F',null,null)],[p('sub','F',1,10)]);
  assert.equal(t.adjusted,0);assert.deepEqual(t.changes,[]);
});
test('a named starting reserve before kickoff has not yet played; negative eligible points still count',()=>{
  const t=total([p('d','D',0,null)],[p('announced','D',1,null,'upcoming'),p('dnp','D',0,0),p('sub','D',1,-2)]);
  assert.equal(t.adjusted,-2);
});
test('credits already recorded by Fantrax are not added twice and unexplained adjustments are preserved',()=>{
  const starters=[p('d','D',0,null)],bench=[p('sub','D',1,8)];
  assert.equal(total(starters,bench,8).adjusted,8);
  assert.equal(total(starters,bench,12).adjusted,12);
  assert.equal(total([bench[0]],[starters[0]],8).changes.length,0);
});
test('gameweek changes at the published kickoff time even across timezone offsets',()=>{
  const weeks=[{number:12,startDate:'2026-11-27T15:00:00.0-0500'},{number:13,startDate:'2026-12-01T15:00:00.0-0500'}];
  assert.equal(currentPeriod(weeks,Date.parse('2026-12-01T19:59:59Z')),12);
  assert.equal(currentPeriod(weeks,Date.parse('2026-12-01T20:00:00Z')),13);
});
test('an unplayed second club game defers the substitution despite a finished first game',()=>{
  const active={posId:'703',scorer:{scorerId:'d',name:'D',teamShortName:'A'}};
  const sub={posId:'703',scorer:{scorerId:'s',name:'S',teamShortName:'B'}};
  const line=status=>({statsMap:{},gameStatusMap:{d:status},totalFpts:0});
  const stats={ACTIVE:line('FT|a1|3'),BENCH:{statsMap:{s:{object1:4}},gameStatusMap:{s:'FT|b1|3'}}};
  const data={displayedSelections:{period:2},matchups:['one_two'],fantasyTeamInfo:{one:{name:'One'},two:{name:'Two'}},
    scorerMap:{ACTIVE:{one:{D:[active]},two:{}},BENCH:{one:{D:[sub]},two:{}}},
    statsPerTeam:{allTeamsStats:{one:stats,two:{ACTIVE:line('FT|a1|3')}}}};
  const rosters=[{data:{displayedSelections:{displayedPeriod:2,displayedSeasonOrProjection:{timeframeTypeCode:'BY_PERIOD'}},
    tables:[{header:{cells:[{shortName:'GP'}]},rows:[{scorer:active.scorer,cells:[{content:'0'}]},{scorer:sub.scorer,cells:[{content:'1'}]}]}]}}];
  const later=state=>[{statsPerTeam:{allTeamsStats:{one:{ACTIVE:line('second|a2|'+state)}}}}];
  const read=days=>readScores(data,2,'2026-11-29T15:00:00Z',rosters,days).matchups[0].away.adjusted;
  assert.equal(read(later('1')),0);assert.equal(read(later('3')),4);
});
