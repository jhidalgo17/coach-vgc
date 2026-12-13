"""Bulk import by Showdown user (public site): search.json + /<id>.json are served from the fixtures. Checks the games
land analysed in the log once (a second import adds nothing), Bo3 game numbers, notes per game, the replay link,
the CSV export and the sessions / team views in Estadísticas."""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DOCS = os.path.normpath(os.path.join(ROOT, 'docs'))
APP = 'https://jhidalgo17.github.io/coach-vgc/'
RP = 'https://replay.pokemonshowdown.com/'
TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.css': 'text/css', '.webmanifest': 'application/manifest+json'}
FX = lambda n: open(os.path.join(ROOT, 'tests', 'fixtures', n), encoding='utf8').read()
T0 = 1797160000
REPLAYS = [  # newest first, like Showdown
    {'id': 'gen9championsvgc2026regmdbo3-3', 'log': FX('bo3_rain_g1.log'), 'uploadtime': T0 + 86400},
    {'id': 'gen9randombattle-9', 'log': '', 'uploadtime': T0 + 3000, 'format': '[Gen 9] Random Battle'},
    {'id': 'gen9championsvgc2026regmdbo3-2', 'log': FX('bo3_speed_g1.log'), 'uploadtime': T0 + 600},
    {'id': 'gen9championsvgc2026regmdbo3-1', 'log': FX('bo3_speed_g1.log'), 'uploadtime': T0},
]
for r in REPLAYS: r.setdefault('format', '[Gen 9 Champions] VGC 2026 Reg M-D (Bo3)'); r['players'] = ['KiriiRed', 'x']
issues = []
def chk(c, msg):
    if not c: issues.append(msg); print('ISSUE', msg)
async def serve_app(route):
    path = re.sub(r'[?#].*$', '', route.request.url[len(APP):]) or 'index.html'
    f = os.path.normpath(os.path.join(DOCS, path))
    if not f.startswith(DOCS) or not os.path.isfile(f): return await route.fulfill(status=404, body='')
    await route.fulfill(status=200, body=open(f, 'rb').read(), headers={'content-type': TYPES.get(os.path.splitext(f)[1], 'application/octet-stream')})
calls = []
async def serve_rp(route):
    url = route.request.url; calls.append(url); h = {'content-type': 'application/json', 'access-control-allow-origin': '*'}
    if '/search.json' in url:
        return await route.fulfill(status=200, body=json.dumps([{k: v for k, v in r.items() if k != 'log'} for r in REPLAYS]), headers=h)
    rid = url[len(RP):].replace('.json', '')
    r = next((r for r in REPLAYS if r['id'] == rid), None)
    await route.fulfill(status=200 if r else 404, body=json.dumps(r or {}), headers=h)

async def main(lang):
    es = lang == 'es'
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, locale='es-ES', service_workers='block', accept_downloads=True)
        await ctx.add_init_script("localStorage.setItem('coach-lang','" + lang + "')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app); await ctx.route(RP + '**', serve_rp)
        errs = []; app = await ctx.new_page(); app.on('pageerror', lambda e: errs.append(str(e)))
        await app.goto(APP + 'app.html'); await app.wait_for_timeout(1500)
        await app.click('[data-mode="showdown"]'); await app.click('[data-group="review"]'); await app.click('.subtabs [data-view="replays"]'); await app.wait_for_timeout(200)
        await app.click('#rpBulk'); await app.wait_for_timeout(300)
        chk(('nombre' if es else 'name') in await app.inner_text('#rpBulkMsg'), 'asks for the Showdown name first')
        await app.fill('#sdName', 'KiriiRed'); await app.dispatch_event('#sdName', 'change')
        await app.click('#rpBulk'); await app.wait_for_function("!/Buscando|Analizando|Looking|Analysing/.test(document.querySelector('#rpBulkMsg').textContent) && document.querySelector('#rpBulkMsg').textContent", timeout=15000)
        msg = await app.inner_text('#rpBulkMsg')
        chk(('3 partidas nuevas' if es else '3 new games') in msg, 'import message: ' + msg)
        chk(not any('randombattle' in c for c in calls), 'non-VGC replays are not downloaded')
        s = await app.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2'))")
        L = s['log']
        chk(len(L) == 3 and all(g['src'] == 'import' and g.get('rid') and g.get('replay') and g.get('mine') and len(g['mine']) == 6 and g.get('flags') is not None for g in L), f'3 imported games {[(g.get("src"), g.get("rid")) for g in L]}')
        chk([g['ts'] for g in L] == sorted(g['ts'] for g in L), 'log sorted by time')
        chk([g.get('game') for g in L] == [1, 2, 1], f"Bo3 game numbers {[g.get('game') for g in L]}")
        chk(L[0].get('elo') == 1048 and L[0].get('rival') == 'valpreon' and L[0].get('ots') is True, f"rival, ELO and sheets {L[0].get('rival'), L[0].get('elo'), L[0].get('ots')}")
        # again: nothing new
        await app.click('#rpBulk'); await app.wait_for_function("!/Buscando|Analizando|Looking|Analysing/.test(document.querySelector('#rpBulkMsg').textContent)", timeout=15000)
        chk(('0 partidas nuevas' if es else '0 new games') in await app.inner_text('#rpBulkMsg'), 'second import adds nothing: ' + await app.inner_text('#rpBulkMsg'))
        # log: replay link, note, CSV
        await app.click('.subtabs [data-view="log"]'); await app.wait_for_timeout(200)
        chk(await app.locator('#log a[href*="replay.pokemonshowdown.com"]').count() == 3, 'replay links in the log')
        await app.locator('#log details.gnote summary').first.click()
        await app.locator('#log [data-gnote]').first.fill('Abrí mal: Protección en T1'); await app.wait_for_timeout(900)
        s = await app.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2'))")
        chk(any(g.get('note') == 'Abrí mal: Protección en T1' for g in s['log']), 'note saved')
        async with app.expect_download() as di: await app.click('#csvLog')
        d = await di.value; csv = open(await d.path(), encoding='utf-8-sig', newline='').read()
        rows = csv.strip().split('\r\n')
        chk(len(rows) == 4 and rows[0].startswith('Fecha;Juego;Formato' if es else 'Date;Game;Format') and 'valpreon' in csv and 'Protección en T1' in csv and d.suggested_filename.endswith('.csv'), 'CSV: ' + csv[:300])
        # stats: sessions (two blocks) and filtering by one
        await app.click('.subtabs [data-view="stats"]'); await app.wait_for_timeout(300)
        out = await app.inner_text('#stOut')
        chk(('Tus sesiones' if es else 'Your sessions') in out and ('2 partidas' if es else '2 games') in out, 'sessions card: ' + out[-400:])
        await app.click('[data-stf^="ses:"]'); await app.wait_for_timeout(200)
        chk(await app.evaluate("document.querySelector('[data-stk=ses]').value") != '', 'tapping a session filters by it')
        if not es:  # nothing left in Spanish in the new parts
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from i18n_scan import SPANISH, ALLOW, JS
            left = set()
            for v in ['replays', 'log', 'stats']:
                await app.click(f'.subtabs [data-view="{v}"]'); await app.wait_for_timeout(250)
                left |= {t for t in await app.evaluate(JS) if SPANISH.search(ALLOW.sub('', t)) and 'Protección' not in t}
            chk(not left, f'Spanish left in English: {sorted(left)[:15]}')
        await b.close()
    chk(not errs, f'errors {errs}')

asyncio.run(main('es')); asyncio.run(main('en'))
print('ISSUES', len(issues)); sys.exit(1 if issues else 0)
