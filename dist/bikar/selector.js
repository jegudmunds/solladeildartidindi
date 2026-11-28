import {teams, squadDate} from './teams.js';

const byId = id => document.getElementById(id);
const pointsLabel = points => String(points).replace('.', ',');
const roles = ['Markvörður','Varnarmaður','Vinstri kantur','Hægri kantur','Framherji'];
const clubArt = name => '/myndir/' + teamPhotos[name];
const sideNames = {home:'Þitt lið', away:'Mótherji'};

export class ClubSelector {
  constructor(onChange) {
    this.side = 'home';
    this.home = teams[0];
    this.away = teams[1];
    this.onChange = onChange;
    this.cards = {};
    for (const [side, label] of Object.entries(sideNames)) {
      const card = byId(side + '-card');
      card.innerHTML = `<button type="button" class="duel-pick">
        <img class="club-portrait" alt=""><span class="card-copy">
        <span class="slot-label"></span><strong class="club-name"></strong>
        <span class="shot"><i aria-hidden="true">ϟ</i> <span></span></span></span>
        </button><ol class="starting-five"></ol>`;
      card.querySelector('.slot-label').textContent = label;
      card.querySelector('button').addEventListener('click', () => this.edit(side));
      this.cards[side] = card;
    }
    this.tiles = teams.map(team => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'club-tile';
      button.innerHTML = '<img alt=""><span class="tile-name"></span><b aria-hidden="true"></b>';
      button.querySelector('img').src = clubArt(team.name);
      button.querySelector('.tile-name').textContent = team.name;
      button.style.setProperty('--kit', team.kit);
      button.addEventListener('click', () => {
        if (this.side === 'home') {
          if (team === this.away) this.away = this.home;
          this.home = team;
          if (!this.cup) this.side = 'away';
          this.onChange(true);
        } else if (team !== this.home && !this.cup) {
          this.away = team;
          this.onChange(false);
        }
      });
      return button;
    });
    const grid = byId('club-grid');
    grid.replaceChildren(...this.tiles);
    grid.addEventListener('keydown', event => {
      const index = this.tiles.indexOf(document.activeElement);
      if (index < 0) return;
      const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      const deltas = {ArrowRight:1, ArrowLeft:-1, ArrowUp:-columns, ArrowDown:columns};
      const delta = deltas[event.key];
      if (!delta) return;
      event.preventDefault();
      let next = index;
      for (let i=0; i<this.tiles.length; i++) {
        next = (next + delta + this.tiles.length) % this.tiles.length;
        if (!this.tiles[next].disabled) { this.tiles[next].focus(); break; }
      }
    });
    byId('draw').addEventListener('click', () => {
      if (this.cup) { this.onChange(true); return; }
      const options = teams.filter(t => t !== this.home && t !== this.away);
      this.away = options[Math.floor(Math.random()*options.length)];
      this.edit('away');
      this.onChange(false);
    });
    const date = new Intl.DateTimeFormat('is-IS', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'}).format(new Date(squadDate));
    byId('squad-note').textContent = 'Fimm stigahæstu leikmenn hvers liðs mynda byrjunarliðið. Stigin miðast við stöðuna á Fantrax '+date+'.';
  }

  edit(side) {
    this.side = side;
    this.render(this.cup);
  }

  render(cup) {
    this.cup = cup;
    if (cup) this.side = 'home';
    for (const [side, card] of Object.entries(this.cards)) {
      const team = this[side];
      const picked = this.side === side;
      const locked = cup && side === 'away';
      card.style.setProperty('--kit',team.kit);
      card.classList.toggle('is-editing', picked);
      const button = card.querySelector('button');
      button.disabled = locked;
      button.setAttribute('aria-pressed', String(picked));
      button.setAttribute('aria-label',sideNames[side]+' · '+team.name);
      card.querySelector('.club-portrait').src = clubArt(team.name);
      card.querySelector('.slot-label').textContent = locked ? 'Mótherji í bikarnum' : sideNames[side];
      card.querySelector('.club-name').textContent = team.name;
      card.querySelector('.shot span').textContent = team.shotName;
      const list = card.querySelector('ol');
      list.setAttribute('aria-label','Byrjunarlið · '+team.name+' · Fantrax-stig');
      list.replaceChildren(...team.ranked.map(player => {
        const row = document.createElement('li');
        const role = team.players.findIndex(p => p.name === player.name);
        const pos = document.createElement('abbr');
        pos.title = roles[role];
        pos.textContent = ['MV','V','VK','HK','F'][role];
        const name = document.createElement('span');
        name.textContent = player.name;
        const points = document.createElement('b');
        points.textContent = pointsLabel(player.points);
        row.append(pos, name, points);
        return row;
      }));
    }
    byId('pick-title').textContent = this.side === 'home' ? 'Veldu liðið þitt' : 'Veldu mótherja';
    byId('draw-label').textContent = cup ? 'Draga aftur' : 'Draga mótherja';
    for (const [index, tile] of this.tiles.entries()) {
      const team = teams[index];
      const marker = team === this.home ? '1P' : team === this.away ? 'CPU' : '';
      tile.dataset.marker = marker;
      tile.querySelector('b').textContent = marker;
      tile.disabled = this.side === 'away' && team === this.home;
      tile.setAttribute('aria-pressed',String(team === this[this.side]));
      tile.setAttribute('aria-label',team.name + (marker === '1P' ? ' · Þitt lið' : marker ? ' · Mótherji' : ''));
    }
  }
}
