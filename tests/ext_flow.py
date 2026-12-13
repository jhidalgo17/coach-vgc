"""The browser extension (extension/, built by scripts/build_ext.py) runs the same live script as the userscript:
it must match docs/live.user.js, and loaded unpacked in Chromium it must add the Coach VGC button to Showdown,
only once even if the bookmark is pressed too."""
import asyncio, json, os, re, sys, tempfile
from playwright.async_api import async_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
EXT = os.path.normpath(os.path.join(ROOT, 'extension'))
SD = 'https://play.pokemonshowdown.com/'
FAKE_SD = """<!doctype html><html><head><title>Showdown</title></head><body><div id="room"></div>
<script>window.PS = { n: 0, user: { name: 'KiriiRed' }, receive(d) { this.n++; } };</script></body></html>"""
issues = []
def chk(c, msg):
    if not c: issues.append(msg); print('ISSUE', msg)
src = open(os.path.join(ROOT, 'docs', 'live.user.js'), encoding='utf-8').read()
chk(open(os.path.join(EXT, 'coach-vgc.js'), encoding='utf-8').read() == src, 'extension/coach-vgc.js is out of date: run scripts/build_ext.py')
man = json.load(open(os.path.join(EXT, 'manifest.json'), encoding='utf-8'))
chk(man['version'] == re.search(r'@version\s+([\d.]+)', src).group(1) and man['content_scripts'][0]['world'] == 'MAIN', 'manifest version / world')
async def main():
    async with async_playwright() as p:
        exe = os.environ.get('CHROME') or None
        ctx = await p.chromium.launch_persistent_context(tempfile.mkdtemp(), headless=False, executable_path=exe,
            args=['--headless=new', f'--disable-extensions-except={EXT}', f'--load-extension={EXT}'])
        await ctx.route(SD + '**', lambda r: r.fulfill(status=200, body=FAKE_SD, headers={'content-type': 'text/html'}))
        await ctx.route('https://jhidalgo17.github.io/**', lambda r: r.fulfill(status=200, body='', headers={'content-type': 'text/html'}))
        pg = ctx.pages[0] if ctx.pages else await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(SD); await pg.wait_for_timeout(1500)
        chk(await pg.locator('#cvgc-win').count() == 1, 'extension adds the Coach VGC button on Showdown')
        await pg.evaluate("""() => { const s = document.createElement('script'); s.textContent = %s; document.body.appendChild(s); }""" % json.dumps(src))
        await pg.wait_for_timeout(300)
        chk(await pg.locator('#cvgc-win').count() == 1, 'a second copy (bookmark) does not add another button')
        await ctx.close()
    chk(not errs, f'errors {errs}')
asyncio.run(main())
print('ISSUES', len(issues)); sys.exit(1 if issues else 0)
