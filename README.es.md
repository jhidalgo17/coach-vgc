<p align="center"><a href="README.md">English</a> · <b>Español</b></p>

<p align="center"><img src="assets/es/banner.png" alt="Coach VGC: coach de vista previa para Pokémon Champions y Showdown" width="100%"></p>

<p align="center">
  <a href="https://jhidalgo17.github.io/coach-vgc/"><img alt="Abrir la app" src="https://img.shields.io/badge/Abrir%20la%20app-ec6a47?style=for-the-badge&logo=googlechrome&logoColor=white"></a>
  <a href="https://github.com/jhidalgo17/coach-vgc/actions/workflows/test.yml"><img alt="Pruebas" src="https://github.com/jhidalgo17/coach-vgc/actions/workflows/test.yml/badge.svg" height="28"></a>
  <a href="https://github.com/jhidalgo17/coach-vgc/actions/workflows/update.yml"><img alt="Datos del meta" src="https://github.com/jhidalgo17/coach-vgc/actions/workflows/update.yml/badge.svg" height="28"></a>
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-2b2f38?style=for-the-badge"></a>
</p>

<p align="center">
  <a href="https://jhidalgo17.github.io/coach-vgc/"><b>Web</b></a> ·
  <a href="https://jhidalgo17.github.io/coach-vgc/app.html"><b>Abrir la app</b></a> ·
  <a href="https://jhidalgo17.github.io/coach-vgc/instalar.html"><b>Ponerla en Showdown (un clic, gratis)</b></a> ·
  <a href="#-instálala-en-el-móvil">Instalar en el móvil</a> ·
  <a href="https://github.com/jhidalgo17/coach-vgc/issues/new?template=fallo.yml">Reportar un fallo</a> ·
  <a href="https://github.com/jhidalgo17/coach-vgc/issues/new?template=idea.yml">Proponer una mejora</a>
</p>

**Coach VGC** te ayuda a preparar partidas de VGC en **Pokémon Champions** y **Pokémon Showdown**, siempre con la regulación vigente. Añades los seis del rival y te dice **qué cuatro llevar y con quién abrir**, con sus razones. Además tiene una **calculadora de daño** exacta de Champions, los **equipos reales** que funcionan en los últimos torneos y un **analizador de repeticiones** que te señala los errores de cada partida.

Es gratis, funciona en cualquier móvil u ordenador, no necesita cuenta y, una vez instalada, también sin conexión.

> [!NOTE]
> Proyecto de fans y sin ánimo de lucro. Es para preparar y entrenar: en los torneos (presenciales u online) no se permite ayuda externa durante la partida.

---

## ✨ Qué hace

<table>
<tr>
<td width="50%" valign="top">

### 📊 Tus estadísticas
En Repasar → Estadísticas: tu **MVP** (el Pokémon con el que más ganas cuando lo llevas, en grande y animado), tus **hábitos** (mañana, tarde o noche: cuándo juegas mejor), % de victorias con y sin hojas abiertas, racha, ELO, tus leads más jugados y los que mejor funcionan, matchups buenos y malos por Pokémon rival, rivales que más te encuentras, tus cuatro más usados y el Bo3 por sets (sets ganados, cuánto ganas la G1, cuánto cierras tras ganarla y cuánto remontas tras perderla). Se filtra por resultado, formato, hojas, tu lead, un Pokémon rival o ELO mínimo, y tocando cualquier fila. Todo gratis y en tu navegador.

También: **importar de golpe todas tus partidas** de Showdown con tu usuario (Repeticiones → «Importar mis repeticiones»), cada una analizada; **sesiones** (partidas con menos de 2 horas entre sí) y **tus equipos** como filtros; **notas** y enlace a la repetición en cada partida del registro, y **exportar a CSV** para Excel o Google Sheets.

### 📝 Hoja de juego y optimizador de puntos
En Preparar → Hoja de juego: tu equipo completo y un plan para cada rival (los 8 mejores equipos del meta, los que más te encuentras o los que guardes), con el lead y los dos de atrás que propone el coach, por qué, tu registro contra equipos parecidos y tus notas. Se imprime o se guarda en PDF, o se copia en texto. En Mi equipo, «Optimizar puntos» calcula los mínimos puntos para ser más rápido que un rival, aguantar su ataque o asegurar un KO, y los aplica.

### 🎮 Jugar y apuntar
Añades los seis del rival y pulsas **Jugar**. **Paso 1:** qué cuatro llevar y con quién abrir, con las dos o tres razones que importan. **Durante la partida** marcas quién hay en el campo y qué movimiento usó cada uno. **Al acabar**, victoria o derrota directa a tu registro, con su análisis en Repasar. En Showdown, con el marcador de un clic, todo esto se apunta solo.

</td>
<td width="50%"><img src="assets/es/log.webp" alt="Tu registro" width="100%"></td>
</tr>
<tr>
<td width="50%"><img src="assets/es/play1.webp" alt="Qué llevar" width="100%"></td>
<td width="50%" valign="top">

### 🧠 Coach de vista previa
Toca o busca los seis del rival, o **pega su hoja abierta**. Te da los **tres mejores planes** (cuatro Pokémon + lead), cada uno con sus razones: respuestas a Espacio Raro, Viento Afín, Campo Psíquico, Intimidación, guerras de clima, Comandar…

</td>
</td>
</tr>
<tr>
<td width="50%"><img src="assets/es/matrix.webp" alt="Duelos uno a uno" width="100%"></td>
<td width="50%" valign="top">

### ⚔️ Duelos uno a uno y reglas de mesa
Una tabla muestra quién gana a quién (○ le ganas · – depende · ✕ te gana). Toca una casilla para abrirla en la calculadora. Las **reglas de mesa** te recuerdan lo que puede hacer su hoja: redirección, Vasta Guardia, Bromista, Golpe Bajo…

<img src="assets/es/rules.webp" alt="Reglas de mesa" width="100%">

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🧮 Calculadora exacta de Champions
El motor de [@smogon/calc](https://github.com/smogon/damage-calc) con los datos de Champions de [Pokémon Showdown](https://github.com/smogon/pokemon-showdown) y la fórmula de estadísticas del juego: **PS = base + puntos + 75; resto = (base + puntos + 20) × naturaleza**. Contrastada tirada a tirada con la Calculadora NCP de la comunidad (9 de 9 casos iguales). El clima y el campo se ponen solos según las habilidades.

</td>
<td width="50%"><img src="assets/es/calc.webp" alt="Calculadora de daño" width="100%"></td>
</tr>
<tr>
<td width="50%"><img src="assets/es/teams.webp" alt="Equipos reales" width="100%"></td>
<td width="50%" valign="top">

### 🏆 Equipos reales, actualizados cada día
El top 3 de los torneos recientes de la regulación vigente, separados en **Bo1 y Bo3**, y los **equipos réplica de Champions con su código** de Victory Road. Busca por Pokémon, jugador o torneo, ordena por % de victorias, popularidad, fecha o tamaño, y carga cualquier equipo como tuyo con un toque.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🎬 Análisis de repeticiones
Pega el enlace de una repetición de Showdown (o sube el archivo) y marca errores concretos por turno. Si ya la tenías apuntada, se une a esa partida del registro. Detecta: atacar a una Protección, doble ataque al mismo objetivo, Golpe Bajo o Sorpresa fallidos, prioridad bloqueada por Campo Psíquico, entrar a un golpe supereficaz… además de KOs, momento de la Mega y suerte.

**En directo desde Showdown:** desde [la página de instalación](https://jhidalgo17.github.io/coach-vgc/instalar.html) arrastras el **marcador de un clic** a tu barra de marcadores. Es gratis, no instala nada y no necesita Tampermonkey. Lo pulsas en Showdown y cada partida se apunta sola y, al acabar, va a tu registro analizada.

</td>
<td width="50%"><img src="assets/es/replay.webp" alt="Análisis de repeticiones" width="100%"></td>
</tr>
<tr>
<td width="50%"><img src="assets/es/plans.webp" alt="Planes con sus razones" width="100%"></td>
<td width="50%" valign="top">

### 📒 Tu propio registro
Cada partida que terminas se guarda (lo que llevaste, lo que trajo él, tu lead, notas, victoria o derrota). El registro te dice cuánto ganas de verdad con cada fuerza de plan, así aprendes cuándo fiarte del coach.

<img src="assets/es/log.webp" alt="Tu registro" width="100%">

</td>
</tr>
</table>

---

## 🚀 Empieza en un minuto

1. **Abre** [jhidalgo17.github.io/coach-vgc](https://jhidalgo17.github.io/coach-vgc/) (la web lo explica todo y tiene el botón **Abrir Coach VGC**) y elige **Champions** o **Showdown**, **Bo1** o **Bo3**, y tu idioma (**ES / EN**).
2. **Carga tu equipo**: en **Equipos**, pulsa *Usar como mi equipo* en cualquier equipo del meta, o pega el tuyo (formato Showdown) en **Equipo**.
3. **Añade al rival** en **Preparar → Rival**: busca sus seis, o pulsa *Pegar hoja del rival* y pega su hoja abierta (o el enlace de su pokepaste).
4. Pulsa **Jugar**: revisa los cuatro que llevar, pulsa *Empezar la partida* y, cada turno, toca quién hay en el campo y su vida.
5. **Termina la partida** y marca **Gané / Perdí**. En un Bo3, lo que trajo pesa más en la siguiente.
6. **Repasa**: sube tus repeticiones de Showdown y mira tu **Registro**.

<details>
<summary><b>📖 Guía completa: cada sección, paso a paso</b></summary>

#### Preparar → Rival
- **Rival**: toca los Pokémon legales (ordenados por uso en torneos de tu formato) o busca en español o inglés. *Pegar hoja del rival* carga sus objetos, habilidades y movimientos reales, y el coach y la calculadora dejan de suponer.
- **Megapiedras**: si lleva dos o más, aparece *¿Cuál ha megaevolucionado?*. Hasta que lo marques, el coach cuenta con que cualquiera puede; al marcar una, las demás se calculan en su forma normal.
- **Planes** (también en Jugar): cada plan muestra el lead, los dos de atrás, su fuerza (alta, media o baja) y sus pros (＋) y contras (－). La fuerza es una etiqueta: tu registro te dice cuánto vale.
- **Temporizador de 90 s**: el tiempo oficial de la vista previa.

#### Series Bo3
Marca lo que trajo (1 toque) y su lead (2 toques) en cada partida. Los planes de la siguiente tienen en cuenta lo que ya ha enseñado, pero siguen suponiendo que puede traer cualquiera de los seis.

#### Calculadora
Carga atacante y defensor de tu equipo o del suyo, cambia naturaleza, objeto, habilidad, cambios de estadísticas, estado, PS y puntos (66 en total, máximo 32 por estadística), y elige clima, campo, pantallas, Refuerzo, Compiescolta, críticos o un solo objetivo. Ves el rango en %, la probabilidad de KO y las 16 tiradas.

#### Equipos
- Filtros **Formato actual / Todos / Réplicas**.
- **Buscador** por Pokémon (también Megas), jugador o torneo, y orden por **mejor % de victorias**, **arquetipo más usado** (parte del meta con 5 o más de los mismos seis), **más recientes** o **torneo más grande**.
- **Copiar Showdown** exporta el equipo; **Copiar ficha** te lo da en texto para montarlo a mano en Champions; **Réplica** copia el código de Champions cuando existe.

#### Partidas (repeticiones)
- **Showdown**: pega el enlace de la repetición, sube el archivo descargado o pega el texto del enlace terminado en `.log`. La primera vez te pregunta qué jugador eres y recuerda tu nombre.
- **Champions** no permite exportar el registro del combate: juégala con **Jugar**, o añade una partida a mano aquí.

#### En directo (Showdown)
1. Abre [la página de instalación](https://jhidalgo17.github.io/coach-vgc/instalar.html). Lo más fácil es el **marcador de un clic**: lo arrastras a la barra de marcadores y lo pulsas en Showdown, sin instalar nada y gratis. También hay una extensión (carpeta `extension/`, o [el .zip](https://jhidalgo17.github.io/coach-vgc/coach-vgc-extension.zip) para cargarla descomprimida) y el script [`live.user.js`](https://jhidalgo17.github.io/coach-vgc/live.user.js) para Tampermonkey (en Android, con Firefox).
2. Entra en Showdown. Abajo a la derecha aparece **Coach VGC**: pulsa y el coach se acopla a la derecha de Showdown, que se estrecha para no tapar nada. Arrastra su borde para cambiar el ancho, **›** lo oculta y **⧉** lo abre en una ventana aparte. Sigue abierto aunque recargues Showdown.
3. Juega. En la vista previa salen sus seis y tus planes; cada turno se apuntan solos quién hay en el campo, la vida, los movimientos, Viento Afín, Espacio Raro, clima, campo y Megas. Al terminar, la partida va a tu registro y se analiza en Repasar y en Estadísticas, sin necesidad de guardar la repetición.
- Si abres la ventana con la partida empezada, se pone al día sola. Tu equipo se lee de Showdown, con sus puntos y naturaleza deducidos de las estadísticas.
- Si lo activas con **⤴** en el panel, al acabar cada partida tuya el script sube la repetición (como el botón «Upload and share replay» de Showdown) para que puedas importarlas por tu nombre de usuario. Viene apagado porque las repeticiones subidas son públicas.
- La primera vez, pulsa **Usar mi registro de la app** dentro del panel: el navegador te pide permiso una vez y así el panel comparte el registro con la app. Si no lo permite, abre la app una vez en una pestaña normal y vuelve a probar. El script solo lee la partida: no envía nada a Showdown ni juega por ti. No lo uses en torneos cuyas normas prohíban ayudas externas.

#### Jugar
- **Paso 1**: los cuatro recomendados y el lead (toca para cambiar), las razones clave y los otros planes.
- **Paso 2**: sus dos y tus dos en el campo (⇄ para cambiar), vida, Viento Afín, Espacio Raro y si ha megaevolucionado. Debajo de cada Pokémon, **Usó este turno**: toca el movimiento (u *Otro…*) y queda guardado turno a turno en tu registro.
- **Paso 3**: resultado, notas y, en Showdown, el enlace de la repetición (opcional) para analizarla.
- La partida se guarda sola: si cierras, vuelves al mismo turno.

</details>

---

## 📱 Instálala en el móvil

| Android (Chrome) | iPhone (Safari) | Ordenador (Chrome / Edge) |
|---|---|---|
| Abre el enlace → menú **⋮** → **Instalar aplicación** (o *Añadir a pantalla de inicio*) | Abre el enlace → **Compartir** → **Añadir a pantalla de inicio** | Abre el enlace → icono de instalar en la barra de direcciones |

Una vez instalada se abre como una app y funciona sin conexión. En el móvil las pestañas de cada sección caben en una fila y el menú queda abajo, a mano del pulgar. Tu equipo y tu registro se guardan **solo en tu dispositivo**. La web [jhidalgo17.github.io/coach-vgc](https://jhidalgo17.github.io/coach-vgc/) detecta tu dispositivo y te enseña estos pasos, con un botón **Instalar** de un toque donde el navegador lo permite. Si ya usas la app en ese dispositivo, la dirección te lleva directo a ella (añade `?inicio` para ver la web).

En **Mi equipo** tus seis aparecen de pie en una arena, animados; toca uno para ir a su ficha.

### ⚙️ Ajustes

El botón ⚙ de arriba abre los **Ajustes** (se guardan en tu dispositivo): **sprites animados** estilo pixel (como en Negro y Blanco, los de serie) o en 3D, o sin animar para gastar menos datos; activar o quitar las **animaciones** de la interfaz, y el **tema** (automático, claro u oscuro). Los sprites animados son del [Smogon Sprite Project](https://www.smogon.com/forums/threads/smogon-sprite-project.3647722/), vía Pokémon Showdown; si un Pokémon no tiene, o no hay conexión, se ve el sprite normal. Si tu dispositivo pide menos movimiento, empieza con sprites quietos y sin animaciones.

---

## 🔄 De dónde salen los datos

```mermaid
flowchart LR
  A["Pokémon Showdown<br/>legalidad · estadísticas · movimientos"] --> R
  B["API pública de Limitless<br/>equipos de torneos · Bo1/Bo3"] --> R
  C["Victory Road<br/>códigos de equipos réplica"] --> R
  D["PokeAPI<br/>nombres · sprites 2D"] --> R
  E["Pokémon Showdown<br/>sprites animados"] --> R
  R(("Robot diario<br/>GitHub Actions")) --> J["data.json"]
  J --> W["Coach VGC<br/>GitHub Pages"]
```

Cada día un GitHub Action comprueba la legalidad, recalcula el uso (total, Bo1 y Bo3), los sets más comunes y los mejores equipos, y lee los códigos réplica. Cuando empieza una regulación nueva, el robot reconstruye solo la lista de Pokémon, los nombres y los sprites.

---

## ❓ Preguntas frecuentes

<details><summary><b>¿Se puede usar en torneos?</b></summary>
Úsala para preparar y entrenar. En los torneos, presenciales u online, no se permite ayuda externa durante la partida.
</details>
<details><summary><b>¿Por qué los puntos de estadística son «supuestos»?</b></summary>
Las hojas abiertas muestran objetos, habilidades y movimientos, pero no los puntos. La app usa un reparto estándar y lo marca como supuesto; cámbialo si sabes el real.
</details>
<details><summary><b>¿Puedo importar un combate de Champions?</b></summary>
Todavía no: Pokémon Champions no exporta el registro de los combates. Juégala con <i>Jugar</i> y la partida queda registrada igualmente.
</details>
<details><summary><b>¿Se suben mis datos a algún sitio?</b></summary>
No. Tu equipo, tus partidas y tus notas se quedan en tu navegador. Las únicas peticiones de red son los archivos de la propia app y, si pegas una, la repetición de Showdown.
</details>
<details><summary><b>Algo falla o echo algo en falta.</b></summary>
<a href="https://github.com/jhidalgo17/coach-vgc/issues/new/choose">Abre un issue</a>: los revisamos cada día.
</details>

---

## 🤝 Colaborar

Ideas, fallos y traducciones son bienvenidos: mira [CONTRIBUTING.md](CONTRIBUTING.md) y la [hoja de ruta](ROADMAP.md).

<details>
<summary><b>Para desarrolladores</b></summary>

Web estática sin compilación:

| Archivo | Qué hace |
|---|---|
| `docs/index.html` | Web (página de inicio); a quien ya usa la app la manda directo a ella |
| `docs/app.html` | La app: interfaz y estado |
| `docs/sprites-ani.js` | Qué Pokémon tienen sprite animado (`scripts/anim_sprites.py`, lo ejecuta el robot diario) |
| `docs/engine.js` | Motor de la vista previa (planes, duelos, mecánicas) |
| `docs/replay.js` | Lector de repeticiones de Showdown y avisos |
| `docs/calc.js` | @smogon/calc empaquetado (`scripts/calc-entry.js`) |
| `docs/i18n.js` · `docs/i18n/en.json` | Traducciones del español al inglés |
| `scripts/update_*.py` | Robot diario de datos |
| `tests/` | Pruebas con Playwright (flujo completo + pasada en inglés) |

```bash
cd docs && python3 -m http.server 8769     # ejecutar en local
python3 tests/ui_flow.py && python3 tests/i18n_scan.py
npx esbuild scripts/calc-entry.js --bundle --minify --format=iife --outfile=docs/calc.js   # regenerar la calculadora
```

</details>

---

<sub>Proyecto de fans sin ánimo de lucro, no afiliado a Nintendo, The Pokémon Company, Game Freak ni Creatures. Pokémon y sus nombres son marcas de sus respectivos dueños. Sprites: PokeAPI. Sprites animados: Smogon Sprite Project, vía Pokémon Showdown (gratis para uso sin ánimo de lucro, con crédito). Código bajo licencia MIT.</sub>
