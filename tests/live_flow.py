"""Live from Showdown: docs/live.user.js on a fake Showdown page feeds a real M-D battle (tests/fixtures/live_battle.txt)
to the app opened in a window. Checks team preview, the helper filling itself turn by turn, the advice record,
and the game landing in the log, analysed as a replay."""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DOCS = os.path.normpath(os.path.join(ROOT, 'docs'))
APP = 'https://jhidalgo17.github.io/coach-vgc/'
SD = 'https://play.pokemonshowdown.com/'
ROOM = 'battle-gen9championsvgc2026regmd-2000000001'
FAKE_SD = f"""<!doctype html><html><head><title>Showdown</title></head><body><div id="room"></div>
<script>window.CVGC_APP_URL = '{APP}'; window.PS = {{ n: 0, receive(d) {{ this.n++; }} }};</script>
<script src="/live.user.js"></script></body></html>"""
issues = []
def chk(c, msg):
    if not c: issues.append(msg); print('FAIL', msg)
TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml'}
async def serve_app(route):
    path = re.sub(r'[?#].*$', '', route.request.url[len(APP):]) or 'index.html'
    f = os.path.normpath(os.path.join(DOCS, path))
    if not f.startswith(DOCS) or not os.path.isfile(f): return await route.fulfill(status=404, body='')
    await route.fulfill(status=200, body=open(f, 'rb').read(), headers={'content-type': TYPES.get(os.path.splitext(f)[1], 'application/octet-stream')})
async def serve_sd(route):
    url = route.request.url
    if url.endswith('/live.user.js'): return await route.fulfill(status=200, body=open(os.path.join(DOCS, 'live.user.js'), 'rb').read(), headers={'content-type': 'text/javascript'})
    await route.fulfill(status=200, body=FAKE_SD, headers={'content-type': 'text/html'})

async def main(lang):
    lines = open(os.path.join(ROOT, 'tests', 'fixtures', 'live_battle.txt'), encoding='utf8').read().strip().split('\n')
    # chunks as the server sends them: the log update up to team preview or a new turn, then (as its own message) your request
    cut = [i for i, l in enumerate(lines) if l.startswith('|turn|') or l.startswith('|teampreview')]
    chunks, a = [], 0
    for c in cut: chunks.append(lines[a:c + 1]); a = c + 1
    chunks.append(lines[a:])
    reqs = [[l for l in ch if l.startswith('|request|')] for ch in chunks[1:]] + [[]]   # the request after each update
    chunks = [[l for l in ch if not l.startswith('|request|')] for ch in chunks]
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, locale='es-ES' if lang == 'es' else 'en-GB', service_workers='block')
        await ctx.add_init_script("localStorage.setItem('coach-lang','" + lang + "')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app); await ctx.route(SD + '**', serve_sd)
        errs = []
        sd = await ctx.new_page(); sd.on('pageerror', lambda e: errs.append('SD ' + str(e)))
        await sd.goto(SD); await sd.wait_for_timeout(300)
        chk(await sd.evaluate("!!PS.receive.__cvgc"), 'userscript wraps PS.receive')
        send = lambda ch: sd.evaluate("d => PS.receive(d)", '>' + ROOM + '\n' + '\n'.join(ch))
        async def feed(ch):   # Showdown sends the log update first and your |request| after it (sim/battle.ts sendUpdates)
            n = chunks.index(ch) if ch in chunks else -1
            await send(ch)
            if n >= 0 and reqs[n]: await send(reqs[n])
        await feed(chunks[0])          # team preview arrives before the coach is open: it must catch up
        chk(await sd.evaluate(f"CVGC.rooms['{ROOM}'].length") > 10 and not await sd.evaluate(f"CVGC.rooms['{ROOM}'].some(l => l.startsWith('|c|'))"), 'battle lines kept, chat dropped')
        chk(('Grabando' if lang == 'es' else 'Recording') in await sd.inner_text('#cvgc-win'), 'recording badge')
        async with ctx.expect_page() as pi: await sd.click('#cvgc-win')
        app = await pi.value; app.on('pageerror', lambda e: errs.append('APP ' + str(e))); app.on('console', lambda m: errs.append('CE ' + m.text + ' ' + str(m.location)) if m.type == 'error' and 'favicon' not in str(m.location) else None)
        await app.wait_for_load_state(); await app.wait_for_timeout(1800)
        st = lambda: app.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2'))")
        if lang == 'en':
            await feed(chunks[1]); await app.wait_for_timeout(600)
            for t in [await app.inner_text('#lvInfo'), await app.inner_text('#playBody .livebar')]:
                chk(t.startswith('Live') and not re.search(r'[áéíóúñ]| de | tu ', t), 'English live text: ' + t)
            await b.close(); return
        s = await st()
        chk(s and s['mode'] == 'showdown', 'live switches to Showdown mode')
        chk(sorted(o['id'] for o in s['opp']) == sorted(['froslass', 'heatran', 'rillaboom', 'basculegion', 'staraptor', 'kingambit']), f"their six from team preview {[o['id'] for o in s['opp']]}")
        fr = next((t for t in s['team'] if t['id'] == 'froslass'), None)
        chk(len(s['team']) == 6 and fr and fr['nat'] == 'timid' and fr['sp'].get('spe') == 32 and fr['sp'].get('spa') == 32 and fr['sp'].get('hp') == 2 and fr['it'] == 'froslassite', f'my team read from Showdown with spreads {fr}')
        ht = next((t for t in s['team'] if t['id'] == 'heatran'), None)
        chk(ht and ht['nat'] == 'modest' and ht['sp'] == {'hp': 20, 'spa': 32, 'spd': 14}, f'spread worked back from stats {ht}')
        chk(await app.evaluate("document.querySelector('#play').open") and 'Paso 1' in await app.inner_text('#playStep'), 'helper opens at step 1 (team preview)')
        chk('vista previa' in (await app.inner_text('#lvInfo')).lower(), 'live info line at team preview')
        # turn 1: leads on the field, advice shown, no manual "next turn"
        await feed(chunks[1]); await app.wait_for_timeout(600)
        s = await st(); P = s['play']; team = [t['id'] for t in s['team']]; opp = [o['id'] for o in s['opp']]
        chk(P['step'] == 2 and P['turn'] == 1, f"step 2 turn 1 {P['step']} {P['turn']}")
        chk(sorted(team[i] for i in P['me']) == ['basculegion', 'froslass'] and sorted(opp[j] for j in P['op']) == ['basculegion', 'kingambit'], 'leads placed from Showdown')
        body = await app.inner_text('#playBody')
        chk('Qué hacer' in body and 'En directo desde Showdown' in body and await app.locator('#playBody [data-pnext]').count() == 0, 'live turn advice without the manual button')
        # turn 2: what happened in turn 1 is recorded with the advice that was on screen
        await feed(chunks[2]); await app.wait_for_timeout(600)
        P = (await st())['play']; h = P['hist'][0] if P['hist'] else {}
        fi = team.index('froslass'); bi = opp.index('basculegion'); ki = opp.index('kingambit')
        chk(h.get('t') == 1 and h.get('m', {}).get(f'm{fi}') == 'protect' and h.get('o', {}).get(f'o{bi}') == 'lastrespects' and h.get('o', {}).get(f'o{ki}') == 'kowtowcleave', f'turn 1 moves recorded {h}')
        chk(len(h.get('a', {})) >= 1, f'turn 1 advice recorded {h}')
        ri = team.index('regidrago')
        chk(ri in P['me'] and P['hp'].get(f'm{ri}') == 64, f"switch and HP from Showdown {P['me']} {P['hp']}")
        # turn 3: Mega Froslass and snow
        await feed(chunks[3]); await app.wait_for_timeout(500)
        P = (await st())['play']
        chk(P['myMega'] and P['weather'] == 'Snow' and not P['fieldAuto'], f"mega and weather {P['myMega']} {P['weather']}")
        chk('turno 3' in await app.inner_text('#lvInfo'), 'live info shows the turn')
        for ch in chunks[4:]:
            await feed(ch); await app.wait_for_timeout(350)
        await app.wait_for_timeout(600)
        s = await st(); g = s['log'][-1] if s['log'] else {}
        chk(s['play'] is None and not await app.evaluate("document.querySelector('#play').open"), 'helper closes at the end')
        chk(g.get('live') == 1 and g.get('res') == 'L' and g.get('src') == 'coach', f"game saved {g.get('res')} {g.get('live')}")
        chk(len(g.get('hist', [])) == 9 and g['hist'][-1]['t'] == 9, f"nine turns recorded {[x['t'] for x in g.get('hist', [])]}")
        chk(sorted(g.get('lead', [])) == ['basculegion', 'froslass'] and sorted(g.get('oppLead', [])) == ['basculegion', 'kingambit'], f"leads in the log {g.get('lead')} {g.get('oppLead')}")
        chk(g.get('rpDone') and g.get('rival') == 'SunRainCoach', 'analysed like a replay and joined to the game')
        out = await app.inner_text('#rpOut')
        chk('Derrota' in out and 'Mis consejos frente a lo que jugaste' in out, 'review shown in Repasar: ' + out[:120])
        chk('apuntada' in await app.inner_text('#lvInfo'), 'live info at the end')
        # reopening the window after the game: Showdown resends the battle, but it is not logged twice
        n = len(s['log']); await app.reload(); await app.wait_for_timeout(2500)
        chk(len((await st())['log']) == n and (await st())['play'] is None, 'a finished battle is not logged twice after a reload')
        s = await st()
        # messages from any other site are ignored
        n = len(s['log'])
        await app.evaluate("d => window.postMessage(d, '*')", {'cvgc': 'lines', 'room': 'battle-x-1', 'from': 0, 'lines': lines})
        await app.wait_for_timeout(400); chk(len((await st())['log']) == n and (await st())['play'] is None, 'foreign origin ignored')
        await b.close()
    chk(not errs, f'errors {errs}')
asyncio.run(main('es')); asyncio.run(main('en'))
print('ISSUES', len(issues)); sys.exit(1 if issues else 0)
