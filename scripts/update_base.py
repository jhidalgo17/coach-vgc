#!/usr/bin/env python3
"""Rebuilds the legal roster when the regulation changes.

Source of truth: Pokemon Showdown's champions mod (formats-data, learnsets, moves, abilities, items).
Spanish names and 2D sprites: PokeAPI (data CSVs + sprites repo).
If the legal roster is unchanged it exits without touching anything.
Usage: python scripts/update_base.py [--force]
"""
import csv, io, json, os, re, subprocess, sys, tempfile
from urllib.request import urlopen

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'docs', 'data.json')
SPRITES = os.path.join(ROOT, 'docs', 'sprites.webp')
CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/'
SPR = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/{}.png'
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
FLAG_MOVES = ['fakeout', 'followme', 'ragepowder', 'trickroom', 'tailwind', 'wideguard', 'quickguard', 'spore', 'sleeppowder', 'yawn',
              'perishsong', 'icywind', 'electroweb', 'snarl', 'helpinghand', 'encore', 'taunt', 'imprison', 'allyswitch', 'haze',
              'partingshot', 'suckerpunch', 'extremespeed', 'grassyglide', 'aquajet', 'bulletpunch', 'iceshard', 'shadowsneak',
              'machpunch', 'vacuumwave', 'firstimpression', 'lightscreen', 'reflect', 'auroraveil', 'rocktomb', 'thunderwave',
              'willowisp', 'feint', 'protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark']
ALIAS = {'taurospaldeacombat': 'taurospaldeacombatbreed', 'taurospaldeablaze': 'taurospaldeablazebreed', 'taurospaldeaaqua': 'taurospaldeaaquabreed',
         'basculegion': 'basculegionmale', 'basculegionf': 'basculegionfemale', 'indeedee': 'indeedeemale', 'indeedeef': 'indeedeefemale',
         'meowstic': 'meowsticmale', 'lycanroc': 'lycanrocmidday', 'toxtricity': 'toxtricityamped', 'aegislash': 'aegislashshield',
         'gourgeist': 'gourgeistaverage', 'morpeko': 'morpekofullbelly', 'tatsugiri': 'tatsugiricurly', 'squawkabilly': 'squawkabillygreenplumage',
         'squawkabillyblue': 'squawkabillyblueplumage', 'squawkabillyyellow': 'squawkabillyyellowplumage', 'squawkabillywhite': 'squawkabillywhiteplumage',
         'greninjabond': 'greninjabattlebond', 'palafin': 'palafinzero', 'maushold': 'mausholdfamilyoffour', 'mimikyu': 'mimikyudisguised', 'pyroar': 'pyroarmale'}
FORM = {'Alola': 'de Alola', 'Galar': 'de Galar', 'Hisui': 'de Hisui', 'Paldea-Combat': 'de Paldea (Combatiente)', 'Paldea-Blaze': 'de Paldea (Ardiente)',
        'Paldea-Aqua': 'de Paldea (Acuático)', 'Sunny': 'Sol', 'Rainy': 'Lluvia', 'Snowy': 'Nieve', 'Heat': 'Calor', 'Wash': 'Lavado', 'Frost': 'Frío',
        'Fan': 'Ventilador', 'Mow': 'Corte', 'F': '♀', 'M': '♂', 'Bond': 'Fuerte Afecto', 'Eternal': 'Eterna', 'Blade': 'Filo', 'Small': 'Pequeño',
        'Large': 'Grande', 'Super': 'Extragrande', 'Midnight': 'Nocturno', 'Dusk': 'Crepuscular', 'Low-Key': 'Grave', 'Droopy': 'Lánguida',
        'Stretchy': 'Estirada', 'Curly': 'Curvada', 'Blue': 'Azul', 'Yellow': 'Amarillo', 'White': 'Blanco'}


def blocks(text):
    return {m.group(1): m.group(2) for m in re.finditer(r'^\t(\w+): \{\n(.*?)^\t\},', text, re.S | re.M)}


def sval(f, b):
    m = re.search(r'^\t\t' + f + r': "((?:[^"\\]|\\.)*)"', b, re.M)
    return m.group(1) if m else ''


def nval(f, b):
    m = re.search(r'^\t\t' + f + r': (-?\d+|true|false)', b, re.M)
    return m.group(1) if m else None


def csv_rows(name):
    return list(csv.DictReader(io.StringIO(urlopen(CSV + name + '.csv', timeout=60).read().decode('utf8'))))


def main(force=False):
    tmp = tempfile.mkdtemp()
    ps = os.path.join(tmp, 'ps')
    subprocess.run(['git', 'clone', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/smogon/pokemon-showdown.git', ps], check=True)
    subprocess.run(['git', '-C', ps, 'sparse-checkout', 'set', '--no-cone', '/data/mods/champions/', '/data/pokedex.ts', '/data/moves.ts', '/data/abilities.ts', '/data/items.ts'], check=True)
    P = ps + '/data/'
    rd = lambda p: open(P + p, encoding='utf8').read()
    fd, dex = blocks(rd('mods/champions/formats-data.ts')), blocks(rd('pokedex.ts'))
    legal_ids = sorted(k for k, b in fd.items() if 'isNonstandard' not in b and k in dex)
    D = json.load(open(DATA, encoding='utf8'))
    have = [m['id'] for m in D['mons']] + [m['id'] for m in D['megas']]
    if sorted(have) == legal_ids and not force:
        print('Legal roster unchanged:', len(legal_ids))
        return False
    print('Rebuilding roster:', len(legal_ids), 'legal (was', len(have), ')')
    learn = {m.group(1): re.findall(r'^\t\t\t(\w+):', m.group(2), re.M) for m in re.finditer(r'^\t(\w+): \{\n\t\tlearnset: \{\n(.*?)^\t\t\}', rd('mods/champions/learnsets.ts'), re.S | re.M)}
    mv_main, mv_mod = blocks(rd('moves.ts')), blocks(rd('mods/champions/moves.ts'))
    ab_names = {k: sval('name', b) for k, b in blocks(rd('abilities.ts')).items()}
    it_names = {k: sval('name', b) for k, b in blocks(rd('items.ts')).items()}
    # Spanish names
    def es_map(table, names, key):
        ids = {r['id']: r['identifier'] for r in csv_rows(table)}
        return {norm(ids.get(r[key], '')): r['name'] for r in csv_rows(names) if r['local_language_id'] == '7'}
    move_es, abil_es, item_es = es_map('moves', 'move_names', 'move_id'), es_map('abilities', 'ability_names', 'ability_id'), es_map('items', 'item_names', 'item_id')
    sp_es = {int(r['pokemon_species_id']): r['name'] for r in csv_rows('pokemon_species_names') if r['local_language_id'] == '7'}
    pk = {norm(r['identifier']): r for r in csv_rows('pokemon')}
    legal_moves = set(x for v in learn.values() for x in v) | set(D['moves'].keys())
    moves = {}
    for k in legal_moves:
        if k.startswith('__') or k not in mv_main:
            continue
        b, o = mv_main[k], mv_mod.get(k, '')
        g = lambda f, num=False: (nval(f, o) if num else sval(f, o)) or (nval(f, b) if num else sval(f, b))
        fl = (re.search(r'flags: \{([^}]*)\}', b) or [None, ''])[1]
        cat = g('category')
        p = int(g('basePower', True) or 0)
        acc = g('accuracy', True)
        moves[k] = dict(n=sval('name', b), t=g('type'), c='P' if cat == 'Physical' else 'X' if cat == 'Special' else 'S', p=p,
                        pr=int(g('priority', True) or 0), tg=g('target'), snd=1 if 'sound: 1' in fl else 0,
                        acc=acc if acc not in (None, 'true') else 101, es=(D['moves'].get(k) or {}).get('es') or move_es.get(k, sval('name', b)))
    old = {m['id']: m for m in D['mons']}
    mons, megas = [], []
    for k in legal_ids:
        d = dex[k]
        name, num = sval('name', d), int(re.search(r'num: (-?\d+)', d).group(1))
        types = re.findall(r'"(\w+)"', re.search(r'types: \[([^\]]*)\]', d).group(1))
        bs = dict((a, int(v)) for a, v in re.findall(r'(\w+): (\d+)', re.search(r'baseStats: \{([^}]*)\}', d).group(1)))
        ab = [norm(a) for a in re.findall(r'"([^"]+)"', re.search(r'abilities: \{([^}]*)\}', d).group(1))]
        forme, base = sval('forme', d), sval('baseSpecies', d) or name
        rec = dict(id=k, en=name, num=num, ty=types, bs=[bs[s] for s in ('hp', 'atk', 'def', 'spa', 'spd', 'spe')], ab=ab, base=norm(base))
        base_es = sp_es.get(num, base)
        if 'Mega' in forme:
            pre, sfx = name.split('-Mega')[0], name.split('-Mega')[1].strip('-')
            extra = (' ' + FORM.get(pre.split('-', 1)[1], pre.split('-', 1)[1])) if '-' in pre else ''
            rec.update(item=norm(sval('requiredItem', d)), es='Mega ' + base_es + extra + (' ' + sfx if sfx else ''))
            mrow = pk.get({'meowsticmmega': 'meowsticmalemega', 'meowsticfmega': 'meowsticfemalemega'}.get(k, k))
            rec['pid'] = int(mrow['id']) if mrow else None
            megas.append(rec)
            continue
        f = name.split('-', 1)[1] if '-' in name and name not in ('Porygon-Z', 'Kommo-o') else ''
        rec['es'] = old[k]['es'] if k in old else (base_es + (' ' + FORM.get(f, f) if f else ''))
        row = pk.get(ALIAS.get(k, k))
        rec['pid'] = int(row['id']) if row else num
        ls = learn.get(k) or learn.get(norm(base)) or []
        rec['lm'] = [m for m in FLAG_MOVES if m in ls]
        mons.append(rec)
    # sprite atlas
    from PIL import Image
    C, cols = 96, 20
    rows = (len(mons) + len(megas) + cols - 1) // cols
    atlas = Image.new('RGBA', (C * cols, C * rows), (0, 0, 0, 0))
    for i, m in enumerate(mons + megas):
        pid = m.pop('pid')
        if pid is None:
            continue
        try:
            im = Image.open(io.BytesIO(urlopen(SPR.format(pid), timeout=60).read())).convert('RGBA')
            im = im.crop(im.getbbox())
            w, h = im.size
            if w > C or h > C:
                s = min(C / w, C / h)
                im = im.resize((max(1, int(w * s)), max(1, int(h * s))), Image.NEAREST)
                w, h = im.size
            atlas.paste(im, ((i % cols) * C + (C - w) // 2, (i // cols) * C + (C - h) // 2), im)
        except Exception as e:  # noqa: BLE001
            print('sprite missing', m['id'], e)
        m['sp'] = i
    atlas.save(SPRITES, 'WEBP', lossless=True, method=6)
    D['rows'] = rows
    import hashlib
    D['spv'] = hashlib.sha1(open(SPRITES, 'rb').read()).hexdigest()[:8]
    D['mons'], D['megas'], D['moves'] = mons, megas, moves
    need_ab = set(a for m in mons + megas for a in m['ab'])
    D['abils'] = {k: D['abils'].get(k) or abil_es.get(k, ab_names.get(k, k)) for k in need_ab}
    D['abEn'] = {k: ab_names.get(k, k) for k in need_ab}
    for m in megas:
        D['items'].setdefault(m['item'], item_es.get(m['item'], it_names.get(m['item'], m['item'])))
    D['itEn'] = {k: it_names.get(k, D['itEn'].get(k, k)) for k in D['items']}
    with open(DATA, 'w', encoding='utf8') as f:
        json.dump(D, f, ensure_ascii=False, separators=(',', ':'))
    print('Roster rebuilt:', len(mons), 'species,', len(megas), 'megas,', len(moves), 'moves')
    return True


if __name__ == '__main__':
    main('--force' in sys.argv)
