"""Render the dated Opta analysis using Sölladeild scoring weights."""
from html import escape
import json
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
    snapshot = json.loads(Path(__file__).with_name('opta-2026-11-28.json').read_text())
    players = sorted(snapshot['players'], key=lambda p: (-figures(p)[2], p['name']))
    owned = [p for p in players if p['team']]
    cards = []
    for title,p in [('Mest yfir væntingum',owned[0]), ('Mest undir væntingum',owned[-1])]:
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
    keeper_table = table(['Markvörður','Sölladeildarlið','Fengin mörk','Mörk varin umfram væntingar','Áætlað frávik í stigum fyrir vörslur'],[
        f'<tr><th scope="row">{label(p)}</th><td>{team(p)}</td><td>{p["conceded"]}</td><td>{number(p["prevented"],True)}</td><td><b>{number(p["prevented"] * SAVE_POINTS,True)}</b></td></tr>' for p in keepers], 'Markvarsla')
    base = 'https://www.fotmob.com/en-GB/leagues/47/stats/season/36781/players/'
    content = f"""
<p class="meta">Opta · Enska úrvalsdeildin 2026–27 · Gögn sótt 28. nóvember 2026</p>
<h1>Hverjir fá meira út úr færunum?</h1>
<p class="lead">Sumir skila stoðsendingu í hvert sinn sem samherji reimar á sig skóna. Aðrir senda mann einan í gegn og fá klapp á bakið. Hvað munar miklu á stigunum sem leikmenn fá og þeim sem færin gefa tilefni til?</p>
<div class="cards">{''.join(cards)}</div>
<section><h2>Mörk og stoðsendingar</h2>
<p>Hér eru {len(owned)} af {snapshot['squad_outfielders']} útileikmönnum Sölladeildarinnar með tölur fyrir bæði vænt mörk (xG) og væntar stoðsendingar (xA). Einnig má skoða {len(players)-len(owned)} leikmenn á lausu. Jákvætt frávik merkir að mörk og stoðsendingar gáfu fleiri stig en vænta mátti. Neikvætt frávik merkir að þau gáfu færri stig.</p>
<div class="opta-controls"><label>Leikmannahópur <select id="pool"><option value="owned">Í liðum Sölladeildarinnar</option><option value="free">Á lausu</option><option value="all">Allir í töflunni</option></select></label>
<label>Röðun <select id="order"><option value="above">Hæsta frávik fyrst</option><option value="below">Lægsta frávik fyrst</option></select></label>
<label>Leita að leikmanni <input type="search" id="query"></label></div>
<p id="count" aria-live="polite"></p><div id="attack">{field_table}</div></section>
<section><h2>Hvað er mark mikils virði?</h2>
<p>Framherjar og miðjumenn fá níu stig fyrir mark og sex fyrir opinbera stoðsendingu. Varnarmenn fá tíu stig fyrir mark og átta fyrir stoðsendingu. Við reiknum vænt stig á sama hátt, en setjum xG í stað marka og xA í stað stoðsendinga. Leikstaðan miðast við Fantrax-skrá deildarinnar 28. nóvember.</p>
<p>Munurinn ræðst bæði af skotum leikmannsins og því hvernig samherjarnir nýta sendingar hans. Taflan nær aðeins til þessara tveggja stigaflokka. Leikmaður fær til dæmis tvö stig fyrir skot á mark og tvö fyrir lykilsendingu, jafnvel þótt ekkert mark verði úr færinu. Sérstakar fantasíustoðsendingar, stig fyrir varnarleik og frádráttur fyrir misnotað víti falla líka utan samanburðarins.</p>
<p>Frávikin lýsa því sem hefur gerst á tímabilinu. Eitt mark getur hreyft leikmann um mörg sæti, einkum ef hann hefur lítið spilað. Opta-tölurnar eru birtar með einum aukastaf og væntu stigin því nálgun.</p></section>
<section><h2>Hverjir verja meira en vænta má?</h2><p>Við metum markverði út frá skotunum sem þeir fá á sig. Opta metur hversu líklegt hvert skot á mark er til að fara inn eftir að boltinn fer af stað. Sleppi markvörður inn tveimur mörkum færra en búast mátti við jafngildir það um fjórum aukastigum fyrir vörslur í Sölladeildinni.</p>
{keeper_table}<p>Hver varsla gefur tvö stig. Hér metum við aðeins áhrifin á stig fyrir vörslur. Hreint mark gefur átta stig og varin vítaspyrna önnur átta. Til að meta slík viðbótarstig og frádrátt vegna fenginna marka þyrfti að skoða einstaka leiki.</p></section>
<p class="source">Heimildir · Stigareglur Sölladeildarinnar í Fantrax 2026–27 og opinberar Opta-tölur hjá FotMob um <a href="{base}expected_goals/premier-league">vænt mörk</a>, <a href="{base}expected_assists/premier-league">væntar stoðsendingar</a> og <a href="{base}_goals_prevented/premier-league">markvörslu</a>. Hver leikmaður er aðeins tekinn með ef unnt var að para nafnið við leikmann í Fantrax og finna öll gildi sem útreikningurinn krefst.</p>
"""
    before = shell.split('<main',1)[0]
    before = re.sub(r'<title>.*?</title>', '<title>Opta · Sölladeildartíðindi</title>', before)
    before = re.sub(r'<meta name="description"[^>]*>', '<meta name="description" content="Sóknarstig og markvarsla í Sölladeildinni miðað við opinberar Opta-tölur.">', before)
    before = before.replace('<body>', '<link rel="stylesheet" href="/tolfraedi/stats.css"><link rel="stylesheet" href="/opta/opta.css"><body>')
    directory = root/'opta'
    directory.mkdir(exist_ok=True)
    (directory/'index.html').write_text(before+'<main class="wrap opta">'+content+'</main><script src="/myndir/team.js"></script><script src="/opta/filter.js"></script>'+shell.split('</main>',1)[1])
