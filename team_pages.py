"""Build club profiles from the same records as the league tables."""
from collections import defaultdict
from html import escape
from pathlib import Path
from lineup import render_lineup, render_pitch
import json
import re
import unicodedata


def slug(name):
    letters = name.lower().translate(str.maketrans({'ð':'d','þ':'th','æ':'ae'}))
    ascii_name = unicodedata.normalize('NFKD', letters).encode('ascii','ignore').decode()
    return re.sub('[^a-z0-9]+', '-', ascii_name).strip('-')


def table(headers, rows):
    head = ''.join(f'<th scope="col">{h}</th>' for h in headers)
    body = ''.join('<tr>' + ''.join(f'<td>{cell}</td>' for cell in row) + '</tr>' for row in rows)
    return f'<div class="scroll" tabindex="0"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>'


def build_team_pages(root, shell):
    def load(path):
        return json.loads((root / path / 'gogn.json').read_text())
    history, draft, stats = load('saga'), load('nylidaval'), load('tolfraedi')
    snapshot = json.loads(Path(__file__).with_name('lineups.json').read_text())
    current = set(stats['teams'][-1])
    # Serve the same dated formation on the club profile and in the stats team's view.
    pitch_templates = ''.join(f'<template data-team-pitch="{escape(n)}">{render_pitch(snapshot,n)}</template>'
                              for n in sorted(current))
    stats_page = root / 'tolfraedi' / 'index.html'
    stats_html = stats_page.read_text()
    stats_html, count = re.subn(r'<!-- team pitches -->.*?<!-- end team pitches -->',
                                lambda _: '<!-- team pitches -->' + pitch_templates + '<!-- end team pitches -->',
                                stats_html, count=1, flags=re.S)
    if not count:
        raise ValueError('Missing lineup template location on the statistics page')
    stats_page.write_text(stats_html)
    names = sorted(current | {r['manager'] for r in history} | {r['team'] for r in draft})
    photos = dict(re.findall(r"'([^']+)': '([^']+)'", (root/'myndir/team.js').read_text()))
    paths = {n:'/lid/'+slug(n)+'/' for n in names}
    aliases = dict(paths)
    for r in history:
        assert aliases.setdefault(r['team'],paths[r['manager']]) == paths[r['manager']]
    for alias, name in {'Tevatninu':'Tevatnið','Tevatnsins':'Tevatnið','Heklu':'Hekla','Hjalteyri':'Hjalteyri FC','Beranda':'Berandi','Folarnir':'Folar Jóns','Fótakurlaranum':'Fótakurlarinn'}.items():
        aliases[alias] = paths[name]
    (root/'myndir/team-paths.js').write_text('const fantasyTeamPaths = '+json.dumps(aliases,ensure_ascii=False,indent=2)+';\n')

    def badge(name):
        if name in photos:
            return f'<img class="team-avatar" alt="" src="/myndir/{photos[name]}">'
        words = name.split()
        initials = words[0][0]+words[-1][0] if len(words)>1 else name[:2]
        return f'<span class="team-avatar" aria-hidden="true">{escape(initials.upper())}</span>'

    def write(path, title, content):
        directory = root/path.strip('/')
        directory.mkdir(exist_ok=True,parents=True)
        page = shell.split('<main',1)[0]+'<main class="wrap team-page">'+content+'</main>'+shell.split('</main>',1)[1]
        page = re.sub('<title>.*?</title>', '<title>'+escape(title)+' · Sölladeildartíðindi</title>',page)
        page = re.sub('<meta name="description"[^>]+>', '',page)
        (directory/'index.html').write_text(page)

    def player(name,club):
        crest = f'<img src="/epl/{club}.png" alt="{club}">' if re.fullmatch('[A-Z]+',club) and (root/'epl'/f'{club}.png').exists() else ''
        return f'<span class="epl-player">{crest}{escape(name)}</span>'

    index = '<h1>Lið Sölladeildarinnar</h1>'
    for heading, group in [('Liðin í vetur',current),('Eldri lið',set(names)-current)]:
        index += f'<h2>{heading}</h2><ul class="team-list">'+''.join(f'<li><a class="fantasy-team" href="{paths[n]}">{badge(n)}{escape(n)}</a></li>' for n in names if n in group)+'</ul>'
    write('/lid/','Lið Sölladeildarinnar',index)
    for n in names:
        content = f'<h1 class="fantasy-team">{badge(n)}{escape(n)}</h1>'
        if n in current:
            content += render_lineup(snapshot,n,player,table)
        seasons = sorted((r for r in history if r['manager']==n), key=lambda r:-r['season'])
        content += '<h2>Árangur eftir tímabilum</h2>'+table(['Tímabil','Liðsheiti','Sigrar','Jafntefli','Töp','Stig'],[(r['season'],escape(r['team']),r['wins'],r['draws'],r['losses'],r['points']) for r in seasons])
        picks = defaultdict(list)
        for r in draft:
            if r['team']==n:
                picks[r['year']].append(r)
        if picks:
            content += '<h2>Leikmenn valdir í draftinu</h2>'
        for year in sorted(picks,reverse=True):
            content += f'<details><summary>{year}–{str(year+1)[-2:]}</summary>'+table(['Röð í draftinu','Leikmaður','Leikstaða'],[(r['pick'],player(r['player'],r['club']),escape(r['pos'])) for r in sorted(picks[year],key=lambda r:r['pick'])])+'</details>'
        write(paths[n],n,content)
