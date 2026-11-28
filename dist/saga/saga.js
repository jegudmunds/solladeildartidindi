const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat(['is-IS','de-DE'],{maximumFractionDigits:2});
const label=y=>y+'–'+String(y+1).slice(2);
const games=r=>r.wins+r.draws+r.losses;
const metrics={
 points:['Deildarstig',r=>r.points],per:['Skoruð stig í leik',r=>r.scored/games(r)],
 win:['Sigurhlutfall (%)',r=>100*(r.wins+r.draws/2)/games(r)],against:['Stig á móti í leik',r=>r.against/games(r)],
 ppg:['Deildarstig í leik',r=>r.points/games(r)]
};
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function table(headers,rows){return '<table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';}
function option(id,text,value){$(id).add(new Option(text,value));}
function render(data){
 const years=[...new Set(data.map(r=>r.season))].sort(), people=[...new Set(data.map(r=>r.manager))].sort((a,b)=>a.localeCompare(b,'is'));
 years.slice().reverse().forEach(y=>option('year',label(y),y));option('year','Öll skráð tímabil','all');option('year','Tímabil með 38 leikjum','full');
 for(const id of ['sort','metric'])for(const [k,[text]] of Object.entries(metrics))option(id,text,k);
 for(const id of ['one','two'])people.forEach(m=>option(id,m,m));
 $('one').value='Folar Jóns';$('two').value='Berandi';$('metric').value='per';
 option('sort','Allramótsstig','allplay');
 function standings(){
  const year=$('year').value,aggregate=['full','all'].includes(year);
  const filtered=data.filter(r=>year==='all'||(year==='full'?games(r)===38:r.season===+year));
  let rows=filtered;
  if(aggregate){
   const totals=new Map();
   for(const r of filtered){if(!totals.has(r.manager))totals.set(r.manager,{manager:r.manager,team:0,allplay:0,wins:0,draws:0,losses:0,points:0,scored:0,against:0});
    const total=totals.get(r.manager);total.team++;total.allplay=total.allplay==null||r.allplay==null?null:total.allplay+r.allplay;for(const k of ['wins','draws','losses','points','scored','against'])total[k]+=r[k];}
   rows=[...totals.values()];
  }
  const byAll=$('sort').value==='allplay';
  const [title,val]=byAll?['Allramótsstig',r=>r.allplay??-1]:metrics[$('sort').value];
  rows.sort((a,b)=>val(b)-val(a)||a.manager.localeCompare(b.manager,'is'));
  $('note').textContent=year==='2026'?'Yfirstandandi tímabil · fyrstu ellefu umferðirnar eru skráðar.':year==='2025'?'Skráningu tímabilsins er ólokið. Hjá ellefu liðum eru 25 leikir skráðir en hjá einu liði eru þeir 28.':year==='all'?'Taflan nær yfir öll sjö tímabilin. Enn vantar úrslit úr hluta leikjanna á tímabilunum 2025–26 og 2026–27. Hlutföll miðast við skráða leiki.':year==='full'?'Frá 2020–21 til 2024–25 eru 38 leikir skráðir hjá hverju liði á hverju tímabili.':'Hvert lið á 38 skráða leiki.';
  let rank=0;
  $('stand').innerHTML=table(['Sæti','Lið',...(aggregate ? ['Tímabil'] : []),'Leikir','S–J–T','Deildarstig','Allramótsstig','Skoruð stig','Stig á móti',...(($('sort').value==='points'||byAll)?[]:[title])],rows.map((r,i)=>{if(!i||val(rows[i-1])!==val(r))rank=i+1;return [byAll&&r.allplay==null?'—':rank,...(aggregate ? [r.manager,r.team] : [r.team]),games(r),[r.wins,r.draws,r.losses].join('–'),r.points,r.allplay==null?'—':fmt.format(r.allplay),fmt.format(r.scored),fmt.format(r.against),...(($('sort').value==='points'||byAll)?[]:[fmt.format(val(r))])];}));
 }
 function compare(){
  const names=[...new Set([$('one').value,$('two').value])], [title,val]=metrics[$('metric').value];
  const lookup=(n,y)=>data.find(r=>r.manager===n&&r.season===y);
  const series=names.map(n=>years.map(y=>lookup(n,y))),values=series.flat().filter(Boolean).map(val);
  const ceiling=Math.max(1,Math.ceil(Math.max(...values)/4)*4),x=i=>58+i*106,y=v=>195-v/ceiling*164;
  let svg='';
  for(let i=0;i<=4;i++){let v=i*ceiling/4;svg+='<path d="M50 '+y(v)+'H706" stroke="#ccd6d8"/><text x="45" y="'+(y(v)+4)+'" text-anchor="end">'+fmt.format(v)+'</text>';}
  years.forEach((yr,i)=>svg+='<text x="'+x(i)+'" y="219" text-anchor="middle">'+label(yr)+'</text>');
  series.forEach((list,j)=>{let prev=null;list.forEach((r,i)=>{if(!r){prev=null;return;}const cy=y(val(r)),cx=x(i),color=j?'#32323b':'var(--blue-dark)';if(prev)svg+='<line x1="'+prev[0]+'" y1="'+prev[1]+'" x2="'+cx+'" y2="'+cy+'" stroke="'+color+'" stroke-width="3" '+(j?'stroke-dasharray="6 5"':'')+'/>';svg+='<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="'+(j?'var(--yellow)':'var(--blue)')+'" stroke="'+color+'"><title>'+esc(names[j])+' · '+label(r.season)+' · '+fmt.format(val(r))+'</title></circle>';prev=[cx,cy];});});
  $('lines').innerHTML='<svg role="img" aria-label="'+esc(title)+'" viewBox="0 0 750 235"><g font-family="Open Sans, sans-serif" font-size="14">'+svg+'</g></svg>';
  $('key').textContent=names.map((n,j)=>n+(j?' · gulir punktar, brotalína':' · bláir punktar, heil lína')).join('　|　');
  $('career').innerHTML=table(['Tímabil',...names.flatMap(n=>[n+' · lið',title])],years.map((yr,i)=>[label(yr),...series.flatMap(list=>list[i]?[list[i].team,fmt.format(val(list[i]))]:['—','—'])]));
 }
 for(const id of ['year','sort'])$(id).onchange=standings;
 for(const id of ['one','two','metric'])$(id).onchange=compare;
 standings();compare();
}
fetch('gogn.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(render).catch(()=>$('note').textContent='Ekki tókst að sækja tölur úr sögusafninu.');
