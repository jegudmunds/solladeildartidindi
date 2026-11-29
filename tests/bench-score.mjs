import assert from 'node:assert/strict';
import {test} from 'node:test';
import {playerDirectory,teamSheet} from '../server/matchday.mjs';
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
    statsPerTeam:{allTeamsStats:{one:stats,two:{ACTIVE:{totalFpts:0,statsMap:{},gameStatusMap:{}}}}}};
  const rosters=[{data:{displayedSelections:{displayedPeriod:2,displayedSeasonOrProjection:{timeframeTypeCode:'BY_PERIOD'}},
    tables:[{header:{cells:[{shortName:'GP'}]},rows:[{scorer:active.scorer,cells:[{content:'0'}]},{scorer:sub.scorer,cells:[{content:'1'}]}]}]}}];
  const later=state=>[{date:'2026-12-01',statsPerTeam:{allTeamsStats:{one:{ACTIVE:line('second|a2|'+state)}}}}];
  const read=days=>readScores(data,2,'2026-11-29T15:00:00Z',rosters,days).matchups[0].away.adjusted;
  const sheet=new Map([['2026-11-29/A',()=> 'out']]);
  const first={date:'2026-11-29',statsPerTeam:data.statsPerTeam};
  const second=later('1')[0];
  const withSheets=()=>readScores(data,2,'2026-11-29T15:00:00Z',rosters,[first,second],sheet).matchups[0].away;
  assert.equal(read(later('1')),0);assert.equal(read(later('3')),4);
  assert.equal(withSheets().adjusted,0);
  data.statsPerTeam.allTeamsStats.one.ACTIVE.gameStatusMap.d='first|a1|1';
  assert.equal(withSheets().adjusted,0);
  sheet.set('2026-12-01/A',()=> 'out');
  assert.equal(withSheets().adjusted,4);
  data.statsPerTeam.allTeamsStats.one.ACTIVE.gameStatusMap.d='first|a1|2';
  assert.equal(withSheets().adjusted,4);
  sheet.set('2026-11-29/A',()=> 'bench');
  assert.equal(withSheets().adjusted,0);
});

test('an omitted forward uses the current top eligible forward before and after kickoff',()=>{
  const striker=p('striker','F',0,null,'upcoming');
  striker.squadStatus='out';
  const best=p('first','F',1,8), other=p('second','F',1,4.5);
  const bench=[p('mid','M',1,20),best,other];
  assert.equal(total([striker],bench).changes[0].sub.id,'first');
  striker.phase='playing';other.points=8.5;
  assert.equal(total([striker],bench).changes[0].sub.id,'second');
  for(const status of ['bench',null]) {
    striker.squadStatus=status;
    assert.equal(total([striker],bench).changes.length,0);
  }
  striker.squadStatus='out';striker.games=1;
  assert.equal(total([striker],bench).changes.length,0);
});

test('official sheet checks club, unique Opta identity, formation and named bench',()=>{
  const players=['Ada Forward','Bea Midfield','Cece Keeper','Alex Smith','Alex Smith'].map((name,i)=>{
    const [first_name,second_name]=name.split(' ');
    return {team:1,opta_code:'p'+(i+1),first_name,second_name,web_name:second_name};
  });
  const club=playerDirectory({teams:[{id:1,short_name:'ARS',code:3}],elements:players}).get(1);
  const starters=['2',...Array.from({length:10},(_,i)=>String(i+20))];
  const side={teamId:'3',formation:{lineup:[starters],subs:['3']},
    players:[...starters.map(id=>({id,position:'Defender'})),{id:'3',position:'Substitute'}]};
  const status=name=>teamSheet(side,club)({name});
  assert.equal(status('Ada Forward'),'out');
  assert.equal(status('Béa Midfield'),'starting');
  assert.equal(status('Cece Keeper'),'bench');
  assert.equal(status('Alex Smith'),null);
  assert.equal(status('Unknown Player'),null);
  side.players.pop();
  assert.equal(status('Ada Forward'),null);
  assert.equal(teamSheet({...side,teamId:'7'},club),null);
  assert.equal(teamSheet({teamId:'3',formation:{},players:[]},club),null);
});
