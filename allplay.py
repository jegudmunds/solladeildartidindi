"""Update archive all-play points from completed weekly fantasy scores."""
import csv
import json
import sqlite3
from fractions import Fraction
from pathlib import Path

def update(root):
    archive = root / 'saga'
    standings = json.loads((archive/'gogn.json').read_text())
    weeks = json.loads((root/'tolfraedi/gogn.json').read_text())['teams']
    for row in standings:
        if row['season'] != 2026:
            continue
        assert len(weeks) == sum(row[k] for k in ('wins','draws','losses'))
        total = Fraction()
        for scores in weeks:
            score = scores[row['team']]
            others = [v for name,v in scores.items() if name != row['team']]
            total += Fraction(sum(3 if score > v else int(score == v) for v in others),len(others))
        row['allplay'] = float(total)
    (archive/'gogn.json').write_text(json.dumps(standings,ensure_ascii=False,separators=(',',':')))
    with (archive/'solladeild.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=standings[0])
        writer.writeheader()
        writer.writerows(standings)
    with sqlite3.connect(archive/'solladeild.sqlite') as db:
        if 'allplay' not in {r[1] for r in db.execute('pragma table_info(standings)')}:
            db.execute('alter table standings add column allplay real')
        db.executemany('''update standings set wins=:wins, draws=:draws, losses=:losses,
            points=:points, scored=:scored, against=:against, allplay=:allplay
            where season=:season and manager=:manager''', [r for r in standings if r['season']==2026])

if __name__ == '__main__':
    update(Path(__file__).resolve().parent/'dist')
