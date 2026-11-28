for (const node of document.querySelectorAll('[data-team]')) {
  node.replaceWith(fantasyTeamLabel(node.dataset.team));
}
const pool = document.getElementById('pool');
const order = document.getElementById('order');
const query = document.getElementById('query');
const body = document.querySelector('#attack tbody');
const rows = [...body.rows];
const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
function render() {
  const term = normalize(query.value);
  const direction = order.value === 'below' ? 1 : -1;
  const selected = rows.filter(row =>
    (pool.value === 'all' || row.dataset.scope === pool.value) &&
    normalize(row.dataset.name).includes(term)
  );
  selected.sort((a, b) => direction * (Number(a.dataset.gap) - Number(b.dataset.gap)) ||
    a.dataset.name.localeCompare(b.dataset.name, 'is'));
  body.replaceChildren(...selected);
  document.getElementById('count').textContent = selected.length ? 'Fjöldi leikmanna: ' + selected.length : 'Enginn leikmaður fannst.';
}
[pool, order, query].forEach(control => control.addEventListener('input', render));
render();
