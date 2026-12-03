from pathlib import Path

root=Path("dist")
post="frettir/dagskrain-fyrir-dom"
teams=[
 ("Boltavörðuheiði",1,6,62,1,15),("Berandi",2,1,59,1,25),("Team villist",2,3,59,1,21),("Fótakurlarinn",4,2,59,0,21),("Fludeskum",5,5,56,1,16),("Hjalteyri FC",6,7,54,0,15),("Mosi frændi",7,4,47,0,18),("Folar Jóns",8,8,38,1,15),("Hekla",9,9,34,1,9),("Tevatnið",10,10,24,0,9)]
def num(n):return f"{n:.1f}".replace(".",",").replace("-","−")
def badge(i):return f'<img class="crest" alt="" src="/myndir/{i}.{"jpg" if i in (6,7) else "webp"}">'
bars=[]; rows=[]
for i,(name,rank,real,w,d,p) in enumerate(teams):
 exp=(3*w+d)/9; diff=p-exp; signed=("+" if diff>0 else "")+num(diff)
 rows.append(f'<tr><td>{"=" if rank==2 else ""}{rank}</td><th scope="row">{badge(i)}{name}</th><td>{w}–{d}–{99-w-d}</td><td>{real}</td><td>{p}</td><td>{num(exp)}</td><td>{signed}</td></tr>')
 bars.append((diff,f'<div class="barrow"><span>{badge(i)}{name}</span><div class="track"><i class="{"pos" if diff>0 else "neg"}" style="width:{abs(diff)/6*47:.2f}%"></i></div><b>{signed}</b></div>'))
bars.sort(reverse=True)
article=f"""
<div class="meta"><strong>GREINING</strong><span>28. nóvember 2026</span><span>1.–11. umferð</span></div>
<section class="hero"><div><h1>Dagskráin fyrir dóm</h1><p class="lead">Boltavörðuheiði er í sjötta sæti. Hefðu allir mætt öllum væri liðið í efsta sæti. Hver ætlar að hringja í lögfræðing?</p><p class="by"><b class="mark">S</b> Íþróttadeild Sölladeildartíðinda</p></div>
<figure class="pitch"><div class="pitchlines"></div><figcaption>HAPP OG HRAKFÖLL <span>● &nbsp; 11 UMFERÐIR</span></figcaption><div class="versus">
<div>{badge(1)}<b>+5,2</b><strong>Berandi</strong></div><div>{badge(0)}<b>−5,8</b><strong>Boltavörðuheiði</strong></div></div><small>Munur á stigum og allramótsstigum</small></figure></section>
<div class="columns"><aside><b>Í fréttinni</b><a href="#drottning">Heppni Beranda</a><a href="#kaera">Kæra af heiðinni</a><a href="#folar">Folarnir sleppa</a><a href="#myndrit">Heppnismælirinn</a><a href="#tafla">Stigataflan</a></aside><div class="story">
<p class="intro">Hvað ef allir mættu öllum í hverri viku? Þá gæti maður loksins kennt sjálfum sér um tapið. Við reiknuðum stöðuna eftir fyrstu ellefu umferðirnar upp á nýtt. Berandi má þakka fyrir að við ráðum engu um stigatöfluna.</p>
<h2 id="drottning">Berandi fær óskamótherjann</h2><p>Berandi skoraði 90,5 stig í fjórðu umferð. Sjö af níu mótherjum hefðu unnið Beranda þá vikuna. En hver kom í heimsókn? Tevatnið með sín 68,5 stig. Þrjú stig í hús. Það borgar sig að þekkja manninn sem raðar niður leikjunum.</p>
<p>Í áttundu og elleftu umferð skoraði Berandi reyndar flest stig allra liða. Þar á liðið sjálft allan heiðurinn. Eftir ellefu umferðir hefur Berandi samt fengið <strong>5,2 stig umfram það</strong> sem búast mætti við ef dregið væri um mótherja. Það er víst óhætt að senda manninum jólakort.</p>
<h2 id="kaera">Boltavörðuheiði fær erfiða mótherja</h2><p>Ef Boltavörðuheiði kærði leikjadagskrána þyrfti liðið ekki að leita lengi að dæmum. Í annarri umferð skoraði Boltavörðuheiði 118,75 stig en Hjalteyri hafði samt betur með tveggja stiga mun.</p>
<p>Viku síðar skoraði Boltavörðuheiði 121 stig. Það hefði dugað til sigurs gegn sjö af níu mótherjum. En hver beið hinum megin á vellinum? Mosi frændi með 128,5 stig. Það var hæsta stigatala umferðarinnar. Eftir ellefu umferðir er Boltavörðuheiði tíu stigum á eftir Beranda. Hefðu allir mætt öllum væri Boltavörðuheiði <em>einu stigi á undan Beranda</em>.</p>
<h2 id="folar">Folarnir sleppa með skrekkinn</h2><p>Í sjöttu umferð skoruðu Folar Jóns 91,5 stig. Það hefði dugað til sigurs gegn tveimur liðum. Annað þeirra var Tevatnið. Hverjum ætli Folarnir hafi mætt? Viku síðar skoruðu þeir 151,25 stig og hefðu getað boðið allri deildinni byrginn í einu.</p>
<p>Og hvar enda Folar Jóns? Í áttunda sæti í báðum töflunum. Eftir 99 samanburði finnum við þá nákvæmlega þar sem við skildum við þá.</p>
</div></div>
<section class="stats" id="myndrit"><h2>Heppnismælirinn</h2><p>Hve miklu munaði um leikjadagskrána? Jákvæð tala merkir að liðið fékk fleiri stig en búast mætti við ef dregið væri um mótherja í hverri umferð.</p><div class="legend"><span>● &nbsp; Óheppni</span><span>● &nbsp; Heppni</span></div>{''.join(b for _,b in bars)}</section>
<section id="tafla"><h2>Stigataflan úr hliðarheiminum</h2><p>Fyrir hverja umferð reiknum við hve mörg stig hvert lið hefði fengið að meðaltali gegn hinum níu liðunum. Summan af þessum meðaltölum gefur allramótsstig liðsins. <a href="/saga/#allramotsstig">Sjá hvernig stigin eru reiknuð í deild með tíu eða tólf liðum.</a> Hér miðast taflan við fyrstu ellefu umferðirnar, alls 99 samanburði fyrir hvert lið. <a href="/tolfraedi/#hlidarheimurinn">Sjá nýjustu stöðuna í hliðarheiminum.</a> Berandi og Team villist deila öðru sæti.</p><div class="scroll" tabindex="0" aria-label="Stigatafla sem má fletta til hliðar"><table><thead><tr><th>Sæti</th><th>Lið</th><th>S–J–T</th><th>Sæti í deild</th><th>Stig</th><th>Allramótsstig</th><th>Munur</th></tr></thead><tbody>{''.join(rows)}</tbody></table></div><details><summary>Hvernig reiknuðum við þetta?</summary><p>Við notuðum lokatölur Fantrax eftir sjálfvirkar innáskiptingar og bárum stig hvers liðs saman við stig hinna níu í sömu umferð. Sigur gefur þrjú stig, jafntefli eitt og tap ekkert. Til að fá allramótsstigin deilum við samanlögðum stigum úr þessum 99 viðureignum með níu. Í síðasta dálkinum drögum við allramótsstigin frá stigunum. S–J–T stendur fyrir sigra, jafntefli og töp.</p></details><p class="source">Heimild: <a href="https://www.fantrax.com/fantasy/league/8qomzc1pmr4opt2u/standings;view=SCHEDULE">Úrslit Sölladeildarinnar á Fantrax</a></p></section>
"""
schedule_description = 'Hver græðir á leikjadagskránni í Sölladeildinni? Við reiknum út hvernig taflan liti út ef öll tíu liðin mættust í hverri umferð.'
html=f'''<!doctype html><html lang="is"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dagskráin fyrir dóm · Sölladeildartíðindi</title><meta name="description" content="{schedule_description}"><link rel="stylesheet" href="/style.css"><body><header><div class="wrap head"><a class="brand" href="/">Sölladeildartíðindi<span>.</span></a><div>ÍÞRÓTTAFRÉTTIR <b>/</b> 2026–27</div></div></header><nav></nav><main class="wrap"><article>{article}</article></main><footer><div class="wrap"><strong>Sölladeildartíðindi.</strong><span>Keppnistímabilið 2026–27</span></div></footer></body></html>'''
(root/post).mkdir(parents=True,exist_ok=True)
(root/post/'index.html').write_text(html)
opener_slug = "frettir/hver-tekur-hornid"
opener_title = "Hver tekur hornið?"
opener = Path(__file__).with_name("opener.html").read_text()
opener_link = f'<h2><a href="/{opener_slug}/">{opener_title}</a></h2>'
draft_title = "McGinn fór á vitlausa bryggju"
draft_path = "frettir/draftid-2026"
draft_dir = root / draft_path
draft_dir.mkdir(parents=True, exist_ok=True)
draft = Path(__file__).with_name("draft_news.html").read_text()
draft_description = "Bruno fór fyrstur og Wood síðastur. Á Hjalteyri vantar einn Skota."
def draft_metadata(page):
    page = page.replace("<title>Dagskráin fyrir dóm ·", f"<title>{draft_title} ·")
    return page.replace(schedule_description, draft_description)

draft_story = draft.replace("{headline}", f"<h1>{draft_title}</h1>")
(draft_dir/"index.html").write_text(draft_metadata(html.replace(f"<article>{article}</article>", draft_story)))
draft_link = f'<h2><a href="/{draft_path}/">{draft_title}</a></h2>'
older_stories = opener.replace("{headline}", opener_link) + draft.replace("{headline}", draft_link)
weekend_slug = "frettir/eitt-stig-skilur-lidin-ad"
weekend_title = "Mosi fékk þrefalt borgað fyrir sama núllið"
weekend_lead = ("Boltavörðuheiði er 70,25 stigum undir gegn Mosa frænda. Samt hefur enginn í byrjunarliðinu stigið feilspor. "
                "Enginn hefur heldur stigið inn á völlinn.")
weekend = Path(__file__).with_name("weekend_preview.html").read_text().replace("{lead}", weekend_lead)
weekend_dir = root / weekend_slug
weekend_dir.mkdir(parents=True, exist_ok=True)
weekend_story = weekend.replace("{headline}", f"<h1>{weekend_title}</h1>")
weekend_page = html.replace(f"<article>{article}</article>", weekend_story)
weekend_page = weekend_page.replace("Dagskráin fyrir dóm ·", f"{weekend_title} ·", 1)
weekend_page = weekend_page.replace(schedule_description, weekend_lead, 1)
(weekend_dir / "index.html").write_text(weekend_page)
recap_slug = "frettir/berandi-helt-toppsaetinu"
recap_title = "Berandi tapaði öllu nema toppsætinu"
recap = Path(__file__).with_name("umferd-12.html").read_text()
recap_lead = recap.split('<p class="lead">', 1)[1].split("</p>", 1)[0]
recap_dir = root / recap_slug
recap_dir.mkdir(parents=True, exist_ok=True)
recap_page = html.replace(f"<article>{article}</article>", recap.replace("{headline}", f"<h1>{recap_title}</h1>"))
(recap_dir / "index.html").write_text(recap_page.replace("Dagskráin fyrir dóm ·", recap_title + " ·", 1)
                                      .replace(schedule_description, recap_lead, 1))

round13_slug = "frettir/savio-i-ulpunni"
round13_title = "Maður kvöldsins má helst ekki spila"
round13 = Path(__file__).with_name("umferd-13-fyrir-lokaleik.html").read_text()
round13_lead = round13.split('<p class="lead">', 1)[1].split("</p>", 1)[0]
round13_dir = root / round13_slug
round13_dir.mkdir(parents=True, exist_ok=True)
round13_story = round13.replace("{headline}", f"<h1>{round13_title}</h1>")
round13_page = html.replace(f"<article>{article}</article>", round13_story)
(round13_dir / "index.html").write_text(round13_page.replace("Dagskráin fyrir dóm ·", round13_title + " ·", 1)
                                        .replace(schedule_description, round13_lead, 1))

def teaser(story, slug, title, heading):
    intro = story.split('</p>', 1)[0] + '</p></article>'
    return intro.replace('{headline}', f'<{heading}><a href="/{slug}/">{title}</a></{heading}>')

latest = teaser(round13, round13_slug, round13_title, "h1").replace("</article>",
    f'<p><a href="/{round13_slug}/">Lestu stöðuna fyrir lokaleikinn</a></p></article>')
recap_intro = teaser(recap, recap_slug, recap_title, "h2")
weekend_intro = teaser(weekend, weekend_slug, weekend_title, "h2")
schedule_intro = (f'<article class="season-opener"><div class="meta"><strong>GREINING</strong>'
                  f'<time datetime="2026-11-28">28. nóvember 2026</time></div>'
                  f'<h2><a href="/{post}/">Dagskráin fyrir dóm</a></h2>'
                  f'<p>{schedule_description}</p></article>')
front = html.replace(f"<article>{article}</article>", latest + recap_intro + weekend_intro + schedule_intro + older_stories)
front = front.replace("<title>Dagskráin fyrir dóm · Sölladeildartíðindi</title>", "<title>Sölladeildartíðindi</title>")
(root/"index.html").write_text(front.replace(schedule_description, round13_lead, 1))
opener_directory = root / opener_slug
opener_directory.mkdir(parents=True, exist_ok=True)
opener_page = html.replace(f"<article>{article}</article>", opener.replace('{headline}', f'<h1>{opener_title}</h1>'))
opener_page = opener_page.replace('Dagskráin fyrir dóm ·', opener_title + ' ·').replace(
    schedule_description,
    'Upphitun fyrir fyrstu umferð Sölladeildarinnar eftir draftið 2026.')
(opener_directory/'index.html').write_text(opener_page)

from navigation import update_navigation
from team_pages import build_team_pages
from opta import build_opta
build_team_pages(root, html)
build_opta(root, html)
update_navigation(root)

from cup_squads import build_cup_squads
build_cup_squads(root)

from server.build_worker import build_worker
build_worker()
