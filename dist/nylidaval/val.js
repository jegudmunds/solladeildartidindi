const field=id=>document.getElementById(id);
for (const cell of document.querySelectorAll('tbody tr td:first-child')) {
 const name = cell.textContent.trim();
 if (Array.from(field('team').options).some(option => option.value === name)) {
  cell.replaceChildren(fantasyTeamLabel(name));
 }
}
fetch('gogn.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(rows=>{
 function render(){
  const season=Number(field('season').value),team=field('team').value,q=field('query').value.trim().toLocaleLowerCase('is');
  const picks=rows.filter(r=>r.year===season && (!team||r.team===team) && r.player.toLocaleLowerCase('is').includes(q));
  field('picks').replaceChildren(...picks.map(r=>{
   const row=document.createElement('tr');
   for(const value of [r.pick,r.round])row.insertCell().textContent=value;
   row.insertCell().append(fantasyTeamLabel(r.team));
   row.insertCell().append(playerLabel(r.player, r.club));
   for(const value of [r.pos,r.club])row.insertCell().textContent=value;
   return row;
  }));
  field('count').textContent=picks.length+' val';
 }
 for(const id of ['season','team','query'])field(id).addEventListener('input',render);
 render();
}).catch(()=>field('count').textContent='Ekki tókst að sækja draftið.');
