"""Regenerate the README screenshots (assets/<lang>/*.webp, or $OUT) from the live app served on localhost:8769,
and refresh the copies the home page uses (docs/img/<lang>/) so it always shows the app as it is now."""
import asyncio, os
from playwright.async_api import async_playwright
from PIL import Image
URL = os.environ.get('URL', 'http://localhost:8769/app.html')
OUT = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
DOCS_IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'img')
SAMPLE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'sample.txt')

def save(png, path, max_h=None):
    im = Image.open(png).convert('RGB')
    if max_h and im.height > max_h: im = im.crop((0, 0, im.width, max_h))
    im.save(path, 'WEBP', quality=82, method=6)

async def shoot(lang):
    d = os.path.join(OUT, lang); os.makedirs(d, exist_ok=True); tmp = '/tmp/shot.png'
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, color_scheme='dark')
        await ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='.toast{display:none!important}';document.head.appendChild(s)})"); await ctx.add_init_script(f"localStorage.setItem('coach-lang','{lang}');localStorage.setItem('coach-welcome','1')"); pg = await ctx.new_page()
        async def go(v): await pg.evaluate('v => document.querySelector(`[data-view="${v}"]`).click()', v)
        async def el(sel, path, max_h=None, pad=14):
            await pg.add_style_tag(content='nav.tabs{display:none!important}')
            loc = pg.locator(sel); await loc.scroll_into_view_if_needed(); bb = await loc.bounding_box()
            await pg.screenshot(path=tmp, full_page=True, clip={'x': max(0, bb['x'] - pad), 'y': max(0, bb['y'] - pad + await pg.evaluate('scrollY')), 'width': min(390, bb['width'] + 2 * pad), 'height': bb['height'] + 2 * pad})
            save(tmp, path, max_h)
            await pg.evaluate("document.querySelectorAll('style').forEach(s=>{if(s.textContent.includes('nav.tabs{display:none'))s.remove()})")
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.add_style_tag(content='.toast{visibility:hidden!important}')
        await pg.screenshot(path=tmp); save(tmp, f'{d}/start.webp')
        await go('teams'); await pg.wait_for_timeout(200)
        await pg.fill('#tq', 'Floette'); await pg.dispatch_event('#tq', 'input'); await pg.wait_for_timeout(200)
        await pg.screenshot(path=tmp); save(tmp, f'{d}/teams.webp')
        await pg.fill('#tq', ''); await pg.dispatch_event('#tq', 'input')
        await pg.click('[data-tuse]'); await go('preview'); await pg.click('#demo'); await pg.wait_for_timeout(600)
        await pg.screenshot(path=tmp); save(tmp, f'{d}/play1.webp')
        await pg.click('[data-pstart]'); await pg.locator('[data-pslot^="op:0:"]').nth(0).click(); await pg.locator('[data-pslot^="op:1:"]').nth(3).click(); await pg.wait_for_timeout(700)
        await pg.evaluate("document.querySelector('#play h2.pt:nth-of-type(3)') && document.querySelectorAll('#play h2.pt')[2].scrollIntoView({block:'start'})"); await pg.wait_for_timeout(200)
        await pg.click('#playClose'); await pg.evaluate("localStorage.removeItem('x')"); await pg.evaluate("document.querySelector('#play').open && document.querySelector('#play').close()")
        await pg.evaluate("document.querySelector('#oppRow').scrollIntoView({block:'start'}); scrollBy(0,-70)"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=tmp); save(tmp, f'{d}/preview.webp')
        await el('#plans', f'{d}/plans.webp', 1500)
        await pg.click('[data-choose="0"]'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelectorAll('details.more').forEach(d => d.open = true)")
        await el('#helpOn .two > div >> nth=0', f'{d}/matrix.webp', 1400)
        await el('#alerts', f'{d}/rules.webp', 1400)
        await go('calc'); await pg.wait_for_timeout(500)
        await pg.locator('#cOut').scroll_into_view_if_needed(); await pg.evaluate("scrollBy(0,-260)"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=tmp); save(tmp, f'{d}/calc.webp')
        await pg.click('[data-mode="showdown"]'); await go('replays')
        await pg.fill('#rpText', open(SAMPLE).read()); await pg.click('#rpGo'); await pg.wait_for_timeout(300)
        await pg.click('[data-rpme="p2"]'); await pg.wait_for_timeout(300)
        await el('#rpOut', f'{d}/replay.webp', 1600)
        await pg.click('#rpSave'); await pg.click('[data-mode="champions"]')
        await go('preview'); await pg.click('#cur [data-play]'); await pg.click('[data-pend]'); await pg.click('[data-pres="W"]'); await pg.wait_for_timeout(200)
        await go('log'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=tmp); save(tmp, f'{d}/log.webp')
        await b.close()

async def main():
    import shutil
    for lang in ('en', 'es'):
        await shoot(lang)
        if os.environ.get('OUT'): continue
        for f in os.listdir(os.path.join(DOCS_IMG, lang)):
            src = os.path.join(OUT, lang, f)
            if os.path.exists(src): shutil.copy(src, os.path.join(DOCS_IMG, lang, f))
asyncio.run(main())
