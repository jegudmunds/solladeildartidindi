import {matchMarkers,statusKinds} from './match-status.js';

const get=id=>document.getElementById(id);
const number=value=>String(Math.round(value*100)/100).replace('.',',').replace('-','−');
const months=['janúar','febrúar','mars','apríl','maí','júní','júlí','ágúst','september','október','nóvember','desember'];
function localTime(value){
  const time=new Date(value);
  return time.getUTCDate()+'. '+months[time.getUTCMonth()]+' kl. '+time.toISOString().slice(11,19);
}
const CACHE='solla-live-v2';
let snapshot, loading=false;
function element(tag,text,cls) {
  const node=document.createElement(tag);
  if(text!=null) node.textContent=text;
  if(cls) node.className=cls;
  return node;
}
function teamScore(team) {
  const row=element('div',null,'team-score');
  const label=fantasyTeamLabel(team.name);
  if(Object.hasOwn(fantasyTeamPaths,team.name)){
    const link=element('a');link.href=fantasyTeamPaths[team.name];link.append(label);row.append(link);
  } else row.append(label);
  row.append(element('strong',number(team.adjusted),'total'));
  if(team.changes.some(change=>change.provisional))row.append(element('small','Áætluð staða','bench-delta'));
  if(team.adjusted!==team.score && !team.officialOnly) {
    const change=team.adjusted-team.score;
    const note=element('small','byrjunarlið '+number(team.score)+' · bekkur '+(change>0?'+':'')+number(change),'bench-delta');
    row.append(note);
  }
  return row;
}
const positions={G:'Markverðir',D:'Varnarmenn',M:'Miðjumenn',F:'Framherjar'};
const teamSlug=team=>fantasyTeamPaths[team.name]?.split('/')[2]||team.id;
const pointLabel=p=>p.points==null?'Stig óskráð':number(p.points)+' stig';
const shortName=name=>name.includes(' ')?name[0]+'. '+name.slice(name.indexOf(' ')+1):name;

function availability(p) {
  if(p.placeholderReason==='injured')return 'Áætlað að hann leiki ekki vegna meiðsla.';
  if(p.placeholderReason==='fitnessTest')return 'Þátttaka er óviss vegna meiðsla. Í stigaspánni er gert ráð fyrir að hann missi af leiknum.';
  if(p.placeholderReason==='noMinutes')return 'Hefur enn ekkert leikið með félaginu í deildinni í vetur.';
  if(p.games===0) {
    if(p.squadStatus==='out')return 'Utan leikmannahóps.';
    if(p.squadStatus==='bench')return 'Á varamannabekk félagsins.';
    if(p.squadStatus==='starting')return 'Í byrjunarliði félagsins.';
    if(p.phase==='playing')return 'Hefur ekki komið við sögu í umferðinni.';
  }
  return '';
}

function playerState(p) {
  const details=matchMarkers(p).map(key=>statusKinds[key].detail);
  if(p.phase==='finished')details.unshift('Félagið hefur lokið leik í umferðinni.');
  details.push(availability(p));
  return details.filter(Boolean).join(' ');
}

function matchIcon(key) {
  const icon=element('span',statusKinds[key].symbol,'match-icon status-'+key);
  icon.setAttribute('aria-hidden','true');
  return icon;
}

function matchLegend(pair) {
  const legend=element('ul',null,'match-status-key');
  legend.setAttribute('aria-label','Skýringar á leiktáknum');
  const keys=new Set(['upcoming','playing','played','unused']);
  for(const team of [pair.home,pair.away]) {
    for(const player of [...team.starters,...team.bench]) {
      for(const key of matchMarkers(player))keys.add(key);
    }
  }
  for(const key of keys) {
    const entry=element('li');
    entry.append(matchIcon(key),statusKinds[key].label);
    legend.append(entry);
  }
  return legend;
}

function changeFor(team,p) {
  return team.changes.find(c=>c.out.id===p.id||c.sub.id===p.id);
}

function changeLabel(change,id) {
  if(!change)return '';
  const direction=change.out.id===id?'Út fyrir '+change.sub.name:'Inn fyrir '+change.out.name;
  return direction+(change.provisional?' · Áætluð skipting':'');
}

function arrow(incoming) {
  const badge=element('span',incoming?'↑':'↓','swap-arrow '+(incoming?'incoming':'outgoing'));
  badge.setAttribute('aria-hidden','true');
  return badge;
}

let inspected;
function showPlayer(team,p) {
  const dialog=get('player-info');
  inspected=p.id;
  get('player-name').textContent=p.name;
  get('player-meta').textContent=[team.name,p.position,p.club,pointLabel(p)].filter(Boolean).join(' · ');
  get('player-state').textContent=playerState(p);
  get('player-change').textContent=changeLabel(changeFor(team,p),p.id);
  if(!dialog.open)dialog.showModal();
}
get('player-info').addEventListener('close',()=>{
  const opener=document.getElementById('player-'+inspected);
  inspected=null;
  opener?.focus({preventScroll:true});
});

function playerToken(team,p) {
  const item=element('li',null,'lineup-player');
  const button=element('button',null,'pitch-player');
  button.type='button';
  button.id='player-'+p.id;
  button.setAttribute('aria-haspopup','dialog');
  const change=changeFor(team,p);
  const info=[p.name,p.position,p.club,pointLabel(p),playerState(p),changeLabel(change,p.id)].filter(Boolean).join(' · ');
  button.setAttribute('aria-label',info);
  button.title=info;
  button.addEventListener('click',()=>showPlayer(team,p));
  const shirt=element('span',null,'player-shirt kit-'+p.club+(p.position==='G'?' keeper':''));
  shirt.append(element('i',null,'shirt-body'));
  if(p.club) {
    const badge=element('img');badge.alt='';badge.src='/epl/'+encodeURIComponent(p.club)+'.png';
    badge.addEventListener('error',()=>badge.remove(),{once:true});
    shirt.append(badge);
  }
  const markers=matchMarkers(p);
  const marks=element('span',null,'shirt-status');
  for(const key of markers)marks.append(matchIcon(key));
  shirt.append(marks);
  button.dataset.matchStatus=markers[0];
  if(change) {
    const incoming=change.sub.id===p.id;
    button.classList.add(incoming?'sub-in':'sub-out');
    shirt.append(arrow(incoming));
  }
  const tag=element('span',null,'player-tag');
  tag.append(element('span',shortName(p.name),'player-short'),
    element('b',p.position+' · '+(p.points==null?'–':number(p.points))));
  button.append(shirt,tag);
  item.append(button);
  return item;
}

function teamBoard(team) {
  const section=element('section',null,'team-board');
  section.setAttribute('aria-label',team.name);
  section.append(teamScore(team));
  const field=element('div',null,'formation-field');
  const formation=['D','M','F'].map(pos=>team.starters.filter(p=>p.position===pos).length).join('–');
  const heading=element('h3','Byrjunarlið','unit-heading');
  heading.append(element('span',formation));
  section.append(heading,field);
  for(const [pos,label] of Object.entries(positions)) {
    const row=element('ul',null,'pitch-line');
    row.setAttribute('aria-label',label);
    row.append(...team.starters.filter(p=>p.position===pos).map(p=>playerToken(team,p)));
    field.append(row);
  }
  const unassigned=team.starters.filter(p=>!Object.hasOwn(positions,p.position));
  if(unassigned.length){
    const row=element('ul',null,'pitch-line');
    row.setAttribute('aria-label','Aðrir byrjunarliðsmenn');
    row.append(...unassigned.map(p=>playerToken(team,p)));field.append(row);
  }
  const bench=element('div',null,'live-bench');
  const reserves=element('ul',null,'bench-row');
  reserves.setAttribute('aria-label','Varamenn');
  const rank=p=>Object.keys(positions).indexOf(p.position);
  reserves.append(...[...team.bench].sort((a,b)=>rank(a)-rank(b)).map(p=>playerToken(team,p)));
  bench.append(element('h3','Varamannabekkur','unit-heading'),reserves);
  section.append(bench);
  if(team.changes.length) {
    const list=element('ul',null,'change-list');
    for(const change of team.changes) {
      const incoming=team.bench.find(p=>p.id===change.sub.id);
      const outgoing=team.starters.find(p=>p.id===change.out.id);
      const row=element('li');
      const out=element('span');out.append(arrow(false),'Út · '+change.out.name);
      const sub=element('span');sub.append(arrow(true),'Inn · '+change.sub.name+(incoming?.points==null?'':' · '+pointLabel(incoming)));
      row.append(out,sub);
      if(change.provisional)row.append(element('small','Áætluð skipting'+(outgoing?' · '+availability(outgoing):'')));
      list.append(row);
    }
    section.append(element('h3','Skiptingar','unit-heading'),list);
  }
  if(team.officialOnly)section.append(element('p','Hér gildir skráð staða leiksins.'));
  return section;
}

function draw(data) {
  const requested=location.hash.slice(1);
  const selected=data.matchups.find(({home,away})=>[teamSlug(home),teamSlug(away)].includes(requested))??data.matchups[0];
  const focusId=document.activeElement?.id;
  const controls=document.createDocumentFragment();
  for(const pair of data.matchups) {
    const link=element('a',null,'fixture-link');
    link.id='fixture-'+pair.home.id;
    link.href='#'+teamSlug(pair.home);
    if(pair===selected)link.setAttribute('aria-current','true');
    for(const t of [pair.home,pair.away]){
      const line=element('span',null,'fixture-team');
      line.append(fantasyTeamLabel(t.name),element('b',number(t.adjusted)));
      link.append(line);
    }
    controls.append(link);
  }
  get('fixtures').replaceChildren(controls);
  const match=element('article',null,'match-pitches');
  match.setAttribute('aria-label',selected.home.name+' gegn '+selected.away.name);
  for(const team of [selected.home,selected.away])match.append(teamBoard(team));
  get('matches').replaceChildren(matchLegend(selected),match);
  if(get('player-info').open) {
    const team=[selected.home,selected.away].find(t=>[...t.starters,...t.bench].some(p=>p.id===inspected));
    if(team)showPlayer(team,[...team.starters,...team.bench].find(p=>p.id===inspected));
    else get('player-info').close();
  }
  if(focusId && !get('player-info').open)document.getElementById(focusId)?.focus({preventScroll:true});
  get('round').textContent='Sölladeildin · '+data.period+'. umferð'+(data.complete?' · Leikjum lokið':'');
}
window.addEventListener('hashchange',()=>{if(snapshot)draw(snapshot);});
function remember(data){try{localStorage.setItem(CACHE,JSON.stringify(data));}catch{}}
function valid(data){return Array.isArray(data?.matchups)&&data.matchups.length>0&&Number.isFinite(Date.parse(data.updatedAt))&&data.matchups.every(m=>[m.home,m.away].every(t=>Number.isFinite(t?.adjusted)&&Array.isArray(t.changes)));}
async function loadJson(path,force=false){
  const headers=force?{'X-Solla-Refresh':'1'}:{};
  const response=await fetch(path,{cache:'no-store',headers,signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Samband náðist ekki');
  const data=await response.json();if(!valid(data))throw Error('Gögn vantar');return data;
}
function show(data,stale){
  if(!snapshot||data.updatedAt!==snapshot.updatedAt){draw(data);snapshot=data;}
  get('status').textContent='Síðast uppfært '+localTime(snapshot.updatedAt)+' að íslenskum tíma.';
  const note=get('notice');note.hidden=!stale;
  if(stale)note.textContent='Ekki tókst að sækja nýjustu stöðu. Hér sést síðasta staða sem tókst að sækja. Reynt verður aftur eftir 30 sekúndur.';
}
async function refresh(force=false){
  if(loading)return;
  loading=true;
  const button=get('refresh');
  button.disabled=true;
  button.textContent='Sæki stöðuna…';
  try{
    const data=await loadJson('/api/stadan',force);
    const stale=data.stale||Date.now()-Date.parse(data.updatedAt)>90000;
    if(snapshot && Date.parse(data.updatedAt)<Date.parse(snapshot.updatedAt)){show(snapshot,true);}
    else {show(data,stale);remember(data);}
  }catch{
    if(!snapshot){
      try{const saved=JSON.parse(localStorage.getItem(CACHE));if(valid(saved))snapshot=saved;}catch{}
      try{const seed=await loadJson('/beint/sidasta.json');if(!snapshot||seed.updatedAt>snapshot.updatedAt)snapshot=seed;}catch{}
      if(snapshot)draw(snapshot);
    }
    if(snapshot)show(snapshot,true);
    else get('status').textContent='Ekki tókst að sækja stöðuna. Reynt verður aftur eftir 30 sekúndur.';
  }finally{loading=false;button.disabled=false;button.textContent='Uppfæra núna';}
}
get('refresh').addEventListener('click',()=>refresh(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
setInterval(()=>{if(!document.hidden)refresh();},30000);
async function initial(){
  let saved;
  try{saved=JSON.parse(localStorage.getItem(CACHE));}catch{}
  if(valid(saved))show(saved,true);
  try{
    const seed=await loadJson('/beint/sidasta.json');
    if(!snapshot || seed.updatedAt>snapshot.updatedAt)show(seed,true);
  }catch{}
  if(snapshot)get('notice').textContent='Sæki nýjustu stöðu…';
  await refresh();
}
initial();
