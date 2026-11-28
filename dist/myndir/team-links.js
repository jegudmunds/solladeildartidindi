// Link prose and table cells, including rows replaced by filters.
(() => {
  const main = document.querySelector('main');
  if (!main) return;
  const names = Object.keys(fantasyTeamPaths).sort((a,b) => b.length - a.length);
  const escapeRegex = name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp('(?<![\\p{L}\\p{N}])(' + names.map(escapeRegex).join('|') + ')(?![\\p{L}\\p{N}])', 'gu');
  const excluded = 'h1,h2,h3,h4,h5,h6,[role="heading"],a,button,select,input,textarea,script,style,svg,[contenteditable],.team-avatar';
  function linkText(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest(excluded)) return;
    const value = node.data;
    let end = 0;
    const fragment = document.createDocumentFragment();
    for (const match of value.matchAll(pattern)) {
      const href = fantasyTeamPaths[match[0]];
      if (href === location.pathname) continue;
      const a = document.createElement('a');
      a.href = href;
      a.textContent = match[0];
      fragment.append(value.slice(end, match.index), a);
      end = match.index + match[0].length;
    }
    if (end) {
      fragment.append(value.slice(end));
      node.replaceWith(fragment);
    }
  }
  function scan(node) {
    if (node.nodeType === Node.TEXT_NODE) return linkText(node);
    if (node.nodeType !== Node.ELEMENT_NODE || node.closest(excluded)) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(linkText);
  }
  scan(main);
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) scan(node);
  }).observe(main, {childList:true,subtree:true});
})();
