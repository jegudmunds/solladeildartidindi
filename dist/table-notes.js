// Definitions follow the scoring rules of the table containing the header.
(() => {
  const league = 'Þrjú stig fyrir sigur, eitt fyrir jafntefli og ekkert fyrir tap. Deildarstig = 3 × sigrar + jafntefli.';
  const allPlay = 'Í hverri umferð eru fantasíustig liðsins borin saman við stig allra hinna liðanna. Allramótsstig umferðarinnar = (3 × sigrar + jafntefli) / fjöldi mótherja. Stig umferðanna eru síðan lögð saman.';
  const seasonPoints = 'Samanlögð Fantrax-stig leikmannsins á tímabilinu samkvæmt stigakerfi Sölladeildarinnar.';
  const surplus = 'Fantrax-stig leikmannsins á tímabilinu að frádregnu meðaltali leikmanna með þekkt stig sem voru valdir í sömu draftumferð sama ár.';
  const meanSurplus = 'Fyrir hvert val drögum við meðalstig sömu draftumferðar sama ár frá stigum leikmannsins. Síðan tökum við meðaltal frávikanna fyrir öll val liðsins með þekkt stig.';
  const meanings = {
    'Lið':'Heiti liðsins í Sölladeildinni.',
    'Deildarstig':league, 'Allramótsstig':allPlay + ' Strik merkir að umferðargögn vantar.',
    'Skoruð stig':'Fantrax-stig byrjunarliðsins eftir sjálfvirkar innáskiptingar, lögð saman yfir allar skráðar umferðir á völdu tímabili.',
    'Mótstig':'Í hverri skráðri umferð eru tekin Fantrax-stig liðsins sem var mótherji samkvæmt leikjadagskrá. Mótstig eru summa þeirra.',
    'Deildarstig í leik':'Deildarstig deilt með fjölda skráðra leikja.',
    'Skoruð stig í leik':'Skoruð Fantrax-stig liðsins deilt með fjölda skráðra leikja.',
    'Mótstig í leik':'Samanlögð Fantrax-stig mótherjanna gegn liðinu deilt með fjölda skráðra leikja.',
    'Sigurhlutfall (%)':'100 × (sigrar + 0,5 × jafntefli) / fjöldi leikja.',
    'Sæti í deild':'Sæti liðsins í deildartöflunni miðað við úrslit leikjanna sem það lék.',
    'Munur':'Deildarstig mínus allramótsstig. Jákvæð tala merkir að liðið fékk fleiri stig úr leikjadagskrá sinni en að meðaltali gegn öllum mótherjum.',
    'Stig í leik':'Fantrax-stig leikmannsins á tímabilinu deilt með fjölda leikja sem hann tók þátt í.',
    'Breyting':'Fyrra sæti mínus núverandi sæti. Báðir listar ná yfir jafnmargar umferðir en sá fyrri endar einni umferð fyrr.',
    'Fantrax-stig':seasonPoints, 'Stig 2022–23':seasonPoints,
    'Umfram umferð':surplus, 'Frávik frá meðaltali':surplus,
    'Meðalfrávik á val':meanSurplus, 'Umfram meðaltal á hvert val':meanSurplus,
    'Bestu kaup liðsins':'Sá leikmaður liðsins sem skoraði flest stig umfram meðaltal sinnar draftumferðar.',
    'Sæti eftir stigum':'Sæti meðal allra leikmanna í stigaskrá Fantrax fyrir tímabilið. Leikmenn með jafnmörg stig deila sæti.',
    'Meðalstig leikmanns':'Samanlögð tímabilsstig valinna leikmanna með þekkt stig deilt með fjölda þeirra.',
    'Meðal 24 efstu':'Fjöldi vala þar sem leikmaðurinn var í 24. sæti eða ofar eftir Fantrax-stigum þess tímabils.',
    'Dröft yfir meðaltali':'Fjöldi tímabila þar sem meðalfrávik liðsins á val var jákvætt, af þeim tímabilum sem hafa þekkt stig.',
    'Val með þekkt stig':'Fjöldi vala sem fundust í stigaskrá Fantrax af heildarfjölda vala liðsins.',
    'Fengin stig':'Fantrax-stig fyrir mörk og stoðsendingar. Varnarmenn fá 10 stig fyrir mark og 8 fyrir stoðsendingu. Miðjumenn og framherjar fá 9 og 6.',
    'Vænt stig':'Varnarmenn: 10 × xG + 8 × xA. Miðjumenn og framherjar: 9 × xG + 6 × xA.',
    'Frávik':'Fengin stig fyrir mörk og stoðsendingar að frádregnum væntum stigum fyrir sömu þætti.',
    'Áætlað frávik í stigum fyrir vörslur':'Mörk varin umfram væntingar margfölduð með tveimur, þar sem hver varsla gefur tvö Fantrax-stig.'
  };

  function definition(label, table, headings) {
    if (label === 'Sæti') {
      if (headings.includes('Sæti í deild')) return 'Sæti eftir allramótsstigum. Lið með jafnmörg allramótsstig deila sæti.';
      if (headings.includes('Breyting')) return 'Sæti eftir samanlögðum Fantrax-stigum á völdum umferðum. Jafnmörg stig gefa sama sæti.';
      return 'Sæti samkvæmt völdum mælikvarða. Lið með sama gildi deila sæti.';
    }
    if (label === 'S–J–T') return headings.includes('Sæti í deild')
      ? 'Sigrar, jafntefli og töp þegar stig liðsins eru borin saman við stig allra hinna liðanna í hverri umferð.'
      : 'Fjöldi sigra, jafntefla og tapa í skráðum deildarleikjum, í þessari röð.';
    if (label === 'Tímabil') return table.closest('#stand')
      ? 'Fjöldi tímabila sem eru talin með hjá liðinu í þessari samantekt.'
      : 'Keppnistímabilið sem tölurnar eiga við.';
    if (label === 'Leikir') return headings.includes('Leikmaður')
      ? 'Fjöldi leikja sem leikmaðurinn tók þátt í á tímabilinu.'
      : 'Fjöldi skráðra deildarleikja: sigrar + jafntefli + töp.';
    if (label === 'Stig') {
      if (headings.includes('Sigrar')) return league;
      if (headings.includes('Breyting')) return 'Fantrax-stig leikmannsins lögð saman yfir valdar umferðir.';
      return seasonPoints;
    }
    if (table.closest('#scores') && /^\d+$/.test(label)) return 'Fantrax-stig liðsins í '+label+'. umferð.';
    if (table.closest('#stage-results') && label !== 'Leikstaða') return 'Meðaltal frávika frá meðalstigum viðkomandi draftumferðar fyrir þessa leikstöðu. Í sviga sést fjöldi vala með þekkt stig.';
    if (/^\d+ lið · \d+ mótherjar$/.test(label)) return allPlay;
    return meanings[label];
  }

  const notes = new Map();
  let active, pinned = false;
  function close() {
    if (active) document.getElementById(active.getAttribute('aria-describedby')).hidden = true;
    active = null;
    pinned = false;
  }
  function place() {
    if (!active) return;
    const box = active.getBoundingClientRect();
    if (!active.isConnected || box.bottom < 0 || box.top > innerHeight) return close();
    const note = document.getElementById(active.getAttribute('aria-describedby'));
    const left = Math.min(innerWidth-note.offsetWidth-8, Math.max(8,box.left+(box.width-note.offsetWidth)/2));
    const top = box.bottom+6+note.offsetHeight <= innerHeight ? box.bottom+6 : Math.max(6,box.top-note.offsetHeight-6);
    note.style.left = left+'px';
    note.style.top = top+'px';
  }
  function show(button) {
    if (button === active) return;
    close();
    active = button;
    document.getElementById(button.getAttribute('aria-describedby')).hidden = false;
    place();
  }
  function decorate(table) {
    const headers = Array.from(table.tHead?.querySelectorAll('th') || []);
    const labels = headers.map(th => th.textContent.trim());
    headers.forEach((th, i) => {
      const message = definition(labels[i], table, labels);
      if (!message || th.querySelector('button,a')) return;
      if (!notes.has(message)) {
        const note = document.createElement('div');
        note.id = 'column-note-'+notes.size;
        note.className = 'column-note';
        note.setAttribute('role','tooltip');
        note.hidden = true;
        note.textContent = message;
        document.body.append(note);
        notes.set(message, note);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'column-help';
      button.setAttribute('aria-describedby',notes.get(message).id);
      button.append(...Array.from(th.childNodes));
      th.append(button);
      th.addEventListener('pointerenter',e => {if (e.pointerType !== 'touch') show(button);});
      th.addEventListener('pointerleave',() => {if (active === button && !pinned && document.activeElement !== button) close();});
      button.addEventListener('focus',() => show(button));
      button.addEventListener('blur',() => {if (active === button) close();});
      button.addEventListener('click',() => {if (active === button && pinned) close(); else {show(button); pinned = true;}});
    });
  }
  const main = document.querySelector('main');
  if (!main) return;
  main.querySelectorAll('table').forEach(decorate);
  new MutationObserver(changes => {
    if (active && !active.isConnected) close();
    const tables = new Set();
    for (const change of changes) for (const node of change.addedNodes) {
      if (node.nodeType !== 1) continue;
      if (node.matches('table')) tables.add(node);
      else if (node.matches('thead,thead tr,thead th')) tables.add(node.closest('table'));
      else if (!node.closest('table')) node.querySelectorAll('table').forEach(t => tables.add(t));
    }
    tables.forEach(t => {if (t) decorate(t);});
  }).observe(main,{childList:true, subtree:true});
  document.addEventListener('pointerdown',e => {if (active && !active.parentElement.contains(e.target)) close();});
  document.addEventListener('keydown',e => {if (e.key === 'Escape') close();});
  document.addEventListener('scroll',place,true);
  window.addEventListener('resize',place);
})();
