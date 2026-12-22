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
<script>window.CVGC_APP_URL = '{APP}'; window.PS = {{ n: 0, user: {{ name: new URLSearchParams(location.search).get('u') || '' }}, receive(d) {{ this.n++; }} }};</script>
<script src="/live.user.js"></script></body></html>"""
issues = []
def chk(c, msg):
    if not c: issues.append(msg); print('FAIL', msg)
TYPES = {'.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml'}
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
    # chunks as the server sends them: up to team preview, then one chunk per turn
    # (Showdown sends your team preview |request| right after the |teampreview| update)
    cut = [i for i, l in enumerate(lines) if l.startswith('|turn|') or (l.startswith('|request|') and '"teamPreview":true' in l)]
    chunks, a = [], 0
    for c in cut: chunks.append(lines[a:c + 1]); a = c + 1
    chunks.append(lines[a:])
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, locale='es-ES' if lang == 'es' else 'en-GB', service_workers='block', permissions=['clipboard-read', 'clipboard-write'])
        await ctx.add_init_script("localStorage.setItem('coach-turnhelp','1');localStorage.setItem('coach-lang','" + lang + "')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app); await ctx.route(SD + '**', serve_sd)
        errs = []
        sd = await ctx.new_page(); sd.on('pageerror', lambda e: errs.append('SD ' + str(e)))
        await sd.goto(SD); await sd.wait_for_timeout(300)
        chk(await sd.evaluate("!!PS.receive.__cvgc"), 'userscript wraps PS.receive')
        feed = lambda ch: sd.evaluate("d => PS.receive(d)", '>' + ROOM + '\n' + '\n'.join(ch))
        await feed(chunks[0])          # team preview arrives before the coach is open: it must catch up
        chk(await sd.evaluate(f"CVGC.rooms['{ROOM}'].length") > 10 and not await sd.evaluate(f"CVGC.rooms['{ROOM}'].some(l => l.startsWith('|c|'))"), 'battle lines kept, chat dropped')
        chk(('Grabando' if lang == 'es' else 'Recording') in await sd.inner_text('#cvgc-pan'), 'recording badge')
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
        # session panel after the game: record, wins by lead, most seen opponents, link to Stats filtered by the session
        ses = await app.inner_text('#lvSes') if await app.locator('#lvSes').count() else ''
        chk('Esta sesión' in ses and '0-1' in ses, 'session panel after the game: ' + ses[:80])
        chk(await app.locator('#lvSes li[data-lead]').count() == 1 and await app.locator('#lvSes [data-seen]').count() >= 2, 'session leads and seen opponents')
        await app.click('#lvSesGo'); await app.wait_for_timeout(300)
        chk(await app.evaluate("document.querySelector('[data-view=\"stats\"]').getAttribute('aria-selected')") == 'true' and await app.locator('#stOut').count() == 1, 'session button opens Stats')
        await app.evaluate("document.querySelector('[data-view=\"replays\"]').click()"); await app.wait_for_timeout(200)
        # copy the game for the private version and paste it into a fresh app (another browser storage)
        chk(await app.locator('#lvCopy').count() == 1, 'copy-for-private button after the game')
        await app.click('#lvCopy'); await app.wait_for_timeout(200); pack = await app.evaluate('navigator.clipboard.readText()')
        chk(pack.startswith('COACHVGC1:'), 'copied pack ' + pack[:20])
        ctx2 = await b.new_context(viewport={'width': 1200, 'height': 900}, service_workers='block'); await ctx2.add_init_script("localStorage.setItem('coach-turnhelp','1');localStorage.setItem('coach-lang','es')")
        await ctx2.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'})); await ctx2.route(APP + '**', serve_app)
        pv = await ctx2.new_page(); pv.on('pageerror', lambda e: errs.append('PRIV ' + str(e))); await pv.goto(APP + 'app.html'); await pv.wait_for_timeout(1500)
        await pv.click('[data-mode="showdown"]'); await pv.evaluate("document.querySelector('[data-view=\"replays\"]').click()")
        for k in range(2):
            await pv.fill('#rpText', pack); await pv.click('#rpGo'); await pv.wait_for_timeout(500)
        lg = await pv.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2')).log")
        chk(len(lg) == 1 and lg[0]['gid'] == g['gid'] and len(lg[0].get('hist', [])) == 9 and lg[0].get('coachDiff') == g.get('coachDiff'), f'pasted game imported once {len(lg)}')
        chk('Mis consejos frente a lo que jugaste' in await pv.inner_text('#rpOut'), 'pasted game shows the review')
        await pv.fill('#rpText', 'COACHVGC1:basura'); await pv.click('#rpGo'); await pv.wait_for_timeout(200)
        chk('No he podido leer' in await pv.inner_text('#rpOut'), 'broken pack message')
        await ctx2.close()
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
async def bo3():
    """A real Bo3 game (open team sheets, no request lines, as in Jordi's first test): team from the sheets,
    your side from your Showdown name, Choice Band lock, no priority into Queenly Majesty, who to bring in after a KO."""
    lines = ['|init|battle'] + open(os.path.join(ROOT, 'tests', 'fixtures', 'bo3_g2.log'), encoding='utf8').read().strip().split('\n')
    room = 'battle-gen9championsvgc2026regmdbo3-2728156727'
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, locale='es-ES', service_workers='block')
        await ctx.add_init_script("localStorage.setItem('coach-turnhelp','1');localStorage.setItem('coach-lang','es')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app); await ctx.route(SD + '**', serve_sd)
        errs = []
        sd = await ctx.new_page(); sd.on('pageerror', lambda e: errs.append('SD ' + str(e))); await sd.goto(SD + '?u=KiriiRed'); await sd.wait_for_timeout(300)
        async with ctx.expect_page() as pi: await sd.click('#cvgc-win')
        app = await pi.value; app.on('pageerror', lambda e: errs.append('APP ' + str(e)))
        await app.wait_for_load_state(); await app.wait_for_timeout(1800)
        st = lambda: app.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2'))")
        async def upto(pred):
            while lines:
                l = lines.pop(0); await sd.evaluate("d => PS.receive(d)", '>' + room + '\n' + l)
                if pred(l): break
            await app.wait_for_timeout(500)
        await upto(lambda l: l.startswith('|teamsize'))
        s = await st(); team = {t['id']: t for t in s['team']}
        chk(sorted(team) == sorted(['whimsicott', 'garchomp', 'floetteeternal', 'basculegion', 'charizard', 'incineroar']) and team['basculegion']['it'] == 'choiceband' and team['incineroar']['mv'][0] == 'fakeout', f'my team from the open team sheet {list(team)}')
        ts = next(o for o in s['opp'] if o['id'] == 'tsareena')
        chk(ts.get('sheet') and ts['sheet']['ab'] == 'queenlymajesty' and 'tripleaxel' in ts['sheet']['mv'], f'their open team sheet {ts.get("sheet")}')
        chk(s['mode'] == 'showdown' and s['fmt'] == 'bo3', 'Bo3 format detected')
        await upto(lambda l: l == '|turn|2')
        await upto(lambda l: l.startswith('|faint|p1a'))
        bar = await app.inner_text('#playBody .livebar'); chk('saca a' in bar and 'Qué hacer' not in await app.inner_text('#playBody'), 'who to bring in after a KO: ' + bar)
        await upto(lambda l: l == '|turn|3')
        s = await st(); P = s['play']; ids = [t['id'] for t in s['team']]; bi = ids.index('basculegion')
        chk(P['lock'].get(f'm{bi}') == 'wavecrash', f"Choice Band locks Wave Crash {P['lock']}")
        chk(P['hist'][1]['a'].get(f'm{bi}') == 'wavecrash', f"advice on turn 2 was Wave Crash {P['hist'][1]}")
        body = await app.inner_text('#playBody')
        qh = body[body.find('Qué hacer'):]; chk('Sorpresa' not in qh, 'no Fake Out into Queenly Majesty: ' + qh[:300])
        adv = body[body.find('Basculegion', body.find('Qué hacer')):]
        chk('Envite Acuático' in adv and 'Viraje' not in adv, 'locked Basculegion only offers Wave Crash')
        chk(await sd.evaluate("localStorage.getItem('cvgc-replay')") == '0', 'replay upload is off for a new user (replays are public)')
        await sd.evaluate("localStorage.setItem('cvgc-replay', '1')")   # the user turns it on with ⤴
        await sd.evaluate("r => { window.__sent = []; PS.rooms = { [r]: { send: m => window.__sent.push(m) } }; }", room.replace('battle-', 'battle-'))
        await upto(lambda l: l.startswith('|win'))
        s = await st(); g = s['log'][-1] if s['log'] else {}
        chk(g.get('res') == 'W' and g.get('live') == 1 and len(g.get('hist', [])) == 4, f"Bo3 game saved {g.get('res')} {len(g.get('hist', []))}")
        await sd.wait_for_timeout(1800)
        chk(await sd.evaluate("window.__sent") == ['/savereplay'], 'your finished game uploads its replay once: ' + str(await sd.evaluate("window.__sent")))
        await b.close()
    chk(not errs, f'bo3 errors {errs}')

async def rain():
    """Jordi's rain game (Bo3): stat stages from Showdown (Stamina, Commander) go into the calcs, the benched Pelipper
    is taken into account against your sun, and Tatsugiri inside Dondozo is never a target."""
    lines = ['|init|battle'] + open(os.path.join(ROOT, 'tests', 'fixtures', 'bo3_rain_g1.log'), encoding='utf8').read().strip().split('\n')
    room = 'battle-gen9championsvgc2026regmdbo3-2728164302'
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, locale='es-ES', service_workers='block')
        await ctx.add_init_script("localStorage.setItem('coach-turnhelp','1');localStorage.setItem('coach-lang','es')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app); await ctx.route(SD + '**', serve_sd)
        errs = []
        sd = await ctx.new_page(); sd.on('pageerror', lambda e: errs.append('SD ' + str(e))); await sd.goto(SD + '?u=KiriiRed'); await sd.wait_for_timeout(300)
        async with ctx.expect_page() as pi: await sd.click('#cvgc-win')
        app = await pi.value; app.on('pageerror', lambda e: errs.append('APP ' + str(e)))
        await app.wait_for_load_state(); await app.wait_for_timeout(1800)
        st = lambda: app.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2'))")
        async def upto(pred):
            while lines:
                l = lines.pop(0); await sd.evaluate("d => PS.receive(d)", '>' + room + '\n' + l)
                if pred(l): break
            await app.wait_for_timeout(500)
        await upto(lambda l: l == '|turn|1')
        body = await app.inner_text('#playBody'); qh = body[body.find('Qué hacer'):]
        m = re.search(r'Meteorobola → Pelipper ([\d,]+)', qh)
        chk(m and float(m.group(1).replace(',', '.')) > 55, 'your Mega Charizard Y puts up sun before the moves: Weather Ball is Fire this turn ' + (m.group(0) if m else qh[:300]))
        await upto(lambda l: l == '|turn|2')
        s = await st(); P = s['play']; aj = next(j for j, o in enumerate(s['opp']) if o['id'] == 'archaludon')
        chk(P.get('bst', {}).get(f'o{aj}', {}).get('def') == 2, f"Stamina: Archaludon +2 Def {P.get('bst')}")
        body = await app.inner_text('#playBody')
        chk('Def +2' in body, 'stat stages shown on the slot')
        chk('Pelipper (Llovizna) puede entrar' in body and 'con lluvia:' in body, 'benched Pelipper vs your sun: ' + body[body.find('Qué hacer'):][:500])
        chk('Firmeza' in body, 'Stamina note')
        await upto(lambda l: l == '|turn|5')
        s = await st(); P = s['play']; dj = next(j for j, o in enumerate(s['opp']) if o['id'] == 'dondozo')
        chk(P['bst'].get(f'o{dj}') == {'atk': 2, 'def': 2, 'spa': 2, 'spd': 2, 'spe': 2}, f"Commander +2 all {P['bst']}")
        body = await app.inner_text('#playBody'); qh = body[body.find('Qué hacer'):body.find('Tatsugiri está dentro')]
        chk('Tatsugiri está dentro de Dondozo' in body and '→ Tatsugiri' not in qh, 'Tatsugiri inside Dondozo is not a target: ' + qh[:400])
        await upto(lambda l: l.startswith('|win'))
        s = await st(); g = s['log'][-1] if s['log'] else {}
        chk(g.get('res') == 'L' and g.get('live') == 1, f"rain game saved {g.get('res')}")
        await b.close()
    chk(not errs, f'rain errors {errs}')

async def panel():
    """The coach docked inside Showdown: the page gets narrower, the panel records the battle, reopens after a reload,
    can be resized and hidden, and offers to share the app's log."""
    lines = ['|init|battle'] + open(os.path.join(ROOT, 'tests', 'fixtures', 'bo3_g2.log'), encoding='utf8').read().strip().split('\n')
    room = 'battle-gen9championsvgc2026regmdbo3-2728156727'
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1400, 'height': 900}, locale='es-ES', service_workers='block')
        await ctx.add_init_script("localStorage.setItem('coach-turnhelp','1');localStorage.setItem('coach-lang','es')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app); await ctx.route(SD + '**', serve_sd)
        errs = []
        sd = await ctx.new_page(); sd.on('pageerror', lambda e: errs.append('SD ' + str(e))); await sd.goto(SD + '?u=KiriiRed'); await sd.wait_for_timeout(300)
        await sd.click('#cvgc-pan'); await sd.wait_for_timeout(2200)
        w = await sd.evaluate("[document.documentElement.classList.contains('cvgc-dock'), document.documentElement.getBoundingClientRect().width, document.querySelector('#cvgc-panel').getBoundingClientRect().left]")
        chk(w[0] and abs(w[1] - 980) < 2 and abs(w[2] - 980) < 2, f'docked: Showdown narrows to make room for the panel {w}')
        fr = sd.frame_locator('#cvgc-panel iframe')
        for l in lines:
            await sd.evaluate("d => PS.receive(d)", '>' + room + '\n' + l)
            if l == '|turn|2': break
        await sd.wait_for_timeout(800)
        info = await fr.locator('#lvInfo').inner_text()
        chk('turno 2' in info, 'the docked coach follows the battle: ' + info)
        chk('Qué hacer' in await fr.locator('#playBody').inner_text(), 'advice inside Showdown')
        chk(await fr.locator('#lvShareBtn').count() == 1, 'offers to use the same log as the app')
        g = await sd.locator('#cvgc-grip').bounding_box()
        await sd.mouse.move(g['x'] + 4, 400); await sd.mouse.down(); await sd.mouse.move(800, 400, steps=5); await sd.mouse.up(); await sd.wait_for_timeout(200)
        w = await sd.evaluate("[document.documentElement.getBoundingClientRect().width, localStorage.getItem('cvgc-w')]")
        chk(abs(w[0] - 800) < 6 and w[1] and abs(int(w[1]) - 600) < 6, f'resized by dragging {w}')
        await sd.reload(); await sd.wait_for_timeout(1500)
        chk(await sd.evaluate("document.documentElement.classList.contains('cvgc-dock') && !!document.querySelector('#cvgc-panel iframe')"), 'reopens after reloading Showdown')
        await sd.click('#cvgc-panel [data-x]'); await sd.wait_for_timeout(200)
        w = await sd.evaluate("[document.documentElement.classList.contains('cvgc-dock'), document.documentElement.getBoundingClientRect().width, getComputedStyle(document.querySelector('#cvgc-bar')).display]")
        chk(not w[0] and w[1] == 1400 and w[2] != 'none', f'hidden: full width again and the button is back {w}')
        await b.close()
    chk(not errs, f'panel errors {errs}')

async def series():
    """Jordi's Bo3 against Blaziken + Salamence: Speed Boost no longer hides who moved first (speed is deduced with
    the stages it had), and game 2 remembers what they did in game 1 (both protected on turn 1, their lead)."""
    log = open(os.path.join(ROOT, 'tests', 'fixtures', 'bo3_speed_g1.log'), encoding='utf8').read().strip().split('\n')
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, locale='es-ES', service_workers='block')
        await ctx.add_init_script("localStorage.setItem('coach-turnhelp','1');localStorage.setItem('coach-lang','es')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app); await ctx.route(SD + '**', serve_sd)
        errs = []
        sd = await ctx.new_page(); sd.on('pageerror', lambda e: errs.append('SD ' + str(e))); await sd.goto(SD + '?u=KiriiRed'); await sd.wait_for_timeout(300)
        async with ctx.expect_page() as pi: await sd.click('#cvgc-win')
        app = await pi.value; app.on('pageerror', lambda e: errs.append('APP ' + str(e)))
        await app.wait_for_load_state(); await app.wait_for_timeout(1800)
        st = lambda: app.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2'))")
        for g, room in enumerate(['battle-gen9championsvgc2026regmdbo3-2728320653', 'battle-gen9championsvgc2026regmdbo3-2728321297']):
            lines = ['|init|battle'] + log
            async def upto(pred):
                while lines:
                    l = lines.pop(0); await sd.evaluate("d => PS.receive(d)", '>' + room + '\n' + l)
                    if pred(l): break
                await app.wait_for_timeout(500)
            if g == 0:
                await upto(lambda l: l == '|turn|3')
                s = await st(); bj = next(j for j, o in enumerate(s['opp']) if o['id'] == 'blaziken')
                chk((s['play'].get('spd', {}).get(f'o{bj}') or {}).get('lo'), f"Speed Boost doesn't stop the speed read: Blaziken moved before Floette {s['play'].get('spd')}")
                await upto(lambda l: l.startswith('|win'))
            else:
                await upto(lambda l: l.startswith('|showteam|p2'))
                body = await app.inner_text('#playBody'); s = await st()
                chk('En esta serie abrió con: Blaziken + Salamence (partida 1)' in body, 'game 2 step 1 shows their lead in game 1: ' + body[:600] + ' LOG ' + str([(g.get('fmt'), g.get('opp'), g.get('oppLead'), g.get('game')) for g in s['log']]))
                await upto(lambda l: l == '|turn|1')
                body = await app.inner_text('#playBody')
                chk(body.count('se protegió en el T1 1 de 1 veces') == 2, 'game 2 turn 1 expects Protect from both: ' + body[body.find('Lo más probable'):][:300])
        await b.close()
    chk(not errs, f'series errors {errs}')

async def public():
    """The public site has no turn-by-turn helper: a live game is recorded without opening it, and the stats view
    shows the numbers (win rate, open sheets, leads, matchups, Bo3 sets) with filters."""
    log = open(os.path.join(ROOT, 'tests', 'fixtures', 'bo3_speed_g1.log'), encoding='utf8').read().strip().split('\n')
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, locale='es-ES', service_workers='block')
        await ctx.add_init_script("localStorage.setItem('coach-lang','es')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app); await ctx.route(SD + '**', serve_sd)
        errs = []
        sd = await ctx.new_page(); sd.on('pageerror', lambda e: errs.append('SD ' + str(e))); await sd.goto(SD + '?u=KiriiRed'); await sd.wait_for_timeout(300)
        async with ctx.expect_page() as pi: await sd.click('#cvgc-win')
        app = await pi.value; app.on('pageerror', lambda e: errs.append('APP ' + str(e)))
        await app.wait_for_load_state(); await app.wait_for_timeout(1800)
        for room in ['battle-gen9championsvgc2026regmdbo3-1', 'battle-gen9championsvgc2026regmdbo3-2']:
            for l in ['|init|battle'] + log:
                await sd.evaluate("d => PS.receive(d)", '>' + room + '\n' + l)
                if l == '|turn|2' and room.endswith('-1'):
                    await app.wait_for_timeout(500)
                    chk(not await app.evaluate("document.querySelector('#play').open"), 'public: the helper does not open during a live game')
                    chk('turno 2' in await app.inner_text('#lvInfo'), 'public: still recording the game ' + await app.inner_text('#lvInfo'))
                    rec = await app.inner_text('#lvRec') if await app.locator('#lvRec').count() else ''
                    chk('Grabando tu partida' in rec and 'Vel ' in rec and not re.search(r'Lleva|Plan \d|abre con|Qué hacer', rec), 'public: during the game only a recording screen with dex data ' + rec[:200])
                    chk(await app.evaluate("(() => { const r = document.querySelector('#lvRec').getBoundingClientRect(); return r.width >= innerWidth - 1 && r.height >= innerHeight - 1; })()"), 'public: the recording screen covers the app')
            await app.wait_for_timeout(700)
        s = await app.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2'))")
        chk(len(s['log']) == 2 and all(g.get('hist') for g in s['log']) and s['log'][0].get('ots') is True and s['log'][0].get('elo') == 1048, f"public: both games logged with turns, open sheets and ELO {[(g.get('res'), g.get('ots'), g.get('elo')) for g in s['log']]}")
        chk(await app.evaluate("document.querySelector('#pcoachSeg').hidden"), 'public: no advice switch')
        chk(not await app.locator('#lvRec').count(), 'public: the recording screen goes away when the game ends')
        await app.click('[data-group="review"]') if await app.locator('[data-group="review"]').count() else None
        await app.click('.subtabs [data-view="stats"]'); await app.wait_for_timeout(300)
        out = await app.inner_text('#stOut')
        chk('0 %' in out and 'Con hojas abiertas' in out and 'Bo3 por sets' in out and '0-2' in out and 'valpreon' in out, 'stats view: ' + out[:400])
        await app.click('[data-stf^="lead:"]'); await app.wait_for_timeout(200)
        chk(await app.evaluate("document.querySelector('[data-stk=lead]').value") != '', 'tapping a lead filters by it')
        await b.close()
    chk(not errs, f'public errors {errs}')

async def backup():
    """Optional backup: with a token and a repository in Showdown's storage, each of your finished games is PUT to
    repeticiones/<id>.json (also private replays, whose room ends in pw), once, in the collector's format; other people's battles are not."""
    log = open(os.path.join(ROOT, 'tests', 'fixtures', 'bo3_speed_g1.log'), encoding='utf8').read().strip().split('\n')
    puts = []
    async def gh(route):
        puts.append((route.request.method, route.request.url, route.request.headers.get('authorization'), route.request.post_data))
        await route.fulfill(status=201 if len(puts) > 1 else 500, body='{}', headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, service_workers='block')
        await ctx.add_init_script("localStorage.setItem('cvgc-gh','tok123');localStorage.setItem('cvgc-gh-repo','someone/partidas')")
        await ctx.route(APP + '**', serve_app); await ctx.route(SD + '**', serve_sd); await ctx.route('https://api.github.com/**', gh)
        errs = []
        sd = await ctx.new_page(); sd.on('pageerror', lambda e: errs.append('SD ' + str(e))); await sd.goto(SD + '?u=KiriiRed'); await sd.wait_for_timeout(300)
        for room in ['battle-gen9championsvgc2026regmdbo3-77-abcpw', 'battle-gen9championsvgc2026regmdbo3-78']:
            other = room.endswith('-78')
            for l in ['|init|battle'] + [x.replace('KiriiRed', 'Otro') if other else x for x in log] + ['|request|{"x":1}']:
                await sd.evaluate("d => PS.receive(d)", '>' + room + '\n' + l)
        await sd.wait_for_timeout(800)
        chk(len(puts) >= 1 and all(x[1] == puts[0][1] for x in puts) and puts[0][0] == 'PUT' and puts[0][1].endswith('/repos/someone/partidas/contents/repeticiones/gen9championsvgc2026regmdbo3-77-abcpw.json') and puts[0][2] == 'Bearer tok123', f'backup: one PUT for your private game only {[x[:2] for x in puts]}')
        if len(puts) == 1: chk(json.loads(await sd.evaluate("localStorage.getItem('cvgc-gh-q')"))[0]['id'].endswith('abcpw'), 'backup: a failed upload stays queued')
        await sd.evaluate("window.dispatchEvent(new Event('online'))"); await sd.wait_for_timeout(800)
        chk(len(puts) >= 2 and await sd.evaluate("localStorage.getItem('cvgc-gh-q')") == '[]', f'backup: retried and saved {len(puts)}')
        if puts:
            import base64
            d = json.loads(base64.b64decode(json.loads(puts[-1][3])['content']).decode('utf8'))
            chk(d['id'] == 'gen9championsvgc2026regmdbo3-77-abcpw' and d['players'] == ['KiriiRed', 'valpreon'] and d['rating'] == 1048 and 'Reg M-D' in d['format'] and '|win|' in d['log'] and '|request|' not in d['log'], 'backup: collector format ' + str({k: str(v)[:40] for k, v in d.items()}))
        await b.close()
    chk(not errs, f'backup errors {errs}')

asyncio.run(main('es')); asyncio.run(main('en')); asyncio.run(bo3()); asyncio.run(rain()); asyncio.run(panel()); asyncio.run(series()); asyncio.run(public()); asyncio.run(backup())
print('ISSUES', len(issues)); sys.exit(1 if issues else 0)
