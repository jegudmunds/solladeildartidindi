import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fetchMatchday,playerDirectory,teamSheet,zeroMinutesAtClub} from '../server/matchday.mjs';
import {appearances,applyBench,currentPeriod,parseLineups,readScores} from '../server/scoreboard.mjs';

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
  const guesses=new Map([['2026-11-29/A/d','injured'],['2026-12-01/A/d','noMinutes']]);
  const project=()=>readScores(data,2,'2026-11-29T15:00:00Z',rosters,[first,second],sheet,undefined,guesses).matchups[0].away;
  for(const named of ['bench','starting']) {
    sheet.set('2026-11-29/A',()=>named);
    assert.equal(project().starters[0].placeholderReason,null);
    assert.equal(project().changes.length,0);
  }
  sheet.clear();
  assert.equal(project().changes[0].provisional,true);
  assert.equal(project().adjusted,4);
  guesses.delete('2026-12-01/A/d');
  assert.equal(project().adjusted,0);
  sheet.set('2026-12-01/A',()=> 'out');
  assert.equal(project().adjusted,4);
  rosters[0].data.tables[0].rows[0].cells[0].content='1';
  assert.equal(project().adjusted,0);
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

test('confirmed absences get first choice of reserves; provisional scores reverse on appearance',()=>{
  const guessed={...p('guess','F',0,null,'upcoming'),placeholderReason:'noMinutes'};
  const confirmed=p('out','F',0,0);
  const subs=[p('def','D',1,20),p('best','F',1,10),p('other','F',1,6)];
  const projected=total([guessed,confirmed],subs,10); // already includes the certain substitution
  assert.equal(projected.adjusted,16);
  assert.deepEqual(projected.changes.map(c=>[c.out.id,c.sub.id,c.provisional]),
    [['out','best',false],['guess','other',true]]);
  assert.equal(total([guessed,confirmed],subs,16).adjusted,16);
  assert.equal(total([guessed,confirmed],subs,22).officialOnly,true);
  assert.equal(total([guessed],[]).changes.length,0);
  assert.equal(total([{...guessed,games:1,points:0}],subs).changes.length,0);
});

test('club minutes require attributable, complete current-season history',()=>{
  const fixtures=new Map([[1,{team_h:10,team_a:20}],[2,{team_h:30,team_a:20}]]);
  const oldClub={fixture:1,opponent_team:20,was_home:true,minutes:50};
  const newClub={fixture:2,opponent_team:20,was_home:true,minutes:0};
  assert.equal(zeroMinutesAtClub([oldClub,newClub],fixtures,30,50),true);
  assert.equal(zeroMinutesAtClub([oldClub,{...newClub,minutes:1}],fixtures,30,51),false);
  assert.equal(zeroMinutesAtClub([oldClub],fixtures,20,50),true); // only played against them
  assert.equal(zeroMinutesAtClub([oldClub],fixtures,30,60),false);
  assert.equal(zeroMinutesAtClub([{...oldClub,opponent_team:10}],fixtures,30,50),false);
  assert.equal(zeroMinutesAtClub([oldClub,oldClub],fixtures,30,100),false);
});

test('injury must apply to the fixture and only verified zero club minutes count', async()=>{
  const now=Date.parse('2026-12-02T12:00:00Z');
  const team={id:1,short_name:'ARS',code:3};
  const elements=[
    {minutes:0},{minutes:90,status:'i',chance_of_playing_this_round:0},
    {minutes:90,status:'d',chance_of_playing_this_round:25},
    {minutes:null},{minutes:90},{minutes:90,status:'i',chance_of_playing_this_round:75,chance_of_playing_next_round:0},
  ].map((stats,i)=>({status:'a',id:i+1,team:1,opta_code:'p'+(i+1),first_name:'Test',second_name:'Player'+i,...stats}));
  const candidates=elements.map(e=>({name:e.first_name+' '+e.second_name,teamShortName:'ARS',scorerId:String(e.id)}));
  const fixture=(id,day,team_h,team_a,finished,event)=>({id,code:id,kickoff_time:day+'T15:00:00Z',team_h,team_a,finished,event});
  const fixtures=[fixture(1,'2026-09-01',1,3,true,1),fixture(2,'2026-09-01',2,4,true,1),
    fixture(3,'2026-12-03',1,3,false,13),fixture(4,'2026-12-05',2,1,false,14)];
  fixtures[0].stats=[{identifier:'bps',h:[2,3,6].map(element=>({element,value:5})),a:[]}];
  const network=async url=>{
    if(url.endsWith('bootstrap-static/'))return {teams:[team],elements,events:[{id:13,is_current:true},{id:14,is_next:true}]};
    if(url.endsWith('fixtures/'))return fixtures;
    assert.ok(url.endsWith('element-summary/5/'));
    return {history:[{fixture:2,was_home:true,opponent_team:4,minutes:90}]};
  };
  const schedule=new Map([['ARS',new Map([[3,{date:'2026-12-03',state:'1'}],[4,{date:'2026-12-05',state:'1'}]])]]);
  const extra=['Reiss Elliot-Parris','Other Academy Player','Already Featured','Missing History']
    .map((name,i)=>({name,teamShortName:'ARS',scorerId:'academy'+i}));
  const seasonGames=new Map([['academy0',0],['academy1',0],['academy2',1],['3',0]]);
  const {reasons}=await fetchMatchday(schedule,now,network,[...candidates,...extra],seasonGames);
  const reason=(day,p)=>reasons.get(day+'/ARS/'+p);
  assert.equal(reason('2026-12-03',1),'noMinutes');
  assert.equal(reason('2026-12-03',2),'injured');
  assert.equal(reason('2026-12-03',3),undefined);
  assert.equal(reason('2026-12-03',4),undefined);
  assert.equal(reason('2026-12-03',5),'noMinutes'); // minutes at his former club only
  assert.equal(reason('2026-12-03',6),undefined);
  assert.equal(reason('2026-12-05',6),'injured');
  for(const date of ['2026-12-03','2026-12-05']) {
    assert.equal(reason(date,'academy0'),'noMinutes');
    assert.equal(reason(date,'academy1'),'noMinutes');
    assert.equal(reason(date,'academy2'),undefined);
    assert.equal(reason(date,'academy3'),undefined);
    assert.equal(reason(date,3),undefined); // an actual appearance overrides a conflicting zero
  }
});

test('a late fitness test projects bench points only with a matching injury flag for that fixture',async()=>{
  const now=Date.parse('2026-12-05T21:00:00Z');
  const date='2026-12-06', club='SUN';
  const flag={typeId:'1',tooltip:'Thigh - Late fitness test (Game-time decision) - Expected return Dec 6'};
  const profiles=[
    ['Brian Brobbey',50,'d',[flag]],['Likely Starter',75,'d',[flag]],
    ['Missing Odds',null,'d',[flag]],['Unflagged Player',25,'d',[]],
    ['Available Player',25,'a',[flag]],['Doubtful Player',25,'d',[flag]],
    ['News Only',50,'d',[{...flag,typeId:'9'}]]
  ];
  const elements=profiles.map(([name,chance,status],i)=>{
    const [first_name,second_name]=name.split(' ');
    return {id:i+1,team:1,opta_code:'p'+(i+1),first_name,second_name,status,
      minutes:90,chance_of_playing_this_round:chance,chance_of_playing_next_round:75};
  });
  const candidates=profiles.map(([name,,,icons],i)=>({scorerId:String(i+1),teamShortName:club,name,icons}));
  const fixture={id:140,code:140,kickoff_time:date+'T14:00:00Z',team_h:2,team_a:1,event:14};
  const network=async url=>{
    if(url.endsWith('bootstrap-static/'))return {teams:[{id:1,short_name:club,code:56}],elements,events:[{id:14,is_current:true}]};
    if(url.endsWith('fixtures/'))return [fixture];
    assert.fail('Unexpected request '+url);
  };
  const fixtures=new Map([[fixture.id,{state:'1',date}]]);
  const schedule=new Map([[club,fixtures]]);
  const {reasons}=await fetchMatchday(schedule,now,network,candidates);
  assert.deepEqual([...reasons.entries()],[[date+'/SUN/1','fitnessTest'],[date+'/SUN/6','fitnessTest']]);

  const striker={...p('1','F',0,null,'upcoming'),name:'Brian Brobbey',placeholderReason:reasons.get(date+'/SUN/1')};
  const starters=[p('others','M',1,57),striker];
  const bench=[p('Alysson','F',1,17),p('Igor Jesus','F',1,4),p('Midfielder','M',1,20)];
  const team=total(starters,bench,57);
  assert.equal(team.adjusted,74);
  assert.deepEqual(team.changes.map(c=>[c.out.name,c.sub.name,c.provisional]),[['Brian Brobbey','Alysson',true]]);

  fixtures.set('later',{state:'1',date:'2026-12-09'});
  assert.equal((await fetchMatchday(schedule,now,network,candidates)).reasons.size,0);
});

test('year-to-date appearances use the GP column, distinguish missing stats, and validate the season',()=>{
  const selection={displayedPeriod:13,displayedSeasonOrProjection:{code:'SEASON_926_YEAR_TO_DATE',timeframeTypeCode:'YEAR_TO_DATE'}};
  const row=(id,games)=>({scorer:{scorerId:id},cells:[{content:'0'},{content:games}]});
  const data={displayedSelections:selection,tables:[{header:{cells:[{shortName:'FPts'},{shortName:'GP'}]},
    rows:[row('078qj','0'),row('zero-points','2'),row('unknown','–')]}]};
  const games=appearances([{data}],13,'YEAR_TO_DATE');
  assert.equal(games.get('078qj'),0);
  assert.equal(games.get('zero-points'),2);
  assert.equal(games.has('unknown'),false);
  assert.throws(()=>appearances([{data}],13,'BY_PERIOD'));
  selection.displayedSeasonOrProjection.code='SEASON_OLD_YEAR_TO_DATE';
  assert.throws(()=>appearances([{data}],13,'YEAR_TO_DATE'));
});

test('a debutant missing from FPL can still be named on the official sheet',()=>{
  const club=playerDirectory({teams:[{id:1,short_name:'TOT',code:6}],elements:[]}).get(1);
  const player={id:'321',firstName:'Reiss',lastName:'Elliot-Parris',position:'Substitute'};
  const scorer={scorerId:'078qj',name:'Reiss Elliot-Parris'};
  const side={teamId:'6',formation:{lineup:[],subs:['321']},players:[player]};
  assert.equal(teamSheet(side,club)(scorer),'bench');
  player.position='Forward';
  assert.equal(teamSheet(side,club)(scorer),'starting');
  side.players.push({...player,id:'555'});
  assert.equal(teamSheet(side,club)(scorer),null);
});

test('statistics lineups use roster slots and year-to-date points for one league-wide period',()=>{
  const teamInfo={one:{name:'One'},two:{name:'Two'}};
  const row=(id,statusId,points)=>({scorer:{scorerId:id,name:id,teamShortName:'TOT',posShortNames:'D'},posId:'703',statusId,cells:[{content:'0'},{content:points}]});
  const team=(id,rows)=>({data:{displayedSelections:{displayedFantasyTeamId:id,displayedPeriod:13,
    displayedSeasonOrProjection:{code:'SEASON_926_YEAR_TO_DATE'}},
    tables:[{header:{cells:[{shortName:'GP'},{shortName:'FPts'}]},rows}]}});
  const batches=[team('one',[row('active','1','-2.5'),{},row('reserve','2','0')]),team('two',[row('other','1','–')])];
  const parse=()=>parseLineups(batches,teamInfo,13,'2026-12-03T09:00:00Z');
  const squads=parse().teams;
  assert.deepEqual(squads.One.map(p=>[p.id,p.bench,p.points]),[['active',false,-2.5],['reserve',true,0]]);
  assert.equal(squads.Two[0].points,null);
  batches[1].data.displayedSelections.displayedPeriod=14;
  assert.throws(parse);
  batches[1].data.displayedSelections.displayedPeriod=13;
  batches[1].data.tables[0].rows.push(row('active','1','12'));
  assert.throws(parse);
});
