"""English-mode pass: walk every view and report text that still looks Spanish."""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
URL = os.environ.get('URL', 'http://localhost:8769/app.html')
WORDS = r"de|del|el|la|los|las|tu|tus|su|sus|con|sin|para|que|un|una|en|es|por|al|lo|le|se|más|está|hay|qué|cómo|partida|partidas|equipo|equipos|rival|turno|turnos|ganas|pierde|pierden|fuerza|alta|baja|tiradas|golpes|ataque|ataques|victorias|victoria|derrota|jugador|torneo|torneos|ver|copiar|usar|nada|ninguno|ninguna|guardar|pega|toca|elige|abre|detrás|lleva|llevar|planes|mi|registro|guardar|sorpresa|golpe|bajo|campo|espacio|raro|viento|guardia|juego|fecha|llevé|resultado|causa"
SPANISH = re.compile(r"[áéíóúñ¿¡]|\b(?i:" + WORDS + r")\b|(?<![\w-]) y (?![\w-])")
ALLOW = re.compile(r"^EN$|Cambiar a español|pokepast\.es|Pokémon|Flabébé|Gdańsk|Victory Road|Limitless|PokeAPI|Showdown|Champions|Español|ES\b|Idioma")
JS = """() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, p = n.parentElement; if (!p || ['SCRIPT','STYLE','TEXTAREA'].includes(p.nodeName) || p.closest('[data-noi18n],[hidden]') ) continue;
    const t = n.nodeValue.replace(/\\s+/g,' ').trim(); if (t) out.push(t); }
  document.querySelectorAll('[placeholder],[title],[aria-label],[data-l]').forEach(e => ['placeholder','title','aria-label','data-l'].forEach(a => { const v = e.getAttribute(a); if (v) out.push(v); }));
  return out; }"""
async def main():
    found = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1200, 'height': 900})
        await ctx.add_init_script("localStorage.setItem('coach-turnhelp','1');localStorage.setItem('coach-lang','en')"); pg = await ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1800)
        async def scan(tag):
            for t in await pg.evaluate(JS):
                s = ALLOW.sub('', t)
                if SPANISH.search(s): found.setdefault(t, tag)
        async def view(v): await pg.evaluate("v => document.querySelector(`[data-view=\"${v}\"]`).click()", v); await pg.wait_for_timeout(250)
        for v in ['preview', 'calc', 'teams', 'replays', 'log', 'team']: await view(v); await scan('empty ' + v)
        await view('teams'); await pg.click('[data-tuse]'); await view('preview'); await pg.click('#demo'); await pg.wait_for_timeout(400); await pg.evaluate("document.querySelector('#play').open && document.querySelector('#play').close()"); await scan('preview')
        await pg.click('[data-choose="1"]'); await pg.wait_for_timeout(200); await scan('chosen')
        await pg.click('#cur [data-play]'); await pg.wait_for_timeout(300); await scan('play step 1')
        await pg.click('[data-pstart]'); await pg.locator('[data-pslot^="op:0:"]').nth(0).click(); await pg.locator('[data-pslot^="op:1:"]').nth(1).click(); await pg.wait_for_timeout(600); await scan('play turn')
        # who moved first + deduced speed (find an opponent move and one of mine with the same priority)
        done = False
        for ok in [await e.get_attribute('data-pmv') for e in await pg.locator('#playBody [data-pmv^="o"]').all()]:
            await pg.click(f'[data-pmv="{ok}"]')
            for mk in [await e.get_attribute('data-pmv') for e in await pg.locator('#playBody [data-pmv^="m"]').all()]:
                await pg.click(f'[data-pmv="{mk}"]')
                if await pg.locator('[data-pord$=":o"]').count(): done = True; break
                await pg.click(f'[data-pmv="{mk}"]')
            if done: break
            await pg.click(f'[data-pmv="{ok}"]')
        if done:
            await pg.wait_for_timeout(200); await scan('play order'); await pg.locator('[data-pord$=":o"]').first.click(); await pg.click('[data-pnext]'); await pg.wait_for_timeout(400); await scan('play deduced speed')
        await pg.click('[data-pfx="twme"]'); await pg.click('[data-pfx="tr"]'); await pg.wait_for_timeout(400); await scan('play field')
        await pg.click('[data-pend]'); await scan('play result'); await pg.click('[data-pback]'); await pg.click('#playClose')
        await pg.click('[data-oe="0"]'); await pg.wait_for_timeout(200); await scan('opp dialog'); await pg.keyboard.press('Escape')
        await pg.click('[data-fmt="bo3"]'); await pg.wait_for_timeout(250); await scan('bo3'); await pg.click('[data-fmt="bo1"]')
        await view('calc'); await pg.wait_for_timeout(300); await scan('calc')
        await view('teams'); await pg.click('[data-tst]'); await pg.wait_for_timeout(200); await scan('teams')
        await pg.click('[data-tf="all"]'); await scan('teams all'); await pg.click('[data-tf="rep"]'); await pg.wait_for_timeout(200); await scan('replicas')
        await pg.click('[data-mode="showdown"]'); await view('replays'); await pg.click('#rpDemo'); await pg.wait_for_timeout(500); await scan('replay demo')
        sample = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'sample.txt')).read()
        await pg.fill('#rpText', sample); await pg.click('#rpGo'); await pg.wait_for_timeout(300); await scan('replay who')
        await pg.click('[data-mode="champions"]'); await view('preview'); await pg.click('#cur [data-play]'); await pg.click('[data-pend]'); await pg.click('[data-pres="L"]'); await pg.wait_for_timeout(200)
        await view('log'); await scan('log'); await view('stats'); await scan('stats'); await pg.click('[data-stf]'); await pg.wait_for_timeout(200); await scan('stats filtered'); await view('team'); await scan('team')
        await b.close()
    for t, tag in found.items(): print(f'[{tag}] {t}')
    print('LEFT', len(found), 'errors', errs)
    sys.exit(1 if found or errs else 0)
if __name__ == "__main__": asyncio.run(main())
