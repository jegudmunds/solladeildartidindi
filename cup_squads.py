"""Publish the five top scorers on each current Fantrax roster for the arcade."""
import json
from pathlib import Path


def build_cup_squads(root):
    snapshot = json.loads(Path(__file__).with_name('lineups.json').read_text())
    clubs = {}
    for team, roster in snapshot['teams'].items():
        ranked = sorted(roster, key=lambda p: (-p['points'], p['name']))
        clubs[team] = [{key: player[key] for key in ('name', 'position', 'points')}
                       for player in ranked[:5]]
        if len(clubs[team]) != 5:
            raise ValueError(f'{team} needs five players for Sollabikarinn')
    data = json.dumps({'date': snapshot['date'], 'clubs': clubs}, ensure_ascii=False, indent=2)
    (root / 'bikar' / 'squads.js').write_text('export const snapshot = ' + data + ';\n')


if __name__ == '__main__':
    build_cup_squads(Path(__file__).resolve().parent / 'dist')
