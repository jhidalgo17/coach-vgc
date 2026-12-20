#!/usr/bin/env python3
"""Compact metagame summary for Claude (docs/meta-resumen.json).

Built from docs/data.json (which update_meta.py fills from Limitless and Victory Road), so it needs no extra
network access. It adds what a weekly review asks for: top usage with change since the previous summary,
the most common set of each Pokemon, and the latest winning teams. Claude reads this file instead of searching the web.
"""
import json, os, datetime as dt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'docs', 'data.json')
OUT = os.path.join(ROOT, 'docs', 'meta-resumen.json')
TOP = 30


def main():
    d = json.load(open(DATA, encoding='utf8'))
    mons = {m['id']: m for m in d['mons']}
    nm = lambda i: (mons.get(i) or {}).get('es') or (mons.get(i) or {}).get('en') or i
    mv = lambda i: (d['moves'].get(i) or {}).get('es') or i
    it = lambda i: d['items'].get(i) or i  # Spanish game names
    ab = lambda i: d['abils'].get(i) or i
    prev = {}
    if os.path.exists(OUT):
        try:
            old = json.load(open(OUT, encoding='utf8'))
            # only compare with a summary from another day, so rerunning the robot does not erase the trend
            if old.get('fecha') != d['v'].split('datos del ')[-1]:
                prev = {p['id']: p['uso'] for p in old.get('top', [])}
                prev_date = old.get('fecha')
            else:
                prev = {p['id']: p.get('uso_antes') for p in old.get('top', []) if p.get('uso_antes') is not None}
                prev_date = old.get('desde')
        except Exception:  # noqa: BLE001
            prev_date = None
    else:
        prev_date = None
    ranked = sorted(((i, s) for i, s in d['sets'].items() if s.get('u') is not None), key=lambda x: -x[1]['u'])[:TOP]
    top = []
    for i, s in ranked:
        row = {'id': i, 'nombre': nm(i), 'uso': s['u'], 'uso_bo1': s.get('u1'), 'uso_bo3': s.get('u3'), 'n': s.get('n'),
               'movs': [mv(m) for m, _ in s.get('mv', [])[:5]],
               'objeto': it(s['it'][0]) if s.get('it') else None, 'objeto_pct': s['it'][1] if s.get('it') else None,
               'habilidad': ab(s['ab'][0]) if s.get('ab') else None, 'naturaleza': s['nat'][0] if s.get('nat') else None,
               'compañeros': [nm(t) for t in s.get('tm', [])[:4]]}
        if i in prev and prev[i] is not None:
            row['uso_antes'] = prev[i]
            row['cambio'] = round(s['u'] - prev[i], 1)
        top.append(row)
    equipos = []
    for t in d['teams'][:12]:
        equipos.append({'torneo': t['ev'], 'fecha': t['date'], 'jugadores': t.get('players'), 'puesto': t.get('place'), 'jugador': t.get('player'),
                        'formato': t.get('fmt'), 'registro': t.get('rec'), 'url': t.get('url'),
                        'pokemon': [nm(m['id']) + (' @ ' + it(m['it']) if m.get('it') else '') for m in t.get('mons', [])]})
    out = {'fecha': d['v'].split('datos del ')[-1], 'desde': prev_date, 'fuente': d['teamsSrc'], 'muestra': d['usage'],
           'sube': [(r['nombre'], r['cambio']) for r in sorted([r for r in top if r.get('cambio')], key=lambda r: -r['cambio'])[:5] if r['cambio'] > 0],
           'baja': [(r['nombre'], r['cambio']) for r in sorted([r for r in top if r.get('cambio')], key=lambda r: r['cambio'])[:5] if r['cambio'] < 0],
           'top': top, 'equipos_recientes': equipos,
           'aviso': 'Usos de Limitless (torneos online de la regulación vigente). Pikalytics y Munchstats no se descargan: si hace falta, compruébalos a mano. Daños y velocidades: no están aquí.'}
    json.dump({k: v for k, v in out.items() if v is not None}, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('meta-resumen:', len(top), 'Pokemon,', len(equipos), 'equipos')


if __name__ == '__main__':
    main()
