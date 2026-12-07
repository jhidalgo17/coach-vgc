# Coach VGC · Pokémon Champions

Herramienta web para preparar partidas de VGC en **Pokémon Champions** y **Showdown**: vista previa (qué 4 llevar y con quién abrir), calculadora de daño, equipos reales del meta y análisis de repeticiones de Showdown.

**Web:** se publica con GitHub Pages desde la carpeta `docs/`. En Android se instala como app desde Chrome (menú ⋮ → *Instalar aplicación* o *Añadir a pantalla de inicio*) y funciona sin conexión.

## Qué hace
- **Vista previa:** tocas los seis del rival y propone 3 planes (4 + lead) con sus razones, duelos uno a uno y «reglas de mesa» (Campo Psíquico, Espacio Raro, Viento Afín, Intimidación, clima…). Temporizador de 90 s y seguimiento de series Bo3.
- **Calculadora:** motor de [@smogon/calc](https://github.com/smogon/damage-calc) con las estadísticas, especies y potencias de Champions del repositorio de [Pokémon Showdown](https://github.com/smogon/pokemon-showdown). Fórmula de estadísticas de Champions: PS = base + puntos + 75; resto = (base + puntos + 20) × naturaleza.
- **Equipos:** top 3 de los torneos recientes de la regulación vigente, separados en Bo1 y Bo3, exportables a Showdown o a Champions.
- **Repeticiones:** analiza un log de Showdown y marca errores mecánicos por turno.
- **Modo torneo:** un interruptor oculta todas las ayudas. No uses las ayudas durante partidas de torneos oficiales.

## Datos y actualización automática
Un GitHub Action (`.github/workflows/update.yml`) se ejecuta cada día:
1. `scripts/update_base.py` comprueba en Showdown qué Pokémon son legales. Si cambia la regulación, reconstruye la lista, los nombres en español (PokeAPI) y la hoja de sprites 2D.
2. `scripts/update_meta.py` lee la [API pública de Limitless](https://play.limitlesstcg.com/api) (pocas peticiones al día y espaciadas), calcula el uso de cada Pokémon (total, Bo1 y Bo3), sus sets más comunes y los mejores equipos. También lee los equipos réplica de Champions con su código desde [Victory Road](https://victoryroad.pro/champions-replica/).

Al cambiar de regulación, edita `scripts/config.json` (nombre, fecha de inicio y Pokémon nuevos) y lanza el workflow a mano con «Reconstruir».

## Desarrollo
Es una web estática sin compilación: `docs/index.html`, `engine.js` (vista previa), `replay.js` (repeticiones) y `calc.js`. Este último se genera con `scripts/calc-entry.js`:
```
npm i @smogon/calc esbuild
npx esbuild scripts/calc-entry.js --bundle --minify --format=iife --outfile=docs/calc.js
```

## Avisos
Proyecto de fans sin ánimo de lucro, no afiliado a Nintendo, The Pokémon Company, Game Freak ni Creatures. Pokémon y sus nombres son marcas de sus respectivos dueños. Los sprites proceden de PokeAPI. El código está bajo licencia MIT.

## Sugerencias y hoja de ruta

¿Echas algo en falta o has visto un fallo? Abre un [issue](https://github.com/jhidalgo17/coach-vgc/issues/new/choose). Lo que viene está en [ROADMAP.md](ROADMAP.md).

## Idiomas

Español de España e inglés (botón ES/EN). La interfaz está escrita en español; las traducciones viven en `docs/i18n/en.json` y los nombres de Pokémon, movimientos, objetos y habilidades salen de los datos oficiales en inglés. `tests/i18n_scan.py` comprueba que no quede texto en español en modo inglés.
