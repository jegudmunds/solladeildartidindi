(() => {
  const season = document.getElementById('analysis-season');
  const sort = document.getElementById('analysis-sort');
  const fmt = new Intl.NumberFormat('is-IS', {maximumFractionDigits: 1, minimumFractionDigits: 1});
  const signed = value => (value > 0 ? '+' : '') + fmt.format(value);
  const positions = {F:'Framherjar', M:'Miðjumenn', D:'Varnarmenn', G:'Markverðir'};
  function table(id, headers, rows) {
    const t = document.createElement('table');
    const head = t.createTHead().insertRow();
    for (const text of headers) {
      const th = document.createElement('th');
      th.scope = 'col'; th.textContent = text; head.append(th);
    }
    const body = t.createTBody();
    for (const values of rows) {
      const row = body.insertRow();
      for (const value of values) row.insertCell().append(value);
    }
    document.getElementById(id).replaceChildren(t);
  }
  function render(data) {
    const {managers, positions: stats} = data[season.value];
    const ranked = [...managers].sort((a,b) => b[sort.value] - a[sort.value] || b.surplus - a.surplus);
    const count = k => managers.reduce((n, team) => n + team[k], 0);
    const note = season.value === 'all' ? 'Sex tímabil eru tekin saman.' : season.value === '2026' ? 'Bráðabirgðastaða '+document.getElementById('draft-cutoff').textContent+'.' : 'Lokastaða tímabilsins.';
    document.getElementById('analysis-note').textContent = note + ' Fjöldi leikmanna sem fundust í stigaskránni: ' + count('n').toLocaleString('is-IS') + ' af ' + count('picks').toLocaleString('is-IS') + '.';
    table('manager-results',['Lið','Meðalfrávik á val','Meðalstig á leikmann','Í hópi 24 stigahæstu','Dröft yfir meðaltali','Val með þekkt stig'],
      ranked.map(t => [fantasyTeamLabel(t.team),signed(t.surplus),fmt.format(t.points),t.stars,t.positive+' af '+t.seasons,t.n+' af '+t.picks]));
    const bars = document.getElementById('position-results');
    bars.replaceChildren();
    const max = Math.max(...stats.flatMap(p => [p.early,p.elite]));
    for (const p of stats) {
      const row = document.createElement('div');
      row.className = 'position-pair';
      const label = document.createElement('b');
      label.textContent = positions[p.pos]; row.append(label);
      const pair = document.createElement('div');
      for (const [key, caption] of [['early','valdir í fyrstu tveimur umferðum'],['elite','í hópi stigahæstu leikmanna']]) {
        const line = document.createElement('div');
        const bar = document.createElement('i');
        bar.className = key; bar.style.width = (p[key] / max * 85) + '%';
        line.setAttribute('aria-label', positions[p.pos] + ', ' + caption + ': ' + p[key]);
        line.append(bar, String(p[key])); pair.append(line);
      }
      row.append(pair); bars.append(row);
    }
    table('stage-results',['Leikstaða','1.–4. umferð','5.–8. umferð','9.–12. umferð','13.–16. umferð','Allar umferðir'],
      stats.map(p => [positions[p.pos],...p.stages.map(([n,v]) => n ? signed(v)+' ('+n+')' : '—'),signed(p.avg)]));
  }
  fetch('/nylidaval/draftmat.json').then(r => {if (!r.ok) throw Error(); return r.json()}).then(data => {
    for (const el of [season,sort]) el.addEventListener('change', () => render(data));
    render(data);
  }).catch(() => {document.getElementById('analysis-note').textContent = 'Ekki tókst að sækja tölur um árangur í draftinu.'});
})();
