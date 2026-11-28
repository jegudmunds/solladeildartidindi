"""Render a dated Fantrax lineup and season-to-date player statistics."""
from html import escape
from datetime import date


def number(value):
    return f'{value:.2f}'.rstrip('0').rstrip('.').replace('.', ',')


def render_pitch(snapshot, team):
    squad = snapshot['teams'][team]
    starters = [p for p in squad if not p['bench']]
    positions = [('G', 'Markverðir'), ('D', 'Varnarmenn'), ('M', 'Miðjumenn'), ('F', 'Framherjar')]
    formation = '–'.join(str(sum(p['position'] == code for p in starters)) for code in 'DMF')
    day = date.fromisoformat(snapshot['date'])

    def token(p):
        name = escape(p['name'])
        first, space, surname = p['name'].partition(' ')
        short = escape(f'{first[0]}. {surname}' if space else first)
        club = escape(p['club'])
        points = number(p['points'])
        keeper = ' keeper' if p['position'] == 'G' else ''
        return (f'<li class="lineup-player" title="{name} · {club} · {points} stig">'
                f'<span class="player-shirt kit-{club}{keeper}" aria-hidden="true">'
                f'<i class="shirt-body"></i><img src="/epl/{club}.png" alt=""></span>'
                f'<span class="player-tag"><span class="visually-hidden">{name}, {club}, {points} stig</span>'
                f'<span class="player-short" aria-hidden="true">{short}</span>'
                f'<b aria-hidden="true">{points}</b></span></li>')

    rows = ''.join(f'<ul class="pitch-line" aria-label="{title}">' +
                   ''.join(token(p) for p in starters if p['position'] == code) + '</ul>'
                   for code, title in positions)
    bench = ''.join(token(p) for p in squad if p['bench'])
    return (f'<figure class="formation-board"><figcaption><span><b>Byrjunarlið</b> · {formation}</span>'
            f'<small>{snapshot["week"]}. umferð · <time datetime="{day}">{day:%d.%m.%Y}</time></small></figcaption>'
            f'<div class="formation-field">{rows}</div><div class="formation-dugout">'
            f'<p>Varamannabekkur</p><ul class="bench-row" aria-label="Varamenn">{bench}</ul></div>'
            '<p class="formation-note">Við hvert nafn stendur hve mörg Fantrax-stig leikmaðurinn hefur fengið það sem af er tímabilinu.</p></figure>')


def render_lineup(snapshot, team, player, table):
    squad = snapshot['teams'][team]
    blocks = [render_pitch(snapshot, team),
              '<p class="source"><a href="https://www.fantrax.com/fantasy/league/8qomzc1pmr4opt2u/team/roster">Liðsuppstilling á Fantrax</a></p>']
    ranked = sorted(squad,key=lambda p:(-p['points'],p['name']))
    eligible = [p for p in ranked if p['games']>0]
    blocks.append('<h2>Frammistaða leikmanna</h2><p>Á hvorum lista eru þrír leikmenn. Ef tveir eða fleiri deila þriðja sætinu komast þeir allir á listann. Aðeins leikmenn sem hafa leikið að minnsta kosti einn leik á tímabilinu koma til greina.</p><div class="performers">')
    for title, group in [('Flest Fantrax-stig',eligible),('Fæst Fantrax-stig',eligible[::-1])]:
        cutoff = group[min(2,len(group)-1)]['points'] if group else None
        items = [p for i,p in enumerate(group) if i<3 or p['points']==cutoff]
        blocks.append('<section><h3>'+title+'</h3><ul>'+''.join('<li>'+player(p['name'],p['club'])+f'<b>{number(p["points"])} stig</b></li>' for p in items)+'</ul></section>')
    blocks.append('</div><h2>Tölfræði leikmanna</h2>')
    blocks.append(table(['Leikmaður','Leikstaða','Hlutverk','Leikir','Stig','Stig í leik'],[
        (player(p['name'],p['club']),p['position'],'Á bekknum' if p['bench'] else 'Í byrjunarliði',p['games'],
         number(p['points']),number(p['points']/p['games']) if p['games'] else '—') for p in ranked]))
    return ''.join(blocks)
