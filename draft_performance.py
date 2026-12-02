"""Refresh the draft-page data from the seven Fantrax-Players-…-YYZZ.csv exports.

Run from any directory: python draft_performance.py <export-directory>.
The ongoing season uses the latest Fantrax season totals.
"""
import csv
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean

PAGE = Path(__file__).resolve().parent / 'dist' / 'nylidaval'
CURRENT = 2026
POSITIONS = 'FMDG'


def read_players(path):
    with path.open(encoding='utf-8-sig', newline='') as stream:
        rows = list(csv.DictReader(stream))
    by_id = {}
    ranks = {}
    for index, row in enumerate(sorted(rows, key=lambda r: -float(r['FPts'])), 1):
        points = float(row['FPts'])
        pid = row['ID'].strip('*')
        if not pid or pid in by_id:
            raise ValueError(f'{path.name}: repeated or empty player ID {pid}')
        by_id[pid] = dict(fp=points, rank=ranks.setdefault(points, index),
                          pos=row['Position'], name=row['Player'])
    return by_id


def collect(exports):
    picks = json.loads((PAGE / 'gogn.json').read_text())
    by_year = defaultdict(list)
    for pick in picks:
        by_year[pick['year']].append(pick)
    pools = {}
    for path in exports.glob('Fantrax-Players-*.csv'):
        match = re.search(r'-(\d\d)(\d\d)$', path.stem)
        if not match or int(match[2]) != int(match[1]) + 1:
            continue
        year = 2000 + int(match[1])
        if year in pools:
            raise ValueError(f'Two player exports for {year}')
        pools[year] = read_players(path)
    if by_year.keys() != pools.keys():
        raise ValueError('Each draft season needs exactly one points export.')
    for year, batch in by_year.items():
        rounds = defaultdict(list)
        for p in batch:
            stat = pools[year].get(p['pid'])
            p['points'] = stat['fp'] if stat else None
            p['finish'] = stat['rank'] if stat else None
            rounds[p['round']].append(p)
        for group in rounds.values():
            base = mean(p['points'] for p in group if p['points'] is not None)
            zero_base = mean(p['points'] or 0 for p in group)
            for p in group:
                p['surplus'] = None if p['points'] is None else p['points'] - base
                p['zero'] = (p['points'] or 0) - zero_base
    return picks, pools


def manager_table(rows):
    groups = defaultdict(list)
    for p in rows:
        groups[p['team']].append(p)
    result = []
    for name, group in groups.items():
        valid = [p for p in group if p['surplus'] is not None]
        seasons = defaultdict(list)
        for p in valid:
            seasons[p['year']].append(p['surplus'])
        exact = [p['exact'] for p in valid if 'exact' in p]
        result.append(dict(team=name, picks=len(group), n=len(valid), seasons=len(seasons),
                           positive=sum(mean(a) > 0 for a in seasons.values()),
                           points=mean(p['points'] for p in valid),
                           surplus=mean(p['surplus'] for p in valid),
                           zero=mean(p['zero'] for p in group),
                           exact=mean(exact) if exact else None,
                           stars=sum(p['finish'] <= 24 for p in valid)))
    return sorted(result, key=lambda r: -r['surplus'])


def position_table(years, picks, pools):
    early = Counter()
    best = Counter()
    matched = defaultdict(list)
    for year in years:
        batch = [p for p in picks if p['year'] == year]
        opening = [p for p in batch if p['round'] <= 2]
        early.update(p['pos'] for p in opening)
        best.update(v['pos'] for v in pools[year].values() if v['rank'] <= len(opening))
        for p in batch:
            if p['surplus'] is not None:
                matched[p['pos']].append(p)
    result = []
    for pos in POSITIONS:
        stages = []
        for start in (1, 5, 9, 13):
            segment = [p['surplus'] for p in matched[pos] if start <= p['round'] < start+4]
            stages.append([len(segment), mean(segment) if segment else None])
        result.append(dict(pos=pos, early=early[pos], elite=best[pos], stages=stages,
                           avg=mean(p['surplus'] for p in matched[pos])))
    return result


def main(exports):
    picks, pools = collect(exports)
    full = sorted(y for y in pools if y < CURRENT)
    past = [p for p in picks if p['year'] in full]
    slots = defaultdict(list)
    for p in past:
        if p['surplus'] is not None:
            slots[p['pick']].append(p)
    for slot in slots.values():
        for p in slot:
            others = [o['surplus'] for o in slot if o['year'] != p['year']]
            p['exact'] = p['surplus'] - mean(others)
    summary = {}
    for key, years in [('all', full), *((str(y), [y]) for y in sorted(pools))]:
        rows = [p for p in picks if p['year'] in years]
        summary[key] = dict(managers=manager_table(rows), positions=position_table(years, picks, pools))
    # Write internal sensitivity calculations only as team aggregates.
    for p in picks:
        p.pop('zero')
        p.pop('exact', None)
        if p['surplus'] is not None:
            p['surplus'] = round(p['surplus'], 4)
    for file, data in [('gogn.json', picks), ('draftmat.json', summary)]:
        (PAGE / file).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
