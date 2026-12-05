// Fantrax supplies fantasy positions and points. The Premier League's two feeds
// share Opta player and fixture IDs, including for players who never enter play.
const fpl = 'https://fantasy.premierleague.com/api';
const lineups = 'https://sdp-prem-prod.premier-league-prod.pulselive.com/api/v3/matches';
const clubCodes = {BRE:'BRF', NFO:'NOT'};

function normalized(value='') {
  return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
    .replaceAll('ø','o').replaceAll('ß','ss').replaceAll('đ','dj').replaceAll('ð','d')
    .replace(/[^a-z0-9]+/g,' ').trim();
}

// Players listed under different given names in the two directories.
// Both the Fantrax ID and current club must agree before using an Opta ID.
const alternateNames = new Map([
  ['06xza','560262'], // Eli Kroupi / Junior Kroupi
  ['06jh3','577725'], // Joshua King / Josh King
  ['05nns','223827'], // Danny Ballard / Daniel Ballard
  ['0477b','169432'], // Oliver McBurnie / Oli McBurnie
]);

export function playerDirectory(data) {
  const clubs=new Map(data.teams.map(t=>[t.id,{club:clubCodes[t.short_name]??t.short_name,
    opta:String(t.code),names:new Map(),players:new Map()}]));
  for(const player of data.elements) {
    const team=clubs.get(player.team);
    if(!team || !player.opta_code?.match(/^p\d+$/)) continue;
    const id=player.opta_code.slice(1);
    team.players.set(id,player);
    const first=player.first_name, last=player.second_name;
    const names=[first+' '+last,last+' '+first,player.known_name,player.web_name,
      first+' '+player.web_name,first+' '+last.split(' ')[0]];
    for(const name of names.filter(Boolean)) {
      const key=normalized(name);
      if(!team.names.has(key))team.names.set(key,new Set());
      team.names.get(key).add(id);
    }
  }
  return clubs;
}

function playerId(scorer,team) {
  const ids=new Set();
  for(const name of [scorer.name,scorer.urlName].filter(Boolean)) {
    for(const id of team.names.get(normalized(name))??[])ids.add(id);
  }
  if(ids.size===1)return [...ids][0];
  const id=alternateNames.get(scorer.scorerId);
  return team.players.has(id)?id:null;
}

export function teamSheet(side,team) {
  if(String(side?.teamId)!==team.opta || !side.formation || !Array.isArray(side.players))return null;
  const named=new Map(),sheetNames=new Map();
  for(const p of side.players) {
    if(!p.id || !['Goalkeeper','Defender','Midfielder','Forward','Substitute'].includes(p.position))return null;
    const id=String(p.id);
    named.set(id,p.position==='Substitute'?'bench':'starting');
    if(p.firstName && p.lastName) {
      const name=normalized(p.firstName+' '+p.lastName);
      if(!sheetNames.has(name))sheetNames.set(name,new Set());
      sheetNames.get(name).add(id);
    }
  }
  // The formation lists every named substitute, including when a club names
  // fewer than nine. Check it against the published player list before
  // treating an omission as evidence.
  const {lineup,subs}=side.formation;
  if(!Array.isArray(lineup) || !Array.isArray(subs))return null;
  const starters=lineup.flat().map(String), bench=subs.map(String);
  const listed=new Set([...starters,...bench]);
  const complete=starters.length===11 && bench.length>0 && bench.length<=9 &&
    listed.size===11+bench.length && listed.size===named.size && named.size===side.players.length &&
    starters.every(id=>named.get(id)==='starting') && bench.every(id=>named.get(id)==='bench');
  return scorer=>{
    const id=playerId(scorer,team);
    if(!id) {
      // Academy players can appear on an official team sheet before FPL lists them.
      const names=[scorer.name,scorer.urlName].filter(Boolean).map(normalized);
      if(names.some(name=>team.names.has(name)))return null; // unresolved directory names are ambiguous
      const ids=new Set(names.flatMap(name=>[...(sheetNames.get(name)??[])]));
      return ids.size===1?named.get([...ids][0]):null;
    }
    return named.get(id)??(complete?'out':null);
  };
}

// Season totals can follow a player after a Premier League transfer. When the
// club changed during the season, attribute his minutes using each fixture.
export function zeroMinutesAtClub(history, fixturesById, teamId, seasonMinutes) {
  if (!Array.isArray(history) || !Number.isInteger(seasonMinutes) || seasonMinutes<=0) return false;
  let accounted=0;
  const seen=new Set();
  for (const row of history) {
    if (!Number.isInteger(row.minutes) || row.minutes<0 || seen.has(row.fixture)) return false;
    seen.add(row.fixture);
    if (!row.minutes) continue;
    const fixture=fixturesById.get(row.fixture);
    if (!fixture || typeof row.was_home!=='boolean') return false;
    const club=row.was_home?fixture.team_h:fixture.team_a;
    const opponent=row.was_home?fixture.team_a:fixture.team_h;
    if (row.opponent_team!==opponent || club===teamId) return false;
    accounted+=row.minutes;
  }
  return accounted===seasonMinutes;
}

const historyCache=new Map();
async function neverPlayed(player,teamId,seasonStart,fixturesById,now,network) {
  if (!Number.isInteger(player.minutes) || player.minutes<0) return false;
  if (player.minutes===0) return true;
  const key=player.id;
  const stamp=[seasonStart,teamId,player.minutes].join('/');
  const cached=historyCache.get(key);
  if (cached?.stamp===stamp && now<cached.until) return cached.value;
  const value=await network(fpl+'/element-summary/'+player.id+'/')
    .then(data=>zeroMinutesAtClub(data.history,fixturesById,teamId,player.minutes))
    .catch(()=>false);
  historyCache.set(key,{value,stamp,until:now+300000});
  return value;
}

let directoryCache,fixtureCachePL;
const sheetCache=new Map();

export async function fetchMatchday(schedule,now,network,candidates=[],seasonGames=new Map()) {
  const needed=new Set();
  for(const [club,fixtures] of schedule) {
    for(const {date,state} of fixtures.values()) {
      if(date && (state==='1'||state==='2'))needed.add(date+'/'+club);
    }
  }
  const sheets=new Map(), reasons=new Map();
  if(!needed.size)return {sheets,reasons};
  const [directory,fixtureInfo]=await Promise.all([
    directoryCache && now<directoryCache.until ? directoryCache.value :
      network(fpl+'/bootstrap-static/').then(data=>{
        const value={clubs:playerDirectory(data),events:data.events??[]};
        directoryCache={value,until:now+300000};return value;
      }).catch(()=>null),
    fixtureCachePL && now<fixtureCachePL.until ? fixtureCachePL.value :
      network(fpl+'/fixtures/').then(data=>{
        // Positive performance points in a completed match establish that the
        // player featured for that side. Use individual histories for the rest.
        const appeared=new Set();
        const matches=data.map(({id,code,kickoff_time,team_h,team_a,event,finished,stats})=>{
          const bps=finished && stats?.find(s=>s.identifier==='bps');
          if (bps) for (const [team,rows] of [[team_h,bps.h],[team_a,bps.a]]) {
            for (const row of rows??[]) if (row.value>0) appeared.add(team+'/'+row.element);
          }
          return {id,code,kickoff_time,team_h,team_a,event,finished};
        });
        const value={matches,appeared};
        fixtureCachePL={value,until:now+300000};return value;
      }).catch(()=>null)
  ]);
  if (!directory || !fixtureInfo) return {sheets,reasons};
  const {clubs,events}=directory;
  const {matches:fixtures,appeared}=fixtureInfo;
  const fixturesById=new Map(fixtures.map(f=>[f.id,f]));
  const dates=fixtures.map(f=>f.kickoff_time).filter(Boolean).sort();
  const seasonStart=dates[0]?.slice(0,10);
  const played=new Set(fixtures.filter(f=>f.finished && Date.parse(f.kickoff_time)<=now).flatMap(f=>[f.team_h,f.team_a]));
  const relevant=fixtures.filter(f=>f.kickoff_time &&
    [f.team_h,f.team_a].some(id=>needed.has(f.kickoff_time.slice(0,10)+'/'+clubs.get(id)?.club)));
  const currentCodes=new Set(relevant.map(f=>f.code));
  for(const code of sheetCache.keys())if(!currentCodes.has(code))sheetCache.delete(code);
  const dated=new Map();
  await Promise.all(relevant.map(async f=>{
    const cached=sheetCache.get(f.code);
    let sheet=cached?.value;
    if((!cached || now>=cached.until) && Date.parse(f.kickoff_time)<=now+2*3600000) {
      // Sheets may not be published yet. Keep scores and other evidence usable.
      sheet=await network(lineups+'/'+f.code+'/lineups').catch(()=>cached?.value);
      sheetCache.set(f.code,{value:sheet,until:now+25000});
    }
    for(const [teamId,side] of [[f.team_h,sheet?.home_team],[f.team_a,sheet?.away_team]]) {
      const team=clubs.get(teamId);
      if(!team)continue;
      const key=f.kickoff_time.slice(0,10)+'/'+team.club;
      dated.set(key,dated.has(key)?null:{f,teamId,team});
      sheets.set(key,sheets.has(key)?null:teamSheet(side,team));
    }
  }));
  await Promise.all(candidates.map(async scorer=>{
    const club=scorer.teamShortName;
    const remaining=[...(schedule.get(club)?.values()??[])].filter(f=>f.state!=='3');
    for(const {date,state} of remaining) {
      const key=date+'/'+club;
      const match=dated.get(key);
      if (!match || !['1','2'].includes(state) || sheets.get(key)?.(scorer)) continue;
      const {f,teamId,team}=match;
      const player=team.players.get(playerId(scorer,team));
      const event=events.find(e=>e.id===f.event);
      const chance=event?.is_current?player?.chance_of_playing_this_round:
        event?.is_next?player?.chance_of_playing_next_round:null;
      // The Fantrax icon explicitly covers the next match only. During a
      // double gameweek it cannot rule the player out of both fixtures.
      const nextMatch=remaining.length===1 && state==='1' && Date.parse(f.kickoff_time)>now;
      const icons=scorer.icons??[];
      const fantraxOut=nextMatch && icons.some(i=>String(i.typeId)==='30' && /\bout for (?:the )?next game\b/i.test(i.tooltip));
      const lateTest=nextMatch && icons.some(i=>String(i.typeId)==='1' && /\b(?:late fitness test|game-time decision)\b/i.test(i.tooltip));

      const firstInRound=!remaining.some(other=>other.date && other.date<date &&
        dated.get(other.date+'/'+club)?.f.event===f.event);
      let reason=null;
      if (fantraxOut || (firstInRound && player?.status==='i' && chance===0)) reason='injured';
      else if (lateTest && ['d','i'].includes(player?.status) && Number.isFinite(chance) && chance>=0 && chance<=50)
        reason='fitnessTest';
      else if (played.has(teamId) && !appeared.has(teamId+'/'+player?.id)) {
        // Fantrax tracks season appearances by scorer ID even for players outside FPL.
        const noMinutes=Number.isInteger(player?.minutes)
          ? await neverPlayed(player,teamId,seasonStart,fixturesById,now,network)
          : seasonGames.get(scorer.scorerId)===0;
        if(noMinutes)reason='noMinutes';
      }
      if (reason) reasons.set(key+'/'+scorer.scorerId,reason);
    }
  }));
  return {sheets,reasons};
}
