"""Tournament mode (Repasar → Torneo), backup file and restore, and combined goals in the points optimizer."""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plan_flow import APP, ST, serve_app, issues, chk

async def main(lang):
    es = lang == 'es'
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block', accept_downloads=True)
        await ctx.add_init_script("localStorage.setItem('coach-lang','" + lang + "');localStorage.setItem('coach-welcome','1')")
        await ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/css'}))
        await ctx.route(APP + '**', serve_app)
        errs = []; pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(APP + 'app.html'); await pg.wait_for_selector('#grid .gi')
        await pg.click('.subtabs [data-view="teams"]'); await pg.locator('[data-tuse]').first.click()
        await pg.click('[data-group="review"]'); await pg.click('[data-view="tour"]')
        await pg.fill('#trName', 'Liga <b>x</b>'); await pg.click('#trNew')
        for name in await pg.evaluate("fetch('data.json').then(r=>r.json()).then(D=>['garchomp','incineroar','sneasler','kingambit'].map(i=>D.mons.find(m=>m.id===i)[document.documentElement.lang==='en'?'en':'es']))"):
            await pg.fill('[data-trf="add"]', name); await pg.press('[data-trf="add"]', 'Tab')
        await pg.fill('[data-trf="rival"]', 'Ana')
        for k in (0, 1):
            picks = pg.locator(f'[data-tp^="{k}:me:"]')
            for i in (0, 0, 1, 1, 2, 3): await picks.nth(i).click()   # two leads, two in the back
            await pg.click(f'[data-tres="{k}:L"]')
        chk(await pg.locator('.tg').count() == 2, lang + ': a lost 0-2 set must stop at two games')
        await pg.select_option('[data-trf="cause"]', 'juego'); await pg.fill('[data-trf="note"]', 'Protect on turn 1'); await pg.press('[data-trf="note"]', 'Tab')
        s = await pg.evaluate(ST)
        log = [g for g in s['log'] if g.get('src') == 'torneo']
        chk(len(log) == 2 and log[0]['cause'] == 'juego' and len(log[0]['plan']) == 4 and len(log[0]['lead']) == 2 and log[0]['rival'] == 'Ana', f'{lang}: tournament games in the log: {log}')
        summary = await pg.inner_text('#trSum')
        chk('0-1' in summary and 'Protect on turn 1' in summary, lang + ': summary ' + summary)
        chk(await pg.locator('#v-tour b b').count() == 0, lang + ': tournament name must be escaped')
        chk(await pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), lang + ': tournament view overflows on a phone')
        if not es:
            text = (await pg.inner_text('#v-tour')).replace('Pokémon', '')
            chk(not re.search(r'[áéíóúñ¿¡]|Partida|Ronda|Rival|Resumen|Derrota|Cerrar|Borrar', text), 'en: Spanish left in tournament: ' + text)
        # editing a result rebuilds the log, no duplicates
        await pg.click('[data-tres="1:W"]'); s = await pg.evaluate(ST)
        chk([g['res'] for g in s['log'] if g.get('src') == 'torneo'] == ['L', 'W'], lang + ': log after correcting a result')

        # backup, wipe the browser, restore
        await pg.click('[data-view="log"]')
        async with pg.expect_download() as d: await pg.click('#v-log [data-bk="save"]')
        path = await (await d.value).path(); copy = json.load(open(path))
        chk(copy['app'] == 'coach-vgc' and len(copy['data']['log']) == 2 and len(copy['data']['tours']) == 1, lang + ': backup content')
        copy['data']['log'].append({'gid': 'evil', 'res': 'W', 'ts': 1, 'date': '<img src=x onerror=window.PWN=1>', 'opp': ['"><img src=x onerror=window.PWN=1>'], 'note': '<img src=x onerror=window.PWN=1>'})
        copy['data']['team'][0]['nat'] = '"><img src=x onerror=window.PWN=1>'
        await pg.evaluate("localStorage.removeItem('vgc-coach-md-v2')"); await pg.reload(); await pg.wait_for_selector('#grid .gi')
        await pg.set_input_files('#bkFile', files=[{'name': 'c.json', 'mimeType': 'application/json', 'buffer': json.dumps(copy).encode()}])
        await pg.click('#dlg button[value="ok"]'); await pg.wait_for_timeout(300)
        s = await pg.evaluate(ST)
        chk(len(s['log']) == 3 and len(s['tours']) == 1 and len(s['team']) == 6, f"{lang}: restore: {len(s['log'])} games")
        for v in ('log', 'team'):
            await pg.click(f'[data-group="{"review" if v == "log" else "prep"}"]'); await pg.click(f'[data-view="{v}"]')
        chk(not await pg.evaluate('window.PWN'), lang + ': restored data ran as HTML')

        # two goals at once
        await pg.locator('[data-opt="0"]').click()
        foe = await pg.evaluate("fetch('data.json').then(r=>r.json()).then(D=>D.mons.find(m=>m.id==='incineroar')[document.documentElement.lang==='en'?'en':'es'])")
        await pg.fill('#optT', foe); await pg.press('#optT', 'Tab'); await pg.select_option('#optTsp', 'zero'); await pg.click('#goalAdd')
        await pg.click('[data-og="def"]'); await pg.click('#goalAdd')
        chk(await pg.locator('#optGoals [data-gdel]').count() == 2, lang + ': two goals listed')
        if await pg.locator('#goalsApply').count():
            await pg.click('#goalsApply'); s = await pg.evaluate(ST)
            chk(sum(s['team'][0]['sp'].values()) <= 66 and len(s['team'][0]['goals']) == 2, lang + ': goals applied')
        chk(not errs, f'{lang}: page errors {errs}')
        await b.close()

async def run():
    for lang in ('es', 'en'): await main(lang)
    print('tour_flow:', 'OK' if not issues else f'{len(issues)} issues'); sys.exit(1 if issues else 0)
asyncio.run(run())
