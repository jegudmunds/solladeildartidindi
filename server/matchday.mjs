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
    opta:String(t.code),names:new Map(),players:new Set()}]));
  for(const player of data.elements) {
    const team=clubs.get(player.team);
    if(!team || !player.opta_code?.match(/^p\d+$/)) continue;
    const id=player.opta_code.slice(1);
    team.players.add(id);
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
  const named=new Map();
  for(const p of side.players) {
    if(!p.id || !['Goalkeeper','Defender','Midfielder','Forward','Substitute'].includes(p.position))return null;
    named.set(String(p.id),p.position==='Substitute'?'bench':'starting');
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
    if(!id)return null;
    return named.get(id)??(complete?'out':null);
  };
}

let directoryCache,fixtureCachePL;
const sheetCache=new Map();

export async function fetchMatchday(schedule,now,network) {
  const needed=new Set();
  for(const [club,fixtures] of schedule) {
    for(const {date,state} of fixtures.values()) {
      if(date && (state==='1'||state==='2'))needed.add(date+'/'+club);
    }
  }
  if(!needed.size)return new Map();
  const [clubs,fixtures]=await Promise.all([
    directoryCache && now<directoryCache.until ? directoryCache.value :
      network(fpl+'/bootstrap-static/').then(data=>{
        const value=playerDirectory(data);
        directoryCache={value,until:now+3600000};return value;
      }),
    fixtureCachePL && now<fixtureCachePL.until ? fixtureCachePL.value :
      network(fpl+'/fixtures/').then(data=>{
        const value=data.map(({code,kickoff_time,team_h,team_a})=>({code,kickoff_time,team_h,team_a}));
        fixtureCachePL={value,until:now+300000};return value;
      })
  ]);
  const byDay=new Map();
  for(const [code,entry] of sheetCache)if(now>=entry.until)sheetCache.delete(code);
  const relevant=fixtures.filter(f=>f.kickoff_time && Date.parse(f.kickoff_time)<=now+2*3600000 &&
    [f.team_h,f.team_a].some(id=>needed.has(f.kickoff_time.slice(0,10)+'/'+clubs.get(id)?.club)));
  await Promise.all(relevant.map(async f=>{
    let sheet=sheetCache.get(f.code)?.value;
    if(!sheet) {
      sheet=await network(lineups+'/'+f.code+'/lineups');
      sheetCache.set(f.code,{value:sheet,until:now+25000});
    }
    for(const [teamId,side] of [[f.team_h,sheet.home_team],[f.team_a,sheet.away_team]]) {
      const team=clubs.get(teamId);
      if(!team)continue;
      const key=f.kickoff_time.slice(0,10)+'/'+team.club;
      byDay.set(key,byDay.has(key)?null:teamSheet(side,team));
    }
  }));
  return byDay;
}
