"""Game sheet (Preparar → Hoja de juego) and the points optimizer (Mi equipo → Optimizar puntos), in Spanish and English.
Checks the plans for the meta's top teams, notes saved per rival, keeping one on the sheet, sending it to Rival,
the text copy, the print layout, and the three optimizer goals with Apply."""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DOCS = os.path.normpath(os.path.join(ROOT, 'docs'))
APP = 'https://jhidalgo17.github.io/coach-vgc/'
TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.css': 'text/css', '.webmanifest': 'application/manifest+json'}
issues = []
def chk(c, msg):
    if not c: issues.append(msg); print('ISSUE', msg)
async def serve_app(route):
    path = re.sub(r'[?#].*$', '', route.request.url[len(APP):]) or 'index.html'
    f = os.path.normpath(os.path.join(DOCS, path))
    if not f.startswith(DOCS) or not os.path.isfile(f): return await route.fulfill(status=404, body='')
    await route.fulfill(status=200, body=open(f, 'rb').read(), headers={'content-type': TYPES.get(os.path.splitext(f)[1], 'application/octet-stream')})
ST = "JSON.parse(localStorage.getItem('vgc-coach-md-v2'))"

async def main(lang):
    es = lang == 'es'
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900}, service_workers='block')
        await ctx.add_init_script("localStorage.setItem('coach-lang','" + lang + "')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app)
        errs = []; pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(APP + 'app.html'); await pg.wait_for_timeout(1500)
        chk(await pg.locator('#upd').count() == 0, 'no update notice when the site has the same version')
        sw = open(os.path.join(DOCS, 'sw.js'), encoding='utf-8').read()
        await pg.route(APP + 'sw.js', lambda r: r.fulfill(status=200, body=re.sub(r"const CACHE = '[^']+'", "const CACHE = 'coach-vgc-v999'", sw), headers={'content-type': 'text/javascript'}))
        await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(500)
        chk(await pg.locator('#upd').is_visible() and (await pg.inner_text('#upd')).strip().startswith('Hay una versión nueva' if es else 'A new version'), 'update notice when sw.js names a new version')
        await pg.click('#updX'); chk(await pg.locator('#upd').count() == 0, 'update notice closes')
        await pg.unroute(APP + 'sw.js')
        await pg.click('.subtabs [data-view="teams"]'); await pg.locator('[data-tuse]').first.click(); await pg.wait_for_timeout(300)
        await pg.click('.subtabs [data-view="plan"]'); await pg.wait_for_timeout(600)
        cards = pg.locator('#planList .mp')
        chk(await cards.count() == 8, f'8 meta plans, got {await cards.count()}')
        txt = await pg.inner_text('#planList')
        chk(txt.count('Lead') >= 8, 'each plan has a lead')
        chk(await pg.locator('#planTeam .ts > div').count() == 6, 'my six on the sheet')
        await pg.locator('#planList [data-mpnote]').first.fill('T1 Sorpresa al Incineroar'); await pg.wait_for_timeout(900)
        s = await pg.evaluate(ST); mp = s.get('mplans') or {}
        chk(any(v.get('note') == 'T1 Sorpresa al Incineroar' for v in mp.values()), f'note saved {mp}')
        await pg.locator('#planList [data-mpkeep]').first.click(); await pg.wait_for_timeout(200)
        await pg.select_option('#planSrc', 'mine'); await pg.wait_for_timeout(300)
        chk(await cards.count() == 1, f'only the kept rival, got {await cards.count()}')
        t = await pg.evaluate('planText()')
        chk('T1 Sorpresa al Incineroar' in t and 'Lead' in t, 'text copy: ' + t[:200])
        await pg.emulate_media(media='print'); await pg.wait_for_timeout(200)
        chk(await pg.evaluate("getComputedStyle(document.querySelector('#planList .pnote')).display") == 'block' and await pg.evaluate("getComputedStyle(document.querySelector('#planPrint')).display") == 'none', 'print layout shows notes and hides buttons')
        await pg.screenshot(path=f'/tmp/plan_print_{lang}.png', full_page=True)
        await pg.emulate_media(media='screen')
        await pg.locator('#planList [data-mpuse]').first.click(); await pg.wait_for_timeout(500)
        s = await pg.evaluate(ST)
        chk(len(s['opp']) == 6 and not await pg.locator('#v-preview').is_hidden(), 'rival sent to Rival')
        # optimizer
        await pg.click('.subtabs [data-view="team"]'); await pg.wait_for_timeout(300)
        await pg.locator('#team [data-opt]').first.click(); await pg.wait_for_timeout(200)
        chk(await pg.evaluate("document.querySelector('#optDlg').open"), 'optimizer opens')
        await pg.fill('#optT', 'Garchomp'); await pg.dispatch_event('#optT', 'change'); await pg.wait_for_timeout(200)
        o = await pg.inner_text('#optOut')
        chk(re.search(r'puntos en Velocidad|No llegas|Con tu naturaleza' if es else r'points in Speed|outspeed|With your nature', o), 'speed: ' + o)
        await pg.click('[data-og="def"]'); await pg.wait_for_timeout(300); o = await pg.inner_text('#optOut')
        chk(re.search(r'aguantas|No aguantas' if es else r'survive', o, re.I), 'bulk: ' + o)
        await pg.click('[data-og="ko"]'); await pg.wait_for_timeout(300); o = await pg.inner_text('#optOut')
        chk(re.search(r'debilita' if es else r'KO|knock', o, re.I), 'KO: ' + o)
        await pg.click('[data-og="spe"]'); await pg.wait_for_timeout(100); await pg.fill('#optT', 'Torkoal'); await pg.dispatch_event('#optT', 'change'); await pg.wait_for_timeout(100); await pg.select_option('#optTsp', 'min'); await pg.wait_for_timeout(200)
        before = (await pg.evaluate(ST))['team'][0]['sp']
        if await pg.locator('#optApply').count():
            await pg.click('#optApply'); await pg.wait_for_timeout(300)
            after = (await pg.evaluate(ST))['team'][0]['sp']
            chk(after.get('spe', 0) == 0 and not await pg.evaluate("document.querySelector('#optDlg').open"), f'apply speed points {before} -> {after}')
        else: chk(False, 'apply button for an easy speed target')
        if not es:
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from i18n_scan import SPANISH, ALLOW, JS
            left = set()
            if await pg.evaluate("document.querySelector('#optDlg').open"): await pg.evaluate("document.querySelector('#optDlg').close()")
            await pg.click('.subtabs [data-view="plan"]'); await pg.select_option('#planSrc', 'meta'); await pg.wait_for_timeout(500)
            left |= {x for x in await pg.evaluate(JS) if SPANISH.search(ALLOW.sub('', x)) and 'Sorpresa al' not in x}
            await pg.click('.subtabs [data-view="team"]'); await pg.locator('#team [data-opt]').first.click(); await pg.fill('#optT', 'Garchomp'); await pg.dispatch_event('#optT', 'change')
            for g in ['spe', 'def', 'ko']:
                await pg.click(f'[data-og="{g}"]'); await pg.wait_for_timeout(250)
                left |= {x for x in await pg.evaluate(JS) if SPANISH.search(ALLOW.sub('', x))}
            chk(not left, f'Spanish left in English: {sorted(left)[:20]}')
        await b.close()
    chk(not errs, f'errors {errs}')

if __name__ == '__main__':
    asyncio.run(main('es')); asyncio.run(main('en'))
    print('ISSUES', len(issues)); sys.exit(1 if issues else 0)
