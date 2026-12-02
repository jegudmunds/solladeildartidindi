// Definitions follow the scoring rules of the table containing the header.
(() => {
  const league = 'Þrjú stig fyrir sigur, eitt fyrir jafntefli og ekkert fyrir tap. Stig = 3 × sigrar + jafntefli.';
  const allPlay = 'Í hverri umferð eru fantasíustig liðsins borin saman við stig allra hinna liðanna. Allramótsstig umferðarinnar = (3 × sigrar + jafntefli) / fjöldi mótherja. Allramótsstig tímabilsins eru summa stiganna úr hverri umferð.';
  const seasonPoints = 'Samanlögð Fantrax-stig leikmannsins á tímabilinu samkvæmt stigakerfi Sölladeildarinnar.';
  const surplus = 'Frá stigum leikmannsins á tímabilinu drögum við meðalstig þeirra sem voru valdir í sömu draftumferð það ár. Aðeins leikmenn með skráð stig telja með í meðaltalinu.';
  const meanSurplus = 'Við berum stig hvers leikmanns sem liðið valdi saman við meðalstig þeirra sem voru valdir í sömu umferð það ár. Talan sýnir meðalfrávikið hjá þeim leikmönnum liðsins sem eiga skráð stig.';
  const meanings = {
    'Úrslit':'Lokaúrslit leiksins samkvæmt Fantrax eftir innáskiptingar. Stig heimaliðsins eru vinstra megin og stig útiliðsins hægra megin.',
    'Síðasta umferð':'Meðalstig liðsins gegn hinum níu liðunum í síðustu fullu umferð. Sigur gefur þrjú stig og jafntefli eitt.',
    'Lið':'Heiti liðsins í Sölladeildinni.',
    'Allramótsstig':allPlay + ' Strik merkir að umferðargögn vantar.',
    'Skoruð stig':'Samanlögð Fantrax-stig liðsins í skráðum leikjum. Miðað er við lokastigin eftir sjálfvirkar innáskiptingar.',
    'Stig á móti':'Samanlögð Fantrax-stig sem mótherjarnir skoruðu gegn liðinu í þeim leikjum sem taldir eru með.',
    'Skoruð stig í leik':'Skoruð Fantrax-stig liðsins deilt með fjölda skráðra leikja.',
    'Stig á móti í leik':'Stig á móti deilt með fjölda skráðra leikja.',
    'Sigurhlutfall (%)':'100 × (sigrar + 0,5 × jafntefli) / fjöldi leikja.',
    'Sæti í deild':'Sæti liðsins í deildartöflunni miðað við úrslit leikjanna sem það lék.',
    'Munur':'Stig mínus allramótsstig. Jákvæð tala merkir að liðið fékk fleiri stig í deildinni en það hefði fengið að meðaltali gegn öllum mögulegum mótherjum.',
    'Stig í leik':'Fantrax-stig leikmannsins á tímabilinu deilt með fjölda leikja sem hann tók þátt í.',
    'Breyting':'Fyrra sæti mínus núverandi sæti. Báðir listar ná yfir jafnmargar umferðir. Sá fyrri miðast við stöðuna einni umferð fyrr.',
    'Fantrax-stig':seasonPoints, 'Stig 2022–23':seasonPoints,
    'Frávik frá meðaltali':surplus,
    'Meðalfrávik á val':meanSurplus, 'Umfram meðaltal á hvert val':meanSurplus,
    'Bestu kaup liðsins':'Sá leikmaður liðsins sem skoraði flest stig umfram meðaltal sinnar draftumferðar.',
    'Sæti eftir stigum':'Sæti meðal allra leikmanna í stigaskrá Fantrax fyrir tímabilið. Leikmenn með jafnmörg stig deila sæti.',
    'Meðalstig á leikmann':'Samanlögð tímabilsstig valinna leikmanna með þekkt stig deilt með fjölda þeirra.',
    'Í hópi 24 stigahæstu':'Fjöldi leikmanna sem liðið valdi og náðu 24. sæti eða ofar á stigalista Fantrax á viðkomandi tímabili.',
    'Dröft yfir meðaltali':'Fyrri talan sýnir á hve mörgum tímabilum meðalfrávik liðsins á val var jákvætt. Sú síðari sýnir hve mörg tímabil liggja að baki samanburðinum.',
    'Val með þekkt stig':'Fyrri talan sýnir hve margir leikmenn sem liðið valdi fundust í stigaskrá Fantrax. Sú síðari sýnir hve marga liðið valdi alls.',
    'Fengin stig':'Fantrax-stig fyrir mörk og stoðsendingar. Varnarmenn fá 10 stig fyrir mark og 8 fyrir stoðsendingu. Miðjumenn og framherjar fá 9 stig fyrir mark og 6 fyrir stoðsendingu.',
    'Vænt stig':'Varnarmenn: 10 × xG + 8 × xA. Miðjumenn og framherjar: 9 × xG + 6 × xA.',
    'Frávik':'Við drögum vænt stig fyrir mörk og stoðsendingar frá þeim stigum sem leikmaðurinn fékk fyrir hvort tveggja.',
    'Mörk fengin á sig':'Fjöldi marka sem markvörðurinn fékk á sig.',
    'Mörkum afstýrt umfram væntingar':'Væntur fjöldi marka samkvæmt mati Opta á skotum á mark, að frádregnum mörkum sem markvörðurinn fékk á sig.',
    'Áætlað frávik í stigum fyrir vörslur':'Hver varsla gefur tvö Fantrax-stig. Við margföldum því fjölda marka sem markvörðurinn afstýrði umfram væntingar með tveimur.'
  };

  function definition(label, table, headings) {
    if (table.closest('.draft-summary')) {
      if (label === 'Fyrsta val') return 'Fyrsti leikmaðurinn sem liðið valdi í draftinu.';
      if (label === 'Bestu kaup') return meanings['Bestu kaup liðsins'];
      if (label === 'Valnúmer') return 'Númerið sýnir hvenær leikmaðurinn í dálkinum „Bestu kaup“ var valinn í draftinu.';
    }
    if (label === 'Sæti') {
      if (headings.includes('Sæti í deild')) return 'Sæti eftir allramótsstigum. Lið með jafnmörg allramótsstig deila sæti.';
      if (headings.includes('Breyting')) return 'Sæti eftir samanlögðum Fantrax-stigum á völdum umferðum. Jafnmörg stig gefa sama sæti.';
      return 'Sæti samkvæmt völdum mælikvarða. Lið með sama gildi deila sæti.';
    }
    if (label === 'S–J–T') return headings.includes('Sæti í deild')
      ? 'Sigrar, jafntefli og töp þegar stig liðsins eru borin saman við stig allra hinna liðanna í hverri umferð.'
      : 'Fyrsta talan sýnir sigra, önnur jafntefli og sú þriðja töp í skráðum deildarleikjum.';
    if (label === 'Tímabil') return table.closest('#stand')
      ? 'Fjöldi tímabila sem talin eru með hjá liðinu.'
      : 'Keppnistímabilið sem tölurnar vísa til.';
    if (label === 'Leikir') return headings.includes('Leikmaður')
      ? 'Fjöldi leikja sem leikmaðurinn tók þátt í á tímabilinu.'
      : 'Fjöldi skráðra deildarleikja: sigrar + jafntefli + töp.';
    if (label === 'Stig í leik' && headings.includes('Allramótsstig')) return 'Stig fyrir sigra og jafntefli deilt með fjölda skráðra leikja.';
    if (label === 'Stig') {
      if (headings.includes('Sigrar') || headings.includes('Allramótsstig')) return league;
      if (headings.includes('Breyting')) return 'Fantrax-stig leikmannsins lögð saman yfir valdar umferðir.';
      return seasonPoints;
    }
    if (table.closest('#scores') && /^\d+$/.test(label)) return 'Fantrax-stig liðsins í '+label+'. umferð.';
    if (table.closest('#stage-results') && label !== 'Leikstaða') return 'Við berum stig hvers leikmanns í þessari stöðu saman við meðalstig þeirra sem voru valdir í sömu umferð það ár. Taflan sýnir meðalfrávikið og í sviga sést hve margir leikmenn liggja að baki því.';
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
  function addHelp(target, message) {
    if (!message || target.querySelector('button,a')) return;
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
    button.append(...Array.from(target.childNodes));
    target.append(button);
    target.addEventListener('pointerenter',e => {if (e.pointerType !== 'touch') show(button);});
    target.addEventListener('pointerleave',() => {if (active === button && !pinned && document.activeElement !== button) close();});
    button.addEventListener('focus',() => show(button));
    button.addEventListener('blur',() => {if (active === button) close();});
    button.addEventListener('click',() => {if (active === button && pinned) close(); else {show(button); pinned = true;}});
  }
  function decorate(table) {
    const headers = Array.from(table.tHead?.querySelectorAll('th') || []);
    const labels = headers.map(th => th.textContent.trim());
    const messages = labels.map(label => definition(label, table, labels));
    headers.forEach((th, i) => addHelp(th, messages[i]));
    for (const caption of table.querySelectorAll('.draft-cell-heading')) {
      addHelp(caption, messages[caption.parentElement.cellIndex]);
    }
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
      else if (node.matches('thead,thead tr,thead th,.draft-summary tbody tr')) tables.add(node.closest('table'));
      else if (!node.closest('table')) node.querySelectorAll('table').forEach(t => tables.add(t));
    }
    tables.forEach(t => {if (t) decorate(t);});
  }).observe(main,{childList:true, subtree:true});
  document.addEventListener('pointerdown',e => {if (active && !active.parentElement.contains(e.target)) close();});
  document.addEventListener('keydown',e => {if (e.key === 'Escape') close();});
  document.addEventListener('scroll',place,true);
  window.addEventListener('resize',place);
})();
