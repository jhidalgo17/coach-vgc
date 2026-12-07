#!/usr/bin/env python3
"""Daily metagame update for Coach VGC.

Reads public tournament results from the Limitless API (play.limitlesstcg.com/api),
keeps the tournaments of the current regulation, and rewrites in docs/data.json:
  - sets:  usage % and most common moves/items/abilities per Pokemon (all, Bo1, Bo3)
  - teams: top 3 of the biggest recent tournaments, tagged Bo1/Bo3
Everything else in data.json (roster, moves, names, user's own team) is kept.
"""
import json, re, sys, time, os, datetime as dt
from collections import Counter, defaultdict
from urllib.request import Request, urlopen

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'docs', 'data.json')
CFG = json.load(open(os.path.join(ROOT, 'scripts', 'config.json'), encoding='utf8'))
API = 'https://play.limitlesstcg.com/api'
UA = {'User-Agent': 'coach-vgc-updater (github.com; daily, low volume)'}
norm = lambda s: re.sub(r'[^a-z0-9]', '', str(s).lower())


def get(path, fixtures=None):
    if fixtures is not None:
        return fixtures[path]
    for attempt in range(3):
        try:
            with urlopen(Request(API + path, headers=UA), timeout=30) as r:
                data = json.loads(r.read().decode('utf8'))
            time.sleep(1.2)  # be gentle with a free public API
            return data
        except Exception as e:  # noqa: BLE001
            print('retry', path, e, file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError('API unreachable: ' + path)


def mode_of(details):
    modes = [p.get('mode', '') for p in details.get('phases', [])]
    if not modes:
        return 'Bo3', ''
    if all(m == 'BO1' for m in modes):
        return 'Bo1', ''
    if modes[0] == 'BO1':
        return 'Bo1', 'suizo Bo1, top cut Bo3'
    return 'Bo3', ''


def is_current_reg(t, standings, new_species):
    name = t.get('name', '')
    if re.search(CFG['name_regex'], name, re.I):
        return True
    if re.search(CFG['exclude_regex'], name, re.I):
        return False
    teams = [p.get('decklist') or [] for p in standings]
    teams = [x for x in teams if x]
    if not teams:
        return False
    hits = sum(1 for tm in teams if any(norm(m.get('id')) in new_species for m in tm))
    return hits / len(teams) >= CFG['new_species_share']


def run(fixtures=None, today=None):
    D = json.load(open(DATA, encoding='utf8'))
    legal = {m['id'] for m in D['mons']}
    megas_by_item = {m['item']: m for m in D['megas']}
    new_species = set(CFG['new_species'])
    today = today or dt.datetime.now(dt.timezone.utc)
    start = max(dt.datetime.fromisoformat(CFG['regulation_start']), today - dt.timedelta(days=CFG['usage_days']))
    recent = today - dt.timedelta(days=CFG['teams_days'])

    tours = get(f"/tournaments?game=VGC&limit={CFG['list_limit']}", fixtures)
    tours = [t for t in tours if t.get('players', 0) >= CFG['min_players']
             and dt.datetime.fromisoformat(t['date'].replace('Z', '+00:00')) >= start]
    tours.sort(key=lambda t: -t['players'])
    tours = tours[:CFG['max_tournaments']]

    agg = {k: defaultdict(lambda: {'n': 0, 'mv': Counter(), 'it': Counter(), 'ab': Counter(), 'nat': Counter(), 'tm': Counter()}) for k in ('all', 'Bo1', 'Bo3')}
    nteams = Counter()
    picked, unknown, used_tours = [], Counter(), []
    for t in tours:
        st = get(f"/tournaments/{t['id']}/standings", fixtures)
        if not is_current_reg(t, st, new_species):
            continue
        det = get(f"/tournaments/{t['id']}/details", fixtures)
        fmt, note = mode_of(det)
        used_tours.append(t)
        for p in st:
            team = p.get('decklist') or []
            ids = [norm(m.get('id')) for m in team]
            if len(team) != 6 or any(i not in legal for i in ids):
                for i in ids:
                    if i not in legal:
                        unknown[i] += 1
                continue
            for key in ('all', fmt):
                nteams[key] += 1
                for m, i in zip(team, ids):
                    g = agg[key][i]
                    g['n'] += 1
                    g['mv'].update(norm(x) for x in m.get('attacks') or [])
                    g['it'][norm(m.get('item') or '')] += 1
                    g['ab'][norm(m.get('ability') or '')] += 1
                    g['nat'][norm(m.get('nature') or '')] += 1
                    g['tm'].update(j for j in ids if j != i)
        dtour = dt.datetime.fromisoformat(t['date'].replace('Z', '+00:00'))
        if dtour >= recent:
            for p in sorted(st, key=lambda x: x.get('placing') or 999)[:CFG['top_per_tournament']]:
                team = p.get('decklist') or []
                if len(team) != 6 or any(norm(m.get('id')) not in legal for m in team):
                    continue
                rec = p.get('record') or {}
                picked.append(dict(ev=t['name'], date=dtour.strftime('%d-%m'), players=t['players'], place=p.get('placing') or 0,
                                   player=p.get('name') or p.get('player'), rec=f"{rec.get('wins', 0)}-{rec.get('losses', 0)}-{rec.get('ties', 0)}",
                                   url=f"https://play.limitlesstcg.com/tournament/{t['id']}/player/{p.get('player')}/teamlist",
                                   fmt=fmt, note=note, src='limitless', mons=[to_mon(D, m) for m in team]))

    if nteams['all'] < CFG['min_teams']:
        print(f"Only {nteams['all']} teams found; keeping previous data.", file=sys.stderr)
        return False

    sets = {}
    for i, g in agg['all'].items():
        n = g['n']
        pct = lambda c: [[k, round(100 * v / n)] for k, v in c.most_common(8) if k]
        it = g['it'].most_common(1)[0]
        rec = dict(u=round(100 * n / nteams['all'], 1), n=n, src='limitless',
                   u1=round(100 * agg['Bo1'][i]['n'] / nteams['Bo1'], 1) if nteams['Bo1'] else None,
                   u3=round(100 * agg['Bo3'][i]['n'] / nteams['Bo3'], 1) if nteams['Bo3'] else None,
                   mv=[x for x in pct(g['mv']) if x[0] in D['moves']], it=[it[0], round(100 * it[1] / n)],
                   ab=[g['ab'].most_common(1)[0][0], round(100 * g['ab'].most_common(1)[0][1] / n)],
                   nat=[g['nat'].most_common(1)[0][0], round(100 * g['nat'].most_common(1)[0][1] / n)],
                   tm=[k for k, _ in g['tm'].most_common(4)])
        mg = megas_by_item.get(it[0])
        if mg and it[1] / n >= 0.5:
            rec['mega'] = mg['id']
        sets[i] = rec
    for k in [x for s in sets.values() for x in [s['it'][0]]]:
        if k and k not in D['items']:
            D['items'][k] = k
            D['itEn'][k] = k

    # dedupe teams (same player + same six), newest first, own team stays first
    seen, teams = set(), [t for t in D['teams'] if t.get('src') == 'propio']
    for t in sorted(picked, key=lambda x: (-x['players'], x['place'])):
        key = norm(t['player']) + ':' + ','.join(sorted(m['id'] for m in t['mons']))
        if key in seen:
            continue
        seen.add(key)
        teams.append(t)
    stamp = today.strftime('%d-%m-%Y')
    D['sets'] = sets
    D['teams'] = teams[:1 + CFG['max_teams']]
    D['usage'] = {'teams': nteams['all'], 'bo1': nteams['Bo1'], 'bo3': nteams['Bo3'], 'tournaments': len(used_tours)}
    D['src'] = (f"Limitless (API pública): {nteams['all']} equipos de {len(used_tours)} torneos de {CFG['regulation']} "
                f"desde el {start.strftime('%d-%m')} ({nteams['Bo1']} en Bo1, {nteams['Bo3']} en Bo3); actualizado el {stamp}")
    D['teamsSrc'] = f"Limitless: top {CFG['top_per_tournament']} de los torneos de {CFG['regulation']} de los últimos {CFG['teams_days']} días con {CFG['min_players']}+ jugadores"
    D['v'] = f"{CFG['regulation']} · datos del {stamp}"
    if unknown:
        D['unknownSpecies'] = dict(unknown.most_common(10))
    with open(DATA, 'w', encoding='utf8') as f:
        json.dump(D, f, ensure_ascii=False, separators=(',', ':'))
    print(D['src'])
    return True


def template(nat, phys):
    tr = nat in ('brave', 'quiet', 'relaxed', 'sassy')
    bulky = nat in ('bold', 'calm', 'impish', 'careful', 'relaxed', 'sassy')
    if tr and not bulky:
        return {'hp': 32, ('atk' if phys else 'spa'): 32, 'def': 2}
    if bulky:
        return {'hp': 32, 'def': 17, 'spd': 17}
    return {'hp': 2, ('atk' if phys else 'spa'): 32, 'spe': 32}


def to_mon(D, m):
    i = norm(m.get('id'))
    nat = norm(m.get('nature') or 'hardy')
    mons = {x['id']: x for x in D['mons']}
    phys = nat in ('adamant', 'jolly', 'brave', 'impish', 'careful', 'naughty', 'lonely') or mons[i]['bs'][1] > mons[i]['bs'][3]
    ab_by = {v.lower(): k for k, v in D['abEn'].items()}
    it = norm(m.get('item') or '')
    return dict(id=i, it=it, ab=ab_by.get((m.get('ability') or '').lower(), norm(m.get('ability') or '')), nat=nat,
                mv=[norm(x) for x in (m.get('attacks') or []) if norm(x) in D['moves']], sp=template(nat, phys), spReal=False)


if __name__ == '__main__':
    ok = run()
    sys.exit(0 if ok else 0)
