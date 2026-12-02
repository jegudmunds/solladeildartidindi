"""Render the dated Opta analysis using Sölladeild scoring weights."""
from html import escape
import json
from datetime import date
import re
from pathlib import Path

WEIGHTS = {'D': (10, 8), 'M': (9, 6), 'F': (9, 6)}
POSITIONS = {'D': 'Varnarmaður', 'M': 'Miðjumaður', 'F': 'Framherji'}
SAVE_POINTS = 2


def figures(p):
    goal, assist = WEIGHTS[p['position']]
    actual = p['goals'] * goal + p['assists'] * assist
    expected = goal * p['xG'] + assist * p['xA']
    return actual, expected, round(actual - expected, 1)


def number(n, signed=False):
    prefix = '+' if signed and n > 0 else ''
    return prefix + f'{n:.1f}'.replace('.', ',').replace('-', '−')


def label(p):
    return f'<span class="epl-player"><img src="/epl/{escape(p["club"])}.png" alt="{escape(p["club"])}">{escape(p["name"])}</span>'


def team(p):
    if not p['team']:
        return 'Á lausu'
    return f'<span data-team="{escape(p["team"], quote=True)}">{escape(p["team"])}</span>'


def table(headings, rows, caption):
    columns = ''.join(f'<th scope="col">{h}</th>' for h in headings)
    return f'<div class="scroll" tabindex="0" aria-label="{caption}"><table><thead><tr>{columns}</tr></thead><tbody>{"".join(rows)}</tbody></table></div>'


def build_opta(root, shell):
    source = max(Path(__file__).parent.glob('opta-????-??-??.json'))
    snapshot = json.loads(source.read_text())
    day = date.fromisoformat(snapshot['date'])
    months = 'janúar febrúar mars apríl maí júní júlí ágúst september október nóvember desember'.split()
    updated = f'{day.day}. {months[day.month-1]} {day.year}'
    through = snapshot['last_completed_fixture']
    cutoff = (f"Tölurnar ná yfir {snapshot['fixtures_completed']} leiki. Síðasti leikurinn sem telst með "
              f"var {escape(through['home'])} – {escape(through['away'])} "
              f"({escape(through['score'].replace(' - ', '–'))}) í {through['round']}. umferð.")
    players = sorted(snapshot['players'], key=lambda p: (-figures(p)[2], p['name']))
    owned = [p for p in players if p['team']]
    cards = []
    for title,p in [('Stærsta jákvæða frávikið',owned[0]), ('Stærsta neikvæða frávikið',owned[-1])]:
        actual,expected,diff = figures(p)
        cards.append(f'<div class="card"><h3>{title}</h3><p>{label(p)} · {team(p)}</p><p><strong>{number(diff,True)} stig</strong></p><p>{actual} stig fyrir mörk og stoðsendingar. Miðað við færin mátti búast við {number(expected)} stigum.</p></div>')
    rows = []
    for p in players:
        actual,expected,diff = figures(p)
        scope = 'owned' if p['team'] else 'free'
        cells = [team(p), POSITIONS[p['position']], p['goals'], number(p['xG']), p['assists'], number(p['xA']), actual, number(expected), f'<b>{number(diff,True)}</b>']
        rows.append(f'<tr data-scope="{scope}" data-gap="{diff}" data-name="{escape(p["name"],quote=True)}"><th scope="row">{label(p)}</th>'+''.join(f'<td>{c}</td>' for c in cells)+'</tr>')
    field_table = table(['Leikmaður','Sölladeildarlið','Leikstaða','Mörk','xG','Stoðs.','xA','Fengin stig','Vænt stig','Frávik'],rows,'Sóknarstig útileikmanna')
    keepers = sorted(snapshot['keepers'],key=lambda p:-p['prevented'])
    keeper_table = table(['Markvörður','Sölladeildarlið','Mörk fengin á sig','Mörkum afstýrt umfram væntingar','Áætlað frávik í stigum fyrir vörslur'],[
        f'<tr><th scope="row">{label(p)}</th><td>{team(p)}</td><td>{p["conceded"]}</td><td>{number(p["prevented"],True)}</td><td><b>{number(p["prevented"] * SAVE_POINTS,True)}</b></td></tr>' for p in keepers], 'Markvarsla')
    base = 'https://www.fotmob.com/en-GB/leagues/47/stats/season/36781/players/'
    content = f"""
<p class="meta">Opta · Enska úrvalsdeildin 2026–27 · Gögn sótt {updated}</p>
<h1>Hverjir fá meira út úr færunum?</h1>
<p class="lead">Sumir virðast fá stoðsendingu skráða á sig í hvert sinn sem samherji reimar á sig skóna. Aðrir senda mann einan í gegn og fá bara klapp á bakið. Hve miklu munar á stigunum sem leikmenn fengu og þeim sem búast mátti við miðað við færin?</p>
<div class="cards">{''.join(cards)}</div>
<section><h2>Mörk og stoðsendingar</h2>
<p>{cutoff} Tölur um bæði vænt mörk (xG) og væntar stoðsendingar (xA) liggja fyrir hjá {len(owned)} af {snapshot['squad_outfielders']} útileikmönnum Sölladeildarinnar. Í töflunni eru líka {len(players)-len(owned)} leikmenn á lausu. Jákvætt frávik merkir að leikmaður fékk fleiri stig fyrir mörk og stoðsendingar en búast mátti við. Sé frávikið neikvætt fékk hann færri stig.</p>
<div class="opta-controls"><label>Leikmannahópur <select id="pool"><option value="owned">Í liðum Sölladeildarinnar</option><option value="free">Á lausu</option><option value="all">Allir í töflunni</option></select></label>
<label>Röðun <select id="order"><option value="above">Hæsta frávik fyrst</option><option value="below">Lægsta frávik fyrst</option></select></label>
<label>Leita að leikmanni <input type="search" id="query"></label></div>
<p id="count" aria-live="polite"></p><div id="attack">{field_table}</div></section>
<section><h2>Hvað er mark mikils virði?</h2>
<p>Framherjar og miðjumenn fá níu stig fyrir mark og sex fyrir opinbera stoðsendingu. Varnarmenn fá tíu stig fyrir mark og átta fyrir stoðsendingu. Við reiknum vænt stig á sama hátt en notum xG í stað markafjölda og xA í stað fjölda stoðsendinga. Miðað er við leikstöðu hvers manns eins og hún var skráð á Fantrax {updated}.</p>
<p>Frávikið ræðst bæði af því hvernig leikmaðurinn nýtir eigin færi og hvernig samherjarnir nýta færin sem hann skapar. Hér teljum við aðeins stig fyrir mörk og opinberar stoðsendingar. Leikmaður fær til dæmis tvö stig fyrir skot á mark og tvö fyrir lykilsendingu þótt ekkert mark verði úr færinu. Þau stig teljast ekki með í töflunni. Sama gildir um sérstakar fantasíustoðsendingar, stig fyrir varnarleik og frádrátt fyrir misnotað víti.</p>
<p>Eitt mark getur fært leikmann upp um mörg sæti á listanum, einkum ef hann hefur spilað lítið. Opta birtir tölurnar með einum aukastaf og því eru væntu stigin aðeins nálgun.</p></section>
<section><h2>Hvaða markverðir verja fleiri skot en búast mátti við?</h2><p>Við mat á markvörðum skiptir máli hversu erfitt var að verja skotin. Fyrir hvert skot sem ratar á mark metur Opta líkurnar á að boltinn fari inn. Matið tekur mið af stefnu boltans eftir að skotið ríður af. Ef búast mátti við tíu mörkum en markvörðurinn fékk á sig átta jafngildir það um fjórum aukastigum fyrir vörslur í Sölladeildinni.</p>
{keeper_table}<p>Hver varsla gefur tvö stig í Sölladeildinni og við miðum útreikninginn við það. Markvörður fær líka átta stig fyrir að halda hreinu og átta fyrir að verja vítaspyrnu. Til að meta þau viðbótarstig og frádrátt fyrir mörk sem hann fær á sig þyrfti að skoða hvern leik fyrir sig.</p></section>
<p class="source">Heimildir · Stigareglur Sölladeildarinnar á Fantrax 2026–27 og opinberar Opta-tölur hjá FotMob um <a href="{base}expected_goals/premier-league">vænt mörk</a>, <a href="{base}expected_assists/premier-league">væntar stoðsendingar</a> og <a href="{base}_goals_prevented/premier-league">markvörslu</a>. Til að komast í töfluna þurfti leikmaður að finnast í báðum skrám og allar tölur til útreikningsins að liggja fyrir.</p>
"""
    before = shell.split('<main',1)[0]
    before = re.sub(r'<title>.*?</title>', '<title>Opta · Sölladeildartíðindi</title>', before)
    before = re.sub(r'<meta name="description"[^>]*>', '<meta name="description" content="Sóknarstig og markvarsla í Sölladeildinni miðað við opinberar Opta-tölur.">', before)
    before = before.replace('<body>', '<link rel="stylesheet" href="/tolfraedi/stats.css"><link rel="stylesheet" href="/opta/opta.css"><body>')
    directory = root/'opta'
    directory.mkdir(exist_ok=True)
    (directory/'index.html').write_text(before+'<main class="wrap opta">'+content+'</main><script src="/myndir/team.js"></script><script src="/opta/filter.js"></script>'+shell.split('</main>',1)[1])
