# Contributing · Colaborar

**English** · [Español](#español)

Thanks for helping! You don't need to code to contribute.

- 🐞 **Found a bug?** [Report it](https://github.com/jhidalgo17/coach-vgc/issues/new?template=fallo.yml) with the steps and, if you can, a screenshot. For damage calcs, include both sets.
- 💡 **Missing something?** [Suggest it](https://github.com/jhidalgo17/coach-vgc/issues/new?template=idea.yml) as a player: what you want and when you'd use it.
- 🗺️ **What's next** is in the [roadmap](ROADMAP.md). Issues are reviewed every day; bugs and ideas several people ask for go first.

### Code
1. Run it: `cd docs && python3 -m http.server 8769` and open `http://localhost:8769`.
2. Keep it a static site with no build step (except `docs/calc.js`, rebuilt from `scripts/calc-entry.js`).
3. **Texts**: the interface is written in Spanish (Spain). Every new or changed text needs its English version in `docs/i18n/en.json` (exact strings, or templates where `{0}`, `{1}`… are dynamic values and `{0#}` matches a number). Game names come from the data, never hard-coded.
4. **No invented numbers**: meta data must come from a source (Showdown, Limitless, Victory Road, PokeAPI). Damage comes from the calculator.
5. **Tests** must pass: `python3 tests/ui_flow.py` (full flow, dark and light) , `python3 tests/i18n_scan.py` (no Spanish left in English mode) and `python3 tests/live_flow.py` (a Showdown battle fed live through `docs/live.user.js`). GitHub Actions runs them on every push.
6. **New regulation**: edit `scripts/config.json` (name, start date, new species) and run *Actualizar datos del meta* with *Reconstruir*.
7. README screenshots: `python3 scripts/readme_shots.py && python3 scripts/readme_banner.py` with the local server running.

---

## Español

¡Gracias por ayudar! No hace falta saber programar para colaborar.

- 🐞 **¿Has visto un fallo?** [Repórtalo](https://github.com/jhidalgo17/coach-vgc/issues/new?template=fallo.yml) con los pasos y, si puedes, una captura. Si es un cálculo de daño, pon los dos sets.
- 💡 **¿Echas algo en falta?** [Propónlo](https://github.com/jhidalgo17/coach-vgc/issues/new?template=idea.yml) como jugador: qué quieres y cuándo lo usarías.
- 🗺️ **Lo que viene** está en la [hoja de ruta](ROADMAP.md). Los issues se revisan cada día; primero los fallos y las ideas que pide más gente.

### Código
1. Ejecútalo: `cd docs && python3 -m http.server 8769` y abre `http://localhost:8769`.
2. Sigue siendo una web estática sin compilación (salvo `docs/calc.js`, que se genera desde `scripts/calc-entry.js`).
3. **Textos**: la interfaz está escrita en español de España. Todo texto nuevo o cambiado necesita su versión en inglés en `docs/i18n/en.json` (textos exactos o plantillas donde `{0}`, `{1}`… son valores dinámicos y `{0#}` es un número). Los nombres del juego salen de los datos, nunca escritos a mano.
4. **Nada de cifras inventadas**: los datos del meta deben venir de una fuente (Showdown, Limitless, Victory Road, PokeAPI). El daño, de la calculadora.
5. **Las pruebas** deben pasar: `python3 tests/ui_flow.py` (flujo completo, modo oscuro y claro) , `python3 tests/i18n_scan.py` (que no quede español en modo inglés) y `python3 tests/live_flow.py` (una partida de Showdown recibida en directo con `docs/live.user.js`). GitHub Actions las ejecuta en cada push.
6. **Regulación nueva**: edita `scripts/config.json` (nombre, fecha de inicio, Pokémon nuevos) y lanza *Actualizar datos del meta* con *Reconstruir*.
7. Capturas del README: `python3 scripts/readme_shots.py && python3 scripts/readme_banner.py` con el servidor local en marcha.
