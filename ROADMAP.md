# Hoja de ruta de Coach VGC

Ideas pensadas desde quien juega. Se trabaja una cada día, empezando por arriba; las sugerencias de los usuarios ([Issues](https://github.com/jhidalgo17/coach-vgc/issues)) pasan por delante si son fallos o si varias personas piden lo mismo.

Cada mejora se publica solo si pasan las pruebas automáticas (`tests/ui_flow.py`).

## Prioridad alta: lo que se usa en cada partida
- [x] Ayudante de partida en 3 pasos (qué llevar, consejo turno a turno con cálculos reales, resultado) y «Solo apuntar» en lugar del modo torneo.
- [x] App reorganizada en Preparar / Jugar / Repasar.
- [x] Ayudante con criterio de jugador: ir ganando o perdiendo, tu baza y su amenaza, jugada más probable del rival, jugada segura frente a lectura, cambios.
- [x] Ayudante: marcar los movimientos usados cada turno (rival y tuyos); Protección repetida y objetos Elegidos en la predicción.
- [x] Repetición de Showdown unida a la partida del ayudante: consejos frente a jugadas.
- [x] Ayudante: deducir velocidades por el orden en que se movieron (quién fue antes) para afinar los repartos del rival.
- [x] Velocidades contra el rival concreto: en Previa, un botón «Velocidades» que muestre tus seis frente a sus seis (con su hoja real si la has pegado), con Viento Afín, Espacio Raro, Pañuelo Elección y −1 de Velocidad.
- [x] Pegar la hoja abierta del rival (Showdown o Champions) para cargar sus seis con objeto, habilidad y movimientos reales.
- [x] Escalones de velocidad: tu equipo frente a los 30 más usados, con Viento Afín, Espacio Raro, Pañuelo Elección, parálisis y −1 de Tumba Rocas/Viento Hielo.
- [x] Hoja de daños de un vistazo: tus seis contra sus seis con el mejor ataque de cada uno (quién hace KO a quién de un golpe o de dos). En Rival → «Daños de un vistazo».
- [x] Temporizador de la vista previa con vibración a los 30 y 10 segundos.
- [x] En directo desde Showdown: script (Tampermonkey) que lee la partida y rellena el ayudante turno a turno; al acabar va al registro, analizada.
- [x] En directo: panel con estadísticas de la sesión (victorias por lead, rivales más vistos) al terminar cada partida.
- [ ] Notas por rival en Bo3 entre partidas («abrió con…», «guarda Espacio Raro detrás»), visibles al empezar la partida siguiente.

## Prioridad media: preparar y aprender
- [ ] Registro por arquetipo: % de victorias contra lluvia, sol, Espacio Raro, Viento Afín… y qué lead te funciona contra cada uno.
- [ ] Repasos de partidas con turnos clave marcados en una línea de tiempo.
- [ ] Repartos de puntos con objetivos («aguanta Puño Fuego de Incineroar», «supera a Garchomp neutral») calculados por la calculadora.
- [x] Exportar tu equipo a pokepast.es con un toque (botón «Subir a pokepast.es» en Mi equipo).
- [ ] Compartir un equipo o una vista previa con un enlace.
- [ ] Guía de primer uso (tres pasos) para quien abre la app por primera vez.

## Para llegar a más gente
- [x] Versión en inglés (botón ES/EN) con nombres oficiales en inglés. Todo texto nuevo necesita su traducción en `docs/i18n/en.json`; `tests/i18n_scan.py` falla si queda español en modo inglés.
- [ ] Nombres y textos en otros idiomas de la comunidad (francés, italiano, alemán, portugués).
- [ ] Página de novedades dentro de la app.

## Calidad
- [x] Pruebas automáticas de la interfaz en cada cambio (GitHub Actions).
- [ ] Pruebas de la calculadora contra casos conocidos de la Calculadora NCP.
- [ ] Accesibilidad: lectores de pantalla, contraste y tamaño de los botones.
