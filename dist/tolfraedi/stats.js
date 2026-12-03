const el = id => document.getElementById(id);
const fmt = new Intl.NumberFormat(['is-IS','de-DE'],{maximumFractionDigits:2});
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sum = values => values.reduce((a,b)=>a+b,0);
const windows = [2,4,10];

function ranking(players,end,length){
  const rows=players.map(([name,info,values],id)=>({name,info,id,points:sum(values.slice(end-length,end))}));
  rows.sort((a,b)=>b.points-a.points || a.name.localeCompare(b.name,'is'));
  rows.forEach((r,i)=>{r.rank=i && rows[i-1].points===r.points ? rows[i-1].rank : i+1;});
  return rows;
}
function movement(n){return n>0?'▲ '+n:n<0?'▼ '+(-n):'—';}
function renderPlayers(players,end,owners){
  const lists=new Map();
  for(const length of windows){
    const old=new Map(ranking(players,end-1,length).map(r=>[r.id,r.rank]));
    const current=ranking(players,end,length);
    current.forEach(r=>{r.delta=old.get(r.id)-r.rank;});
    lists.set(length,current);
  }
  function topList(rows,value){return '<ol>'+rows.map(r=>'<li><span>'+playerLabel(r.name, r.info.split(' - ').pop()).outerHTML+'</span><b>'+value(r)+'</b></li>').join('')+'</ol>';}
  el('leaders').innerHTML=[2,4].map(n=>{
    const list=lists.get(n);
    const jumps=list.filter(r=>r.rank<=100 && r.delta>0).sort((a,b)=>b.delta-a.delta || a.rank-b.rank);
    return '<div class="card"><h3>Síðustu '+n+' umferðir</h3><h4>Stigahæstir</h4>'+topList(list.slice(0,5),r=>fmt.format(r.points)+' stig')+'<h4>Mest á uppleið</h4>'+topList(jumps.slice(0,3),r=>movement(r.delta))+'</div>';
  }).join('');
  let selectedWindow=2;
  function select(n){
    selectedWindow=n;
    const data=lists.get(n).filter(r=>r.rank<=100);
    el('period').textContent='Listinn nær yfir '+(end-n+1)+'.–'+end+'. umferð. Til samanburðar er miðað við '+(end-n)+'.–'+(end-1)+'. umferð. Allir sem deila 100. sæti komast á listann.';
    el('rankings').innerHTML='<table><thead><tr><th>Sæti</th><th>Leikmaður</th><th>Leikstaða og enskt félag</th><th>Sölladeildarlið</th><th>Stig</th><th>Breyting</th></tr></thead><tbody>'+data.map(r=>'<tr><td>'+r.rank+'</td><th scope="row">'+playerLabel(r.name, r.info.split(' - ').pop()).outerHTML+'</th><td>'+esc(r.info)+'</td><td>'+(owners[r.name] ? fantasyTeamLabel(owners[r.name]).outerHTML : 'Á lausu')+'</td><td>'+fmt.format(r.points)+'</td><td class="'+(r.delta>0?'rise':'fall')+'">'+movement(r.delta)+'</td></tr>').join('')+'</tbody></table>';
    for(const b of el('controls').children)b.setAttribute('aria-pressed',String(+b.value===n));
  }
  for(const n of windows){const b=document.createElement('button');b.value=n;b.textContent=n+' umferðir';b.onclick=()=>select(n);el('controls').append(b);}
  select(selectedWindow);
  return nextOwners=>{owners=nextOwners;select(selectedWindow);};
}
function lineupDate(iso) {
  return new Date(iso).toISOString().slice(0,10).split('-').reverse().join('.');
}

function freshPitch(template,squad,snapshot) {
  const pitch=template.content.cloneNode(true);
  const model=pitch.querySelector('.lineup-player');
  function token(player) {
    const node=model.cloneNode(true);
    const {name,club,position,points}=player;
    const pointsText=points==null?'—':fmt.format(points);
    const detail=[name,club,points==null?'Stig óskráð':pointsText+' stig'].filter(Boolean).join(' · ');
    node.title=detail;
    const shirt=node.querySelector('.player-shirt');
    shirt.className='player-shirt kit-'+club+(position==='G'?' keeper':'');
    if(Object.hasOwn(clubNames,club))shirt.querySelector('img').src='/epl/'+club+'.png';
    else shirt.querySelector('img').remove();
    node.querySelector('.visually-hidden').textContent=detail;
    node.querySelector('.player-short').textContent=name.includes(' ')?name[0]+'. '+name.slice(name.indexOf(' ')+1):name;
    node.querySelector('.player-tag b').textContent=pointsText;
    return node;
  }
  const starters=squad.filter(p=>!p.bench);
  const positions=['G','D','M','F'];
  const groups=positions.map(pos=>starters.filter(p=>p.position===pos));
  pitch.querySelectorAll('.pitch-line').forEach((line,i)=>line.replaceChildren(...groups[i].map(token)));
  pitch.querySelector('.bench-row').replaceChildren(...squad.filter(p=>p.bench).map(token));
  const title=pitch.querySelector('figcaption span');
  title.replaceChildren(title.querySelector('b'),' · '+groups.slice(1).map(group=>group.length).join('–'));
  const time=pitch.querySelector('time');
  time.dateTime=snapshot.updatedAt;
  time.textContent=lineupDate(snapshot.updatedAt);
  pitch.querySelector('figcaption small').replaceChildren(snapshot.week+'. umferð · ',time);
  return pitch;
}

function renderTeams(weeks,players,owners,updateOwners){
  const names=Object.keys(weeks[0]).sort((a,b)=>a.localeCompare(b,'is'));
  const mean=weeks.map(w=>sum(Object.values(w))/names.length);
  const limit=Math.ceil(Math.max(...weeks.flatMap(Object.values))/25)*25;
  const templates = new Map([...document.querySelectorAll('template[data-team-pitch]')].map(t => [t.dataset.teamPitch,t]));
  const picker = el('club-picker');
  const narrow = window.matchMedia('(max-width: 640px)');
  let current = names.includes('Berandi') ? 'Berandi' : names[0];
  let latest=null;
  function drawChart(){
    const name=current, values=weeks.map(w=>w[name]);
    const width=narrow.matches ? 414 : 660;
    const right=width-14, left=39;
    const x=i=>left+(right-left)*i/Math.max(1,weeks.length-1), y=v=>227-191*v/limit;
    const points=arr=>arr.map((v,i)=>x(i)+','+y(v)).join(' ');
    let chart='';
    for(let t=0;t<=limit;t+=25)chart+='<path d="M39 '+y(t)+'H'+right+'" stroke="#c4cdd0"/><text x="33" y="'+(y(t)+5)+'" text-anchor="end">'+t+'</text>';
    weeks.forEach((_,i)=>{chart+='<text x="'+x(i)+'" y="246" text-anchor="middle">'+(i+1)+'</text>';});
    chart+='<polyline fill="none" stroke="#433f42" stroke-dasharray="8 6" stroke-width="3" points="'+points(mean)+'"/><polyline fill="none" stroke="var(--blue-dark)" stroke-width="4" points="'+points(values)+'"/>';
    values.forEach((v,i)=>chart+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="5" fill="var(--blue)" stroke="#123142" stroke-width="2"><title>'+esc(name)+' · '+(i+1)+'. umferð · '+fmt.format(v)+' stig</title></circle>');
    el('plot').innerHTML='<svg viewBox="0 0 '+width+' 270" role="img" aria-label="'+esc(name)+' · stig liðsins og meðalstig deildarinnar í hverri umferð"><g font-family="Source Sans 3, sans-serif" font-size="15">'+chart+'<text x="39" y="18">Stig</text><text x="'+right+'" y="266" text-anchor="end">Umferð</text></g></svg>';
  }
  function drawLineup() {
    const template=templates.get(current), squad=latest?.teams[current];
    const host=el('selected-pitch');
    if(template)host.replaceChildren(squad?freshPitch(template,squad,latest):template.content.cloneNode(true));
    else host.replaceChildren();
    const roster=squad??players.filter(([name])=>owners[name]===current).map(([name,info])=>{
      const [position,club]=info.split(' - ');
      return {name,position,club};
    });
    const rows=roster.map(p=>{
      const row=document.createElement('tr');
      row.insertCell().append(playerLabel(p.name,p.club));
      row.insertCell().textContent=[p.position,p.club].filter(Boolean).join(' - ');
      return row;
    });
    el('roster').replaceChildren(...rows);
  }
  let loading=false;
  const refresh=el('refresh-lineup'), status=el('lineup-status');
  function showRefreshStatus(failed) {
    const time=latest?lineupDate(latest.updatedAt)+' kl. '+new Date(latest.updatedAt).toISOString().slice(11,16):'';
    if(failed)status.textContent='Ekki tókst að uppfæra. '+(time?'Síðast uppfært '+time+'.':'Síðasta vistaða uppstillingin er sýnd.');
    else status.textContent='Síðast uppfært '+time+'.';
  }
  async function refreshLineups(force=false) {
    if(loading)return;
    loading=refresh.disabled=true;
    status.textContent='Sæki uppstillingar…';
    try {
      const url='/api/uppstillingar'+(force?'?refresh=1':'');
      const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(30000)});
      if(!response.ok)throw Error('Lineups unavailable');
      const value=await response.json();
      if(!Number.isInteger(value.week)||!Number.isFinite(Date.parse(value.updatedAt))||
        !names.every(n=>Array.isArray(value.teams?.[n])))throw Error('Incomplete lineups');
      if(!latest||value.updatedAt>=latest.updatedAt) {
        latest=value;
        drawLineup();
        updateOwners(Object.fromEntries(Object.entries(value.teams).flatMap(([name,roster])=>roster.map(p=>[p.name,name]))));
      }
      showRefreshStatus(value.stale===true);
    } catch {showRefreshStatus(true);}
    finally {loading=refresh.disabled=false;}
  }
  refresh.addEventListener('click',()=>refreshLineups(true));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshLineups();});
  setInterval(()=>{if(!document.hidden)refreshLineups();},300000);
  function selectTeam(name) {
    current=name;
    const label = fantasyTeamLabel(name);
    const profile = document.createElement('a');
    profile.href = fantasyTeamPaths[name];
    profile.append(label);
    el('club-title').replaceChildren(profile);
    el('teamKey').textContent = name;
    drawLineup();
    const scores = weeks.map(w => w[name]);
    const best = Math.max(...scores);
    const metrics = [['Síðasta umferð', scores.at(-1)], ['Meðalstig í umferð', sum(scores)/scores.length], ['Flest stig í umferð', best]];
    el('team-summary').innerHTML = metrics.map(([title,value]) => '<div><dt>'+title+'</dt><dd>'+fmt.format(value)+'</dd></div>').join('');
    for (const button of picker.children) button.setAttribute('aria-pressed',String(button.value===name));
    drawChart();
  }
  for (const name of names) {
    const button=document.createElement('button');
    button.type='button';
    button.value=name;
    button.append(fantasyTeamLabel(name));
    button.addEventListener('click', () => selectTeam(name));
    picker.append(button);
  }
  narrow.addEventListener('change',drawChart);
  selectTeam(current);
  refreshLineups();
  const allplay=names.map(name=>{
    const points=weeks.map(week=>names.filter(n=>n!==name).reduce((total,n)=>
      total+(week[name]>week[n]?3:Number(week[name]===week[n])),0));
    return {name,total:sum(points),last:points.at(-1)};
  }).sort((a,b)=>b.total-a.total || a.name.localeCompare(b.name,'is'));
  let rank=0;
  el('allplay-table').innerHTML='<table><thead><tr><th>Sæti</th><th>Lið</th><th>Síðasta umferð</th><th>Allramótsstig</th></tr></thead><tbody>'+allplay.map((r,i)=>{
    if(!i || r.total!==allplay[i-1].total)rank=i+1;
    return '<tr><td>'+rank+'</td><th scope="row">'+fantasyTeamLabel(r.name).outerHTML+'</th><td>'+fmt.format(r.last/(names.length-1))+'</td><td>'+fmt.format(r.total/(names.length-1))+'</td></tr>';
  }).join('')+'</tbody></table>';
  el('scores').innerHTML='<table><thead><tr><th>Lið / umferð</th>'+weeks.map((_,i)=>'<th>'+(i+1)+'</th>').join('')+'</tr></thead><tbody>'+names.map(n=>'<tr><th>'+fantasyTeamLabel(n).outerHTML+'</th>'+weeks.map(w=>'<td>'+fmt.format(w[n])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
fetch('gogn.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{
  const updateOwners=renderPlayers(d.players,d.teams.length,d.owners);
  renderTeams(d.teams,d.players,d.owners,updateOwners);
  el('status').textContent='2026–27 · Að lokinni '+d.teams.length+'. umferð · '+d.players.length+(d.players.length%10===1 && d.players.length%100!==11 ? ' leikmaður' : ' leikmenn');
}).catch(()=>{el('status').textContent='Ekki tókst að sækja tölurnar. Prófaðu að endurhlaða síðuna.';});
