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

const draftPlayerAliases = new Map([
  ['Francisco Evanilson de Lima Barbosa', 'Evanilson'],
  ['Bruno Miguel Borges Fernandes', 'Bruno Fernandes'],
  ['Joao Pedro Junqueira de Jesus', 'João Pedro']
]);

function summaryPlayer(pick) {
  const full = pick.player;
  const limit = 22;
  let short = draftPlayerAliases.get(full) || full;
  if (Array.from(short).length > limit) {
    const words = short.trim().split(/\s+/);
    if (words.length > 1) short = Array.from(words[0])[0] + '. ' + words.slice(1).join(' ');
    if (Array.from(short).length > limit && words.length > 2) short = Array.from(words[0])[0] + '. ' + words.at(-1);
    if (Array.from(short).length > limit) short = Array.from(short).slice(0, limit - 1).join('') + '…';
  }
  return playerLabel(short, pick.club, full);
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
  const body = field('draft-teams');
  const headings = Array.from(body.closest('table').tHead.rows[0].cells, th => th.textContent.trim());
  for (const {name, first, best, average} of summary) {
    const row = body.insertRow();
    const team = document.createElement('th');
    team.scope = 'row';
    team.append(fantasyTeamLabel(name));
    row.append(team);
    const values = [summaryPlayer(first), summaryPlayer(best), String(best.pick), draftDifference.format(average)];
    values.forEach((value, i) => {
      const cell = row.insertCell();
      const caption = document.createElement('span');
      caption.className = 'draft-cell-heading';
      caption.textContent = headings[i + 1];
      cell.append(caption, value);
    });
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
    field('count').textContent = 'Leikmenn sem fundust: ' + picks.length;
  }
  for (const control of [seasonSelector,field('team'),field('query')]) {
    if (control) control.addEventListener('input',render);
  }
  if (field('draft-teams')) renderDraftTeams(rows.filter(p => p.year === Number(lookup.dataset.season)));
  render();
}).catch(() => { field('count').textContent = 'Ekki tókst að sækja niðurstöður draftsins.'; });
