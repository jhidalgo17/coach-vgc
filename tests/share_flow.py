# A shared link brings a team and an opponent; junk inside it is dropped, and nothing changes until the person says so.
import asyncio, os, sys
from playwright.async_api import async_playwright
APP = os.environ.get('APP', 'http://localhost:8769/')
bad = []
def chk(c, m):
    if not c: bad.append(m); print('FAIL', m)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(permissions=['clipboard-read', 'clipboard-write'], locale='es-ES'); pg = await ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(APP + 'app.html'); await pg.wait_for_selector('#grid .gi'); await pg.click('[data-view=teams]'); await pg.locator('[data-tuse]').first.click(); await pg.click('[data-view=preview]'); await pg.click('#demo'); await pg.wait_for_timeout(600); await pg.click('#playClose'); await pg.click('#shareView')
        link = await pg.evaluate('navigator.clipboard.readText()'); chk('app.html#s=' in link, 'link copied: ' + link[:80])
        other = await (await b.new_context(locale='es-ES')).new_page(); other.on('pageerror', lambda e: errs.append(str(e)))
        await other.goto(link); await other.wait_for_selector('#dlg[open]')
        chk('Te han enviado' in await other.inner_text('#dlg') and '#s=' not in other.url, 'dialog, and the link leaves the address bar')
        await other.click('#dlg button[value=both]'); await other.wait_for_timeout(300)
        chk(await other.locator('#oppRow [data-ox]').count() == 6, 'six opponents loaded')
        await pg.evaluate("""() => { location.hash = '#s=' + btoa(JSON.stringify({ t: [{ id: '<img src=x onerror=alert(1)>' }], o: ['nope'] })); }""")
        await pg.wait_for_timeout(300); chk(not await pg.locator('#dlg[open]').count() and 'no se puede leer' in await pg.inner_text('body'), 'junk is refused')
        chk(not errs, 'no page errors ' + str(errs)); await b.close()
asyncio.run(main())
print('ISSUES', len(bad)); sys.exit(1 if bad else 0)
