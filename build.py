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
<section class="hero"><div><h1>Dagskráin fyrir dóm</h1><p class="lead">Boltavörðuheiði er í sjötta sæti. Við skiptum um leikjadagskrá og liðið varð efst. Einhver nái í lögfræðing.</p><p class="by"><b class="mark">S</b> Íþróttadeild Sölladeildartíðinda</p></div>
<figure class="pitch"><div class="pitchlines"></div><figcaption>HAPP OG HRAKFÖLL <span>● &nbsp; 11 UMFERÐIR</span></figcaption><div class="versus">
<div>{badge(1)}<b>+5,2</b><strong>Berandi</strong></div><div>{badge(0)}<b>−5,8</b><strong>Boltavörðuheiði</strong></div></div><small>Deildarstig umfram eða undir væntingum</small></figure></section>
<div class="columns"><aside><b>Í fréttinni</b><a href="#drottning">Heppni Beranda</a><a href="#kaera">Kæra af heiðinni</a><a href="#folar">Folarnir sleppa</a><a href="#myndrit">Heppnismælirinn</a><a href="#tafla">Stigataflan</a></aside><div class="story">
<p class="intro">Hvað ef allir mættu öllum í hverri viku? Þá gæti maður loksins kennt sjálfum sér um tapið. Við prófuðum þetta á fyrstu ellefu umferðum Sölladeildarinnar. Berandi má þakka fyrir að tilraunin hefur engin áhrif á opinberu töfluna.</p>
<h2 id="drottning">Berandi fær óskamótherjann</h2><p>Í fjórðu umferð skilaði Berandi inn 90,5 stigum. Sjö af níu mögulegum mótherjum hefðu tekið við gjöfinni og kvittað fyrir. Hver bankaði upp á? Tevatnið, með 68,5. Þrjú stig í hús. Það hlýtur að vera gott að þekkja mann í leikjaskrárnefndinni.</p>
<p>Reyndar skoraði Berandi mest allra í áttundu og elleftu umferð. Þar má leikjadagskráin alveg hætta að taka heiðurinn. En yfir tímabilið hefur hún fært liðinu <strong>5,2 deildarstig umfram væntingar</strong>. Jólakortið skrifar sig sjálft.</p>
<h2 id="kaera">Boltavörðuheiði leggur fram gögn</h2><p>Fylgiskjal A er þriðja umferð. Boltavörðuheiði skoraði 121 stig og hefði unnið sjö lið. Á hinum vallarhelmingnum stóð hins vegar Mosi frændi með 128,5 og hæsta skor umferðarinnar. Það er nú meira hvað frændfólk getur verið fyrir manni.</p>
<p>Fylgiskjal B er önnur umferð. Þar dugðu 118,75 stig til að tapa með tveimur gegn Hjalteyri. Eftir ellefu umferðir er Boltavörðuheiði tíu deildarstigum á eftir Beranda. Ef allir mæta öllum er heiðin <em>einu stigi á undan</em>. Kærunefndinni er bent á að taka með sér nesti.</p>
<h2 id="folar">Folarnir sleppa með skrekkinn</h2><p>Folar Jóns skoruðu 91,5 í sjöttu umferð. Það dugði gegn nákvæmlega tveimur liðum. Annað þeirra var Tevatnið. Lesendur mega giska einu sinni á andstæðinginn. Viku síðar skoruðu Folarnir hins vegar 151,25 og hefðu getað boðið allri deildinni í einu.</p>
<p>Uppskeran? Áttunda sæti hér. Áttunda sæti í hliðarheiminum. Eftir 99 samanburði hefur vísindunum loksins tekist að staðfesta hvar Folar Jóns eru.</p>
</div></div>
<section class="stats" id="myndrit"><h2>Heppnismælirinn</h2><p>Munurinn á fengnum deildarstigum og væntum stigum með handahófskenndum mótherja.</p><div class="legend"><span>● &nbsp; Óheppni</span><span>● &nbsp; Heppni</span></div>{''.join(b for _,b in bars)}</section>
<section id="tafla"><h2>Stigataflan úr hliðarheiminum</h2><p>Allramótsstig eru meðaltal deildarstiga gegn öllum mögulegum mótherjum í hverri umferð, lögð saman yfir tímabilið. <a href="/saga/#allramotsstig">Sjá formúlu og dæmi fyrir 10 og 12 lið.</a> 99 viðureignir á lið. Berandi og Team villist deila öðru sæti.</p><div class="scroll" tabindex="0" aria-label="Stigatafla, flettanleg til hliðar"><table><thead><tr><th>Sæti</th><th>Lið</th><th>S–J–T</th><th>Raunsæti</th><th>Deildarstig</th><th>Allramótsstig</th><th>Munur</th></tr></thead><tbody>{''.join(rows)}</tbody></table></div><details><summary>Hvernig reiknuðum við þetta?</summary><p>Við bárum lokaskor hvers liðs saman við skor hinna níu í sömu umferð, með sjálfvirkum innáskiptingum Fantrax. Sigur gefur þrjú stig, jafntefli eitt og tap ekkert. Allramótsstig eru samanlögð stig úr þessum 99 viðureignum deilt með níu. Munurinn sýnir hve mörgum stigum meira eða minna liðið fékk gegn raunverulegum mótherjum sínum. S–J–T stendur fyrir sigra, jafntefli og töp.</p></details><p class="source">Heimild: <a href="https://www.fantrax.com/fantasy/league/8qomzc1pmr4opt2u/standings;view=SCHEDULE">Úrslit Sölladeildarinnar á Fantrax</a></p></section>
"""
html=f'''<!doctype html><html lang="is"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dagskráin fyrir dóm · Sölladeildartíðindi</title><meta name="description" content="Hver græðir á leikjadagskránni í Sölladeildinni? Öll tíu liðin mætast í hverri umferð í nýrri stigatöflu."><link rel="stylesheet" href="/style.css"><body><header><div class="wrap head"><a class="brand" href="/">Sölladeildartíðindi<span>.</span></a><div>ÍÞRÓTTAFRÉTTIR <b>/</b> 2026–27</div></div></header><nav></nav><main class="wrap"><article>{article}</article></main><footer><div class="wrap"><strong>Sölladeildartíðindi.</strong><span>Keppnistímabilið 2026–27</span></div></footer></body></html>'''
(root/post).mkdir(parents=True,exist_ok=True)
(root/post/'index.html').write_text(html)
opener_slug = "frettir/hver-tekur-hornid"
opener_title = "Hver tekur hornið?"
opener = Path(__file__).with_name("opener.html").read_text()
opener_link = f'<h2><a href="/{opener_slug}/">{opener_title}</a></h2>'
(root/'index.html').write_text(html.replace('</main>', opener.replace('{headline}', opener_link) + '</main>'))
opener_directory = root / opener_slug
opener_directory.mkdir(parents=True, exist_ok=True)
opener_page = html.replace(f"<article>{article}</article>", opener.replace('{headline}', f'<h1>{opener_title}</h1>'))
opener_page = opener_page.replace('Dagskráin fyrir dóm ·', opener_title + ' ·').replace(
    'Hver græðir á leikjadagskránni í Sölladeildinni? Öll tíu liðin mætast í hverri umferð í nýrri stigatöflu.',
    'Upphitun fyrir fyrstu umferð Sölladeildarinnar eftir draftið 2026.')
(opener_directory/'index.html').write_text(opener_page)

from navigation import update_navigation
update_navigation(root)
