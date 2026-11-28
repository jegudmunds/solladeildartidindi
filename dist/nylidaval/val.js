const field = id => document.getElementById(id);
const draftPoints = new Intl.NumberFormat('is-IS', {maximumFractionDigits:2});
const draftDifference = new Intl.NumberFormat('is-IS', {maximumFractionDigits:1,signDisplay:'exceptZero'});
const seasonSelector = field('season');
const lookup = field('oll-draft');

// Preserve links shared when both pages lived at the draft root.
if (!seasonSelector && ['#draftmat', '#leikstodur', '#seint'].includes(location.hash)) {
  location.replace('/nylidaval/saga/' + location.hash);
}

for (const cell of document.querySelectorAll('tbody tr td:first-child')) {
  const name = cell.textContent.trim();
  if (Array.from(field('team').options).some(option => option.value === name)) {
    cell.replaceChildren(fantasyTeamLabel(name));
  }
}

function renderDraftTeams(picks) {
  const teams = new Map();
  for (const p of picks) {
    if (!teams.has(p.team)) teams.set(p.team, []);
    teams.get(p.team).push(p);
  }
  const summary = [];
  for (const [name, group] of teams) {
    const scored = group.filter(p => p.surplus != null);
    if (!scored.length) continue;
    const first = group.reduce((a,b) => a.pick < b.pick ? a : b);
    const best = scored.reduce((a,b) => a.surplus >= b.surplus ? a : b);
    const average = scored.reduce((sum,p) => sum + p.surplus, 0) / scored.length;
    summary.push({name, first, best, average});
  }
  summary.sort((a,b) => b.average - a.average);
  for (const {name, first, best, average} of summary) {
    const row = field('draft-teams').insertRow();
    row.insertCell().append(fantasyTeamLabel(name));
    row.insertCell().append(playerLabel(first.player, first.club));
    row.insertCell().append(playerLabel(best.player, best.club));
    row.insertCell().textContent = best.pick;
    row.insertCell().textContent = draftDifference.format(average);
  }
}

fetch('/nylidaval/gogn.json').then(r => {
  if (!r.ok) throw Error();
  return r.json();
}).then(rows => {
  function render() {
    const season = Number(seasonSelector ? seasonSelector.value : lookup.dataset.season);
    const team = field('team').value;
    const q = field('query').value.trim().toLocaleLowerCase('is');
    const picks = rows.filter(r => r.year === season && (!team || r.team === team) && r.player.toLocaleLowerCase('is').includes(q));
    field('picks').replaceChildren(...picks.map(r => {
      const row = document.createElement('tr');
      for (const value of [r.pick,r.round]) row.insertCell().textContent = value;
      row.insertCell().append(fantasyTeamLabel(r.team));
      row.insertCell().append(playerLabel(r.player,r.club));
      for (const value of [r.pos,r.club,r.points == null ? '—' : draftPoints.format(r.points),
                           r.finish ?? '—',r.surplus == null ? '—' : draftDifference.format(r.surplus)]) row.insertCell().textContent = value;
      return row;
    }));
    field('count').textContent = 'Fjöldi leikmanna í leitinni: ' + picks.length;
  }
  for (const control of [seasonSelector,field('team'),field('query')]) {
    if (control) control.addEventListener('input',render);
  }
  if (field('draft-teams')) renderDraftTeams(rows.filter(p => p.year === Number(lookup.dataset.season)));
  render();
}).catch(() => { field('count').textContent = 'Ekki tókst að sækja niðurstöður draftsins.'; });
