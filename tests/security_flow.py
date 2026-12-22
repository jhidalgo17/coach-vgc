"""Security: text that comes from other people must never run as code in the app.
Player names, nicknames, formats, items and moves in a replay or in a live battle, a shared «Copiar partida» code
and the bulk import by Showdown user all carry an HTML payload here; the test walks every view and fails if any
payload ran or turned into a real element. It also checks that live lines from a page that is not Showdown are ignored."""
import asyncio, base64, json, os, re, sys
from playwright.async_api import async_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DOCS = os.path.normpath(os.path.join(ROOT, 'docs'))
APP = 'https://jhidalgo17.github.io/coach-vgc/'
SD = 'https://play.pokemonshowdown.com/'
RP = 'https://replay.pokemonshowdown.com/'
EVIL = 'https://evil.example/'
TYPES = {'.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json'}
issues = []
def chk(c, msg):
    if not c: issues.append(msg); print('FAIL', msg)
X = lambda n: f'"\'><img src=x class=pwn onerror=__x({n})>'
def evil_log():
    t = open(os.path.join(ROOT, 'tests', 'fixtures', 'bo3_g2.log'), encoding='utf8').read()
    t = t.replace('Flamigosday1Amigo', X(1)).replace('I got lazy with na', 'Lazy' + X(3)[:12])
    t = t.replace('Fast N Furious', '<svg onload=__x(4)>').replace('|tier|[Gen 9 Champions] VGC 2026 Reg M-D (Bo3)', '|tier|[Gen 9 Champions] VGC 2026 Reg M-D (Bo3)' + X(5))
    t = t.replace('|Metronome|', '|' + X(6) + '|').replace('Transform|', 'Transform,' + X(7) + '|')
    return t + '\n|raw|<img src=x onerror=__x(8)>\n|-message|' + X(9) + '\n'
async def serve(root_url, route):
    path = re.sub(r'[?#].*$', '', route.request.url[len(root_url):]) or 'index.html'
    f = os.path.normpath(os.path.join(DOCS, path))
    if not f.startswith(DOCS) or not os.path.isfile(f): return await route.fulfill(status=404, body='')
    await route.fulfill(status=200, body=open(f, 'rb').read(), headers={'content-type': TYPES.get(os.path.splitext(f)[1], 'application/octet-stream')})
LOG = evil_log()
RID = 'gen9championsvgc2026regmdbo3-77'
async def serve_rp(route):
    url = route.request.url; h = {'content-type': 'application/json', 'access-control-allow-origin': '*'}
    if '/search.json' in url:
        return await route.fulfill(status=200, body=json.dumps([{'id': RID, 'format': 'VGC' + X(10), 'players': ['KiriiRed', X(1)], 'uploadtime': 1797160000},
                                                                  {'id': '../../evil"><img src=x onerror=__x(11)>vgc', 'format': 'vgc', 'players': ['a', 'b'], 'uploadtime': 1797160001}]), headers=h)
    if RID in url: return await route.fulfill(status=200, body=json.dumps({'id': RID, 'log': LOG, 'format': 'VGC' + X(10), 'players': ['KiriiRed', X(1)], 'uploadtime': 1797160000}), headers=h)
    await route.fulfill(status=404, body='{}', headers=h)
VIEWS = [('prep', ['preview', 'plan', 'team', 'teams', 'calc']), ('review', ['replays', 'log', 'stats'])]
async def walk(app, tag):
    for g, vs in VIEWS:
        await app.click(f'[data-group="{g}"]')
        for v in vs:
            loc = app.locator(f'.subtabs [data-view="{v}"]')
            if await loc.count() and await loc.first.is_visible(): await loc.first.click(); await app.wait_for_timeout(250)
            if v == 'log':
                for d in await app.locator('#log details').all():
                    try: await d.locator('summary').first.click(timeout=500)
                    except Exception: pass
            if v == 'stats':
                for b in (await app.locator('#stOut [data-stf]').all())[:6]:
                    try: await b.click(timeout=500); await app.wait_for_timeout(100)
                    except Exception: pass
    hits = await app.evaluate('window.__hits'); els = await app.evaluate("document.querySelectorAll('.pwn, svg[onload]').length")
    chk(not hits and not els, f'{tag}: payload ran {hits} or became an element ({els})')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, locale='es-ES', service_workers='block', permissions=['clipboard-read', 'clipboard-write'])
        await ctx.add_init_script("window.__hits = []; window.__x = n => window.__hits.push(n); localStorage.setItem('coach-turnhelp','1')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(re.compile(r'https://play\.pokemonshowdown\.com/sprites/.*'), lambda r: r.fulfill(status=404, body=''))
        await ctx.route(APP + '**', lambda r: serve(APP, r)); await ctx.route(RP + '**', serve_rp)
        FAKE = """<!doctype html><body><script>window.CVGC_APP_URL='%s';window.PS={user:{name:'KiriiRed'},receive(d){}}</script><script src="%slive.user.js"></script></body>""" % (APP, APP)
        await ctx.route(SD + '**', lambda r: r.fulfill(status=200, body=FAKE, headers={'content-type': 'text/html'}))
        await ctx.route(EVIL + '**', lambda r: r.fulfill(status=200, body='<!doctype html><body>evil</body>', headers={'content-type': 'text/html'}))
        errs = []
        app = await ctx.new_page(); app.on('pageerror', lambda e: errs.append(str(e)))
        await app.goto(APP + 'app.html'); await app.wait_for_timeout(1500)
        await app.click('[data-mode="showdown"]')
        await app.click('[data-group="review"]'); await app.click('.subtabs [data-view="replays"]')
        await app.fill('#sdName', 'KiriiRed'); await app.dispatch_event('#sdName', 'change')
        # 1) a pasted replay log
        await app.click('[data-group="review"]'); await app.click('.subtabs [data-view="replays"]')
        await app.fill('#rpText', LOG); await app.click('#rpGo'); await app.wait_for_timeout(1200)
        await walk(app, 'pasted replay')
        chk(len(await app.inner_text('#rpOut')) > 200, 'the hostile replay was analysed: ' + (await app.inner_text('#rpOut'))[:200])
        # 3) bulk import by Showdown user with hostile search results
        await app.click('[data-group="review"]'); await app.click('.subtabs [data-view="replays"]')
        await app.click('#rpBulk'); await app.wait_for_timeout(2500)
        await walk(app, 'bulk import')
        # 2) a shared «Copiar partida» code whose every text field is a payload
        g = await app.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2')).log.slice(-1)[0] || null")
        chk(g is not None, 'the imported replay landed in the log')
        def poison(v, k=''):
            if isinstance(v, str): return v if k in ('gid',) else X(20)
            if isinstance(v, (int, float)) and not isinstance(v, bool) and k != 'ts': return X(23)
            if isinstance(v, list): return [poison(x) for x in v]
            if isinstance(v, dict): return {kk: poison(x, kk) for kk, x in v.items()}
            return v
        g2 = poison(g or {}); g2['gid'] = 'evil1'; g2['replay'] = 'javascript:__x(21)'
        code = 'COACHVGC1:' + base64.b64encode(json.dumps({'g': g2, 'log': LOG, 'me': X(22)}).encode()).decode()
        await app.click('[data-group="review"]'); await app.click('.subtabs [data-view="replays"]')
        await app.fill('#rpText', code); await app.click('#rpGo'); await app.wait_for_timeout(1200)
        await walk(app, 'shared game code')
        chk(await app.locator('a[href^="javascript:"]').count() == 0, 'no javascript: links from a shared game')
        await app.close()
        # 4) live: hostile lines from Showdown, and lines from a page that is not Showdown
        ctx2 = ctx
        sd = await ctx2.new_page(); await sd.goto(SD); await sd.wait_for_timeout(300)
        async with ctx2.expect_page() as pi: await sd.click('#cvgc-win')
        lv = await pi.value; lv.on('pageerror', lambda e: errs.append('LIVE ' + str(e))); await lv.wait_for_load_state(); await lv.wait_for_timeout(1500)
        room = 'battle-gen9championsvgc2026regmdbo3-88'
        await sd.evaluate("d => PS.receive(d)", '>' + room + '\n|init|battle\n' + LOG)
        await lv.wait_for_timeout(1500)
        await walk(lv, 'live battle')
        ev = await ctx2.new_page(); await ev.goto(EVIL)
        n0 = len((await lv.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2'))"))['log'])
        await ev.evaluate("""() => { const w = window.open('%sapp.html?live=1', 'x'); setTimeout(() => w.postMessage({cvgc:'lines', room:'battle-evil-1', from:0, lines:['|init|battle','|player|p1|a','|win|a'], me:'a'}, '*'), 2500); }""" % APP)
        await ev.wait_for_timeout(4000)
        n1 = len((await lv.evaluate("JSON.parse(localStorage.getItem('vgc-coach-md-v2'))"))['log'])
        chk(n1 == n0, 'lines from a page that is not Showdown are ignored')
        chk(not errs, f'no page errors {errs[:3]}')
        await b.close()
asyncio.run(main())
print('ISSUES', len(issues)); sys.exit(1 if issues else 0)
