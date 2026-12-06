import {fetchMatchday} from './matchday.mjs';

const LEAGUE = '8qomzc1pmr4opt2u';
const ORIGIN = 'https://www.fantrax.com';
const positions = {'701':'F','702':'M','703':'D','704':'G'};

export function currentPeriod(periods, now) {
  // Numeric offsets from Fantrax have no colon. Normalize them for all JS engines.
  const utc = value => Date.parse(value.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  const past = periods.filter(p => utc(p.startDate) <= now);
  const current = past.sort((a,b) => utc(b.startDate) - utc(a.startDate))[0] ?? periods[0];
  if (!Number.isInteger(current?.number)) throw Error('Missing scoring period');
  return current.number;
}

// A zero-point appearance still occupies the slot. A confirmed omission
// can settle a nonappearance before the club's final whistle.
export function applyBench(team) {
  const unused = team.bench.filter(p => p.games > 0 && p.points !== null && p.hasStartedFixture)
    .sort((a,b) => b.points-a.points || a.id.localeCompare(b.id));
  const changes=[];
  let adjusted=team.starters.reduce((n,p)=>n+(p.points??0),0);
  const base=adjusted;
  let confirmed=base;
  const unplayed=team.starters.filter(p=>p.games===0);
  const certain=unplayed.filter(p=>p.phase==='finished' || p.squadStatus==='out');
  const possible=unplayed.filter(p=>p.placeholderReason && !certain.includes(p));
  // When two players need the same reserve, settle confirmed absences first.
  for(const out of [...certain,...possible]) {
    const index=unused.findIndex(p=>p.position===out.position);
    if(index<0)continue;
    const [sub]=unused.splice(index,1);
    const delta=sub.points-(out.points??0);
    const provisional=possible.includes(out);
    adjusted+=delta;
    if(!provisional)confirmed+=delta;
    changes.push({out:{id:out.id,name:out.name},sub:{id:sub.id,name:sub.name},provisional});
  }
  const officialOnly=![base,confirmed,adjusted].includes(team.score);
  return {...team,adjusted:officialOnly?team.score:adjusted,changes:officialOnly?[]:changes,officialOnly};
}

export function appearances(responses,period,timeframe='BY_PERIOD') {
  const result=new Map();
  for(const response of responses) {
    const data=response.data;
    const selection=data?.displayedSelections;
    if(selection?.displayedPeriod!==period || selection.displayedSeasonOrProjection?.timeframeTypeCode!==timeframe ||
       (timeframe==='YEAR_TO_DATE' && selection.displayedSeasonOrProjection.code!=='SEASON_926_YEAR_TO_DATE'))
      throw Error('Unexpected roster period');
    for(const table of data.tables) {
      const index=table.header.cells.findIndex(c=>c.shortName==='GP');
      if(index===-1)throw Error('Missing games played');
      for(const row of table.rows) {
        if(!row.scorer?.scorerId)continue;
        const value=row.cells[index]?.content;
        if(typeof value==='string' && /^\d+$/.test(value))result.set(row.scorer.scorerId,Number(value));
      }
    }
  }
  return result;
}

function clubSchedule(data, days) {
  const clubs=new Map(),fixtures=new Map();
  for(const role of Object.values(data.scorerMap))
    for(const team of Object.values(role))
      for(const group of Object.values(team))
        for(const {scorer} of group) if(scorer)clubs.set(scorer.scorerId,scorer.teamShortName);
  for(const day of [...days,data]) {
    for(const team of Object.values(day.statsPerTeam.allTeamsStats)) {
      for(const roster of Object.values(team)){
        for(const [id,fixture] of Object.entries(roster.gameStatusMap??{})){
          const club=clubs.get(id);
          const [,game,state]=String(fixture).split('|');
          if(!club||!game)continue;
          if(!fixtures.has(club))fixtures.set(club,new Map());
          const existing=fixtures.get(club).get(game);
          fixtures.get(club).set(game,{state,date:existing?.date??(day===data?null:day.date)});
        }
      }
    }
  }
  return fixtures;
}

export function readScores(data, period, updatedAt, rosterResponses, days, sheets=new Map(), schedule=clubSchedule(data,days), reasons=new Map(), games=appearances(rosterResponses,period)) {
  if (data?.displayedSelections?.period !== period || !Array.isArray(data.matchups) || !data.matchups.length)
    throw Error('Incomplete matchup response');
  const team = id => {
    const teamStats = data.statsPerTeam?.allTeamsStats?.[id];
    const score = teamStats?.ACTIVE?.totalFpts;
    const name = data.fantasyTeamInfo?.[id]?.name;
    if (!name || !Number.isFinite(score) || !data.scorerMap?.ACTIVE?.[id]) throw Error('Missing team total or lineup');
    function rows(role) {
      const entries = Object.values(data.scorerMap[role]?.[id] ?? {}).flat();
      const stats = teamStats[role];
      if (entries.length && !stats?.statsMap) throw Error('Missing player stats');
      return entries.map(({scorer,posId}) => {
        const pid = scorer.scorerId;
        const stat = stats.statsMap[pid];
        const fixtures=[...(schedule.get(scorer.teamShortName)?.values()??[])];
        const states=fixtures.map(f=>f.state);
        const remaining=fixtures.filter(f=>f.state!=='3');
        const evidence=remaining.map(f=>{
          if(!f.date || !['1','2'].includes(f.state) || fixtures.filter(other=>other.date===f.date).length!==1)return {};
          const key=f.date+'/'+scorer.teamShortName;
          const sheet=sheets.get(key)?.(scorer);
          return {sheet,reason:sheet?null:reasons.get(key+'/'+pid)};
        });
        const squadStatus=evidence.length && evidence.every(e=>e.sheet==='out')?'out':
          evidence.length===1?evidence[0].sheet??null:null;
        const finished=states.length ? states.every(s=>s==='3') : data.allEventsFinished===true;
        const phase=states.includes('2')?'playing':states.includes('1')?'upcoming':finished?'finished':'unknown';
        const points = stat?.object1 ?? null;
        if (points !== null && !Number.isFinite(points)) throw Error('Invalid player score');
        const gp=games.get(pid)??null;
        const canProject=role==='ACTIVE' && gp===0 && !points && data.allEventsFinished!==true &&
          evidence.length>0 && evidence.every(e=>e.sheet==='out'||e.reason);
        const placeholderReason=canProject?evidence.find(e=>e.reason)?.reason??null:null;
        return {id:pid,name:scorer.name,position:positions[posId] ?? scorer.posShortNames,
          club:scorer.teamShortName,points,games:gp,phase,squadStatus,placeholderReason,
          hasStartedFixture:states.some(s=>s==='2'||s==='3')||data.allEventsFinished===true};
      });
    }
    return applyBench({id,name,score,starters:rows('ACTIVE'),bench:rows('BENCH')});
  };
  return {period, updatedAt, complete:data.allEventsFinished===true,
    matchups:data.matchups.map(pair => {
      const [away,home] = pair.split('_');
      return {home:team(home),away:team(away)};
    })};
}

let calendar, calendarUntil=0;
const network = async (url, options={}) => {
  const response=await fetch(url,{...options,signal:AbortSignal.timeout(11000),
    headers:{'User-Agent':'Solladeildartidindi/1.0 (live fantasy scoreboard)',...options.headers}});
  if (!response.ok) throw Error('Score feed returned '+response.status);
  return response.json();
};

export function fetchStandings() {
  return network(ORIGIN+'/fxea/general/getStandings?leagueId='+LEAGUE);
}

async function rpc(msgs) {
  const result=await network(ORIGIN+'/fxpa/req?leagueId='+LEAGUE,
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({msgs})});
  if(!Array.isArray(result.responses)||result.responses.length!==msgs.length)throw Error('Incomplete Fantrax response');
  return result.responses;
}
const liveMessage=(period,extra={})=>({method:'getLiveScoringStats',data:{leagueId:LEAGUE,newView:'true',
  viewType:'2',period:String(period),playerViewType:'2',sppId:'-1',...extra}});

let fixtureCache;
async function weekFixtures(data,week,now) {
  if(fixtureCache?.week===week.number && now<fixtureCache.until)return fixtureCache.days;
  // Fantrax dates are local here. At a handover the same date may be in
  // both windows, so also check the scoring period Fantrax assigns to each day.
  const dates=data.dates.map(d=>d.object1).filter(d=>d>=week.startDate.slice(0,10)&&d<=week.endDate.slice(0,10));
  const responses=dates.length ? await rpc(dates.map(date=>liveMessage(week.number,{viewType:'1',date}))) : [];
  const days=responses.map((r,i)=>{
    if(r.data?.date!==dates[i])throw Error('Incomplete fixture calendar');
    return r.data;
  }).filter(d=>d.displayedSelections.period===week.number);
  fixtureCache={week:week.number,until:now+300000,days:days.map(d=>({date:d.date,statsPerTeam:{allTeamsStats:
    Object.fromEntries(Object.entries(d.statsPerTeam.allTeamsStats).map(([key,team])=>[key,Object.fromEntries(
      Object.entries(team).map(([role,roster])=>[role,{gameStatusMap:roster.gameStatusMap}]))]))}}))};
  return fixtureCache.days;
}

function rosterMessages(teams,period,timeframe) {
  return teams.map(teamId=>({method:'getTeamRosterInfo',data:{
    leagueId:LEAGUE,teamId,period:String(period),view:'STATS',statsType:'1',
    seasonOrProjection:'SEASON_926_'+timeframe,timeframeTypeCode:timeframe,
    ...(timeframe==='BY_PERIOD'?{scoringPeriod:String(period)}:{})
  }}));
}

let seasonCache;
async function seasonAppearances(teams,period,now) {
  if(seasonCache?.period===period && now<seasonCache.until)return seasonCache.games;
  const responses=await rpc(rosterMessages(teams,period,'YEAR_TO_DATE'));
  const games=appearances(responses,period,'YEAR_TO_DATE');
  seasonCache={period,until:now+300000,games};
  return games;
}

async function leagueCalendar(now) {
  if(!calendar || now>=calendarUntil) {
    const info=await network(ORIGIN+'/fxea/general/getLeagueInfo?leagueId='+LEAGUE);
    if(!info.scoringPeriods?.length||!info.teamInfo)throw Error('Missing league calendar');
    calendar={periods:info.scoringPeriods,teams:Object.keys(info.teamInfo),teamInfo:info.teamInfo};
    calendarUntil=now+6*60*60*1000;
  }
  return calendar;
}

export function parseLineups(responses,teamInfo,week,updatedAt) {
  const teams={},seen=new Set();
  const ids=Object.keys(teamInfo);
  if(!Number.isInteger(week)||week<1||responses.length!==ids.length||!ids.length)
    throw Error('Incomplete roster batch');
  for(const [i,response] of responses.entries()) {
    const data=response.data,sel=data?.displayedSelections;
    if(sel?.displayedPeriod!==week||sel.displayedFantasyTeamId!==ids[i]||
      sel.displayedSeasonOrProjection?.code!=='SEASON_926_YEAR_TO_DATE'||!data.tables?.length)
      throw Error('Unexpected lineup response');
    const squad=[];
    for(const table of data.tables) {
      const idx=table.header.cells.findIndex(c=>c.shortName==='FPts');
      if(idx<0||!Array.isArray(table.rows))throw Error('Missing season points');
      for(const row of table.rows) {
        const p=row.scorer;
        if(!p)continue; // vacant slots
        const position=positions[row.posId]??p.posShortNames;
        if(!p.scorerId||!p.name||seen.has(p.scorerId)||!['1','2'].includes(row.statusId)||
          !['G','D','M','F'].includes(position))throw Error('Invalid roster entry');
        seen.add(p.scorerId);
        const cell=row.cells[idx]?.content;
        const points=cell==null||['','-','–','—'].includes(cell)?null:Number(cell);
        if(points!==null&&!Number.isFinite(points))throw Error('Invalid season points');
        squad.push({id:p.scorerId,name:p.name,position,club:p.teamShortName??'',bench:row.statusId==='2',points});
      }
    }
    teams[teamInfo[ids[i]].name]=squad;
  }
  if(!seen.size)throw Error('Empty league rosters');
  return {week,updatedAt,teams};
}

export async function fetchLineups(now=Date.now()) {
  const league=await leagueCalendar(now);
  // Individual teams can default to the following round before this gameweek ends.
  const week=currentPeriod(league.periods,now);
  const responses=await rpc(rosterMessages(league.teams,week,'YEAR_TO_DATE'));
  return parseLineups(responses,league.teamInfo,week,new Date(now).toISOString());
}

export async function fetchScores(now=Date.now()) {
  await leagueCalendar(now);
  const period=currentPeriod(calendar.periods,now);
  const [live,rosters,seasonGames]=await Promise.all([
    rpc([liveMessage(period)]),rpc(rosterMessages(calendar.teams,period,'BY_PERIOD')),
    seasonAppearances(calendar.teams,period,now).catch(()=>new Map())
  ]);
  const data=live[0].data;
  const days=await weekFixtures(data,calendar.periods.find(w=>w.number===period),now);
  const schedule=clubSchedule(data,days);
  const games=appearances(rosters,period);
  const candidates=Object.values(data.scorerMap.ACTIVE).flatMap(team=>Object.values(team).flat())
    .map(row=>row.scorer).filter(scorer=>games.get(scorer.scorerId)===0);
  const {sheets,reasons}=await fetchMatchday(schedule,now,network,candidates,seasonGames);
  return readScores(data,period,new Date(now).toISOString(),rosters,days,sheets,schedule,reasons,games);
}
