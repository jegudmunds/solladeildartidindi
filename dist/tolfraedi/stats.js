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
  function select(n){
    const data=lists.get(n).filter(r=>r.rank<=100);
    el('period').textContent='Listinn nær yfir '+(end-n+1)+'.–'+end+'. umferð. Til samanburðar er miðað við '+(end-n)+'.–'+(end-1)+'. umferð. Allir sem deila 100. sæti komast á listann.';
    el('rankings').innerHTML='<table><thead><tr><th>Sæti</th><th>Leikmaður</th><th>Leikstaða og enskt félag</th><th>Sölladeildarlið</th><th>Stig</th><th>Breyting</th></tr></thead><tbody>'+data.map(r=>'<tr><td>'+r.rank+'</td><th scope="row">'+playerLabel(r.name, r.info.split(' - ').pop()).outerHTML+'</th><td>'+esc(r.info)+'</td><td>'+(owners[r.name] ? fantasyTeamLabel(owners[r.name]).outerHTML : 'Á lausu')+'</td><td>'+fmt.format(r.points)+'</td><td class="'+(r.delta>0?'rise':'fall')+'">'+movement(r.delta)+'</td></tr>').join('')+'</tbody></table>';
    for(const b of el('controls').children)b.setAttribute('aria-pressed',String(+b.value===n));
  }
  for(const n of windows){const b=document.createElement('button');b.value=n;b.textContent=n+' umferðir';b.onclick=()=>select(n);el('controls').append(b);}
  select(2);
}
function renderTeams(weeks, players, owners){
  const names=Object.keys(weeks[0]).sort((a,b)=>a.localeCompare(b,'is'));
  const mean=weeks.map(w=>sum(Object.values(w))/names.length);
  const limit=Math.ceil(Math.max(...weeks.flatMap(Object.values))/25)*25;
  const templates = new Map([...document.querySelectorAll('template[data-team-pitch]')].map(t => [t.dataset.teamPitch,t]));
  const picker = el('club-picker');
  const narrow = window.matchMedia('(max-width: 640px)');
  let current = names.includes('Berandi') ? 'Berandi' : names[0];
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
  function selectTeam(name) {
    current=name;
    const label = fantasyTeamLabel(name);
    const profile = document.createElement('a');
    profile.href = fantasyTeamPaths[name];
    profile.append(label);
    el('club-title').replaceChildren(profile);
    el('teamKey').textContent = name;
    const template = templates.get(name);
    el('selected-pitch').replaceChildren(...(template ? [template.content.cloneNode(true)] : []));
    const scores = weeks.map(w => w[name]);
    const best = Math.max(...scores);
    const metrics = [['Síðasta umferð', scores.at(-1)], ['Meðalstig í umferð', sum(scores)/scores.length], ['Flest stig í umferð', best]];
    el('team-summary').innerHTML = metrics.map(([title,value]) => '<div><dt>'+title+'</dt><dd>'+fmt.format(value)+'</dd></div>').join('');
    const rows = players.filter(([player]) => owners[player]===name).map(([player,info]) => {
      const row=document.createElement('tr');
      row.insertCell().append(playerLabel(player,info.split(' - ').pop()));
      row.insertCell().textContent=info;
      return row;
    });
    el('roster').replaceChildren(...rows);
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
  renderTeams(d.teams,d.players,d.owners);renderPlayers(d.players,d.teams.length,d.owners);
  el('status').textContent='2026–27 · Að lokinni '+d.teams.length+'. umferð · '+d.players.length+(d.players.length%10===1 && d.players.length%100!==11 ? ' leikmaður' : ' leikmenn');
}).catch(()=>{el('status').textContent='Ekki tókst að sækja tölurnar. Prófaðu að endurhlaða síðuna.';});
