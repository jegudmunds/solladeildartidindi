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
    const note=element('small','Fantrax '+number(team.score)+' · bekkur '+(change>0?'+':'')+number(change),'bench-delta');
    row.append(note);
  }
  return row;
}
function roster(team){
  const section=element('section');
  section.append(element('h3',team.name,'roster-title'));
  const headings=[['Byrjunarlið',team.starters],['Varamenn',team.bench]];
  const swaps=new Map();
  for(const {out,sub,provisional} of team.changes) {
    const points=team.bench.find(player=>player.id===sub.id)?.points;
    swaps.set(out.id,{
      direction:'out',
      note:'Út · '+sub.name+(provisional?' kemur inn til bráðabirgða':' kemur inn')+(points==null?'':' með '+number(points)+' stig')
    });
    swaps.set(sub.id,{
      direction:'in',
      note:(provisional?'Inn til bráðabirgða fyrir ':'Inn fyrir ')+out.name
    });
  }
  if(team.officialOnly) section.append(element('p','Hér gildir skráð staða hjá Fantrax.'));
  for(const [name,players] of headings){
    section.append(element('h4',name,'roster-label'));
    const list=element('ul');
    for(const player of players){
      const line=element('li');
      const who=element('span',player.name);
      const swap=swaps.get(player.id);
      const omitted=player.games===0 && player.squadStatus==='out';
      const estimate=player.placeholderReason==='injured'?'Áætlað að hann leiki ekki vegna meiðsla':
        player.placeholderReason==='noMinutes'?'Hefur enn ekkert leikið með félaginu í deildinni í vetur':null;
      const state=estimate??(omitted?'Utan leikmannahóps':
        player.squadStatus==='bench' && player.games===0?'Á varamannabekk félagsins':
        player.squadStatus==='starting' && player.games===0?'Í byrjunarliði félagsins':
        player.phase==='upcoming'?'Leikur fram undan':
        player.games===0 && player.phase==='finished'?'Kom ekki við sögu':
        player.phase==='playing' && player.games===0?'Hefur ekki komið inn á':
        player.phase==='playing'?'Leikur í gangi':null);
      if(swap){
        line.classList.add('sub-'+swap.direction);
        who.append(element('small',(omitted||estimate) ? swap.note+' · '+state : swap.note));
      }else if(state){
        who.append(element('small',state));
      }
      line.append(element('span',player.position,'pos'),who,
        element('b',player.points==null?'–':number(player.points)));
      list.append(line);
    }
    section.append(list);
  }
  return section;
}
function draw(data){
  const host=get('matches');
  const open=new Set(Array.from(host.querySelectorAll('details[open]'),d=>d.dataset.pair));
  const focus=document.activeElement?.closest('details')?.dataset.pair;
  const fragment=document.createDocumentFragment();
  for(const pair of data.matchups){
    const card=element('article',null,'match-card');
    card.setAttribute('aria-label',pair.home.name+' gegn '+pair.away.name);
    for(const team of [pair.home,pair.away])card.append(teamScore(team));
    const details=element('details');details.dataset.pair=pair.home.id+'-'+pair.away.id;
    details.open=open.has(details.dataset.pair);
    const count=pair.home.changes.length+pair.away.changes.length;
    const summary=element('summary',count ? 'Uppstillingar · '+count+(count===1?' skipting':' skiptingar') : 'Sjá uppstillingar');
    details.append(summary,roster(pair.home),roster(pair.away));card.append(details);fragment.append(card);
  }
  host.replaceChildren(fragment);
  if(focus)Array.from(host.querySelectorAll('details')).find(d=>d.dataset.pair===focus)?.querySelector('summary').focus({preventScroll:true});
  get('round').textContent='Sölladeildin · '+data.period+'. umferð'+(data.complete?' · Leikjum lokið':'');
}
function remember(data){try{localStorage.setItem(CACHE,JSON.stringify(data));}catch{}}
function valid(data){return Array.isArray(data?.matchups)&&data.matchups.length>0&&Number.isFinite(Date.parse(data.updatedAt))&&data.matchups.every(m=>[m.home,m.away].every(t=>Number.isFinite(t?.adjusted)&&Array.isArray(t.changes)));}
async function loadJson(path){
  const response=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Samband náðist ekki');
  const data=await response.json();if(!valid(data))throw Error('Gögn vantar');return data;
}
function show(data,stale){
  if(!snapshot||data.updatedAt!==snapshot.updatedAt){draw(data);snapshot=data;}
  get('status').textContent='Síðast uppfært '+localTime(snapshot.updatedAt)+' að íslenskum tíma.';
  const note=get('notice');note.hidden=!stale;
  if(stale)note.textContent='Ekki tókst að sækja nýjustu stöðu. Hér sést síðasta staða sem tókst að sækja. Reynt verður aftur eftir 30 sekúndur.';
}
async function refresh(){
  if(loading)return;
  loading=true;get('refresh').disabled=true;
  try{
    const data=await loadJson('/api/stadan');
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
  }finally{loading=false;get('refresh').disabled=false;}
}
get('refresh').addEventListener('click',refresh);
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
  if(snapshot)get('notice').textContent='Sæki nýjustu stöðu hjá Fantrax…';
  await refresh();
}
initial();
