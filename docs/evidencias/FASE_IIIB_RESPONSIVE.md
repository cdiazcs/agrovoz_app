# Evidencia: diseño adaptable (Fase III-B)

**Estado:** se aplicaron cambios de CSS y las comprobaciones estáticas automáticas pasan. **La verificación visual está pendiente.** No se abrió ningún navegador desde esta sesión, así que nada de lo siguiente se ha visto en pantalla.

No se cambió la lógica ni los textos de `app.js`. Solo se modificaron `styles.css`, la versión de caché de `sw.js` y las pruebas.

## Causas probables encontradas (paso 0)

`styles.css:1` es una sola línea minificada; se cita el selector.

| # | Archivo y línea | Causa | Efecto probable |
|---|---|---|---|
| 1 | `styles.css:1` `.toast{right:24px;max-width:350px}` | Ancho fijo de 350 px anclado a la derecha. | A 320 px, el aviso (y su botón Deshacer) se sale por la izquierda. |
| 2 | `styles.css:1` `@media(max-width:950px){.nav{display:flex;flex:1;overflow-x:auto}}` | `.nav` es un hijo flex sin `min-width:0`: su ancho mínimo es el de todos los enlaces. | Entre 671 y 950 px la barra lateral ensancha la página en vez de desplazarse, y "Diseños" queda fuera. |
| 3 | `styles.css:1` `.hero{grid-template-columns:1.35fr .65fr}` y `.alt-layout{repeat(3,1fr)}` | `1fr` tiene un mínimo automático (`min-content`). | Con zoom CSS (sin reflujo por media query) o con texto ampliado, el contenido puede ensanchar la grid. Es el candidato principal del desborde de 12 px de `FASE_2_ZOOM_CSS_DIAGNOSTICO.json`, pero no está confirmado. |
| 4 | `styles.css:1` `.alt-layout` en una columna solo a ≤670 px | Tres maquetas de móvil (borde de 8 px y `.mic-big` de 100 px) en tres columnas hasta 671 px. | Diseños apretado o desbordado entre 671 y 950 px. |
| 5 | `styles.css:1` `.crop-grid{minmax(150px,1fr)}` | Mínimo fijo de 150 px. | Riesgo bajo a 320 px dentro de tarjetas con relleno. |
| 6 | `styles.css:1` `.modal{max-width:530px;padding:25px}` + `.modal-wrap{padding:18px}` | Relleno acumulado. | A 320 px el texto del diálogo queda en unos 234 px. No desborda, pero queda estrecho. |
| 7 | `styles.css:1` `.listitem{display:flex}` (671–950 px) | Hijos sin `min-width:0`. | Las preguntas largas del Historial pueden empujar el botón fuera. |
| 8 | `styles.css:1` `.user-switch{max-width:170px}` y `.status{white-space:nowrap}` | La barra superior (`app.js:163-166`: Comandos, estado, selector y Simular offline) solo envuelve a ≤768 px y el selector no ocupa todo el ancho. | Controles apretados entre 769 y 950 px; el selector queda corto en móvil. |
| 9 | `styles.css:1` `body{min-width:320px}` | Mínimo igual al ancho de pantalla. | No se cambió: solo afecta a una ventana de 320 px con barra de desplazamiento clásica. Queda anotado. |
| — | `app.js` (estilos inline) | Solo márgenes, colores, `text-align` y `white-space:pre-line`; ninguno fija anchos. | Ninguno causa desborde, así que no se movió ninguno. |

## Cambios hechos (bloque "Fase III-B" al final de `styles.css`)

- **Grids:** `.hero`, `.alt-layout` y `.crop-grid` usan `minmax(0,…)` o `min(150px,100%)`. Los hijos de `.grid`, `.alt-layout`, `.crop-grid` y `.listitem` llevan `min-width:0`.
- **a) Barra superior** (≤950 px): `.top-actions` ocupa una fila completa y envuelve sus controles. En ≤670 px el selector de usuario ocupa todo el ancho.
- **b) Navegación** (≤950 px): `.nav{min-width:0}` con `padding-inline-end` y `scroll-padding`, para que "Diseños" sea alcanzable al desplazarse.
- **c) 320 px:** nueva media query `max-width:360px` con menos relleno en `.main`, `.card`, `.hero` y el modal, botones de `.btnrow` a todo el ancho y `.status` con salto de línea. `.hero` se vuelve a declarar en una columna dentro de ≤670 px para que la regla nueva no anule la móvil.
- **d) Diseños** (≤950 px): una columna y `.alt-screen{min-height:0;height:auto}`.
- **e) Modal y aviso:** `max-width:min(…, calc(100vw - 32px))`. En ≤670 px el aviso va de `left:16px` a `right:16px` y es flex con salto de línea, así que Deshacer baja de fila en lugar de cortarse.
- **f) Zoom 200 %:** el cambio de grids a `minmax(0,…)` ataca la causa más probable. **No está verificado:** hay que volver a medir.
- **g) Estilos inline:** sin cambios (ver la tabla).
- **`sw.js`:** caché `agrovoz-shell-v10-pwa`. Ninguna prueba dependía de `v9`; se actualizó la mención en `OFFLINE_LLM.md`.

## Pruebas automáticas, 2026-12-01

| Prueba | Antes | Después |
|---|---|---|
| `node --check` sobre `app.js`, `sw.js` y los 4 módulos | 6/6 | 6/6 |
| `node tests/smoke.test.cjs` | 8/8 | 8/8 |
| `node --test tests/*.test.cjs` | 105/105 | 110/110 |

Pruebas nuevas en `tests/fase3b-responsive.test.cjs`:
1. Las media queries de 950, 670 y 360 px están presentes.
2. `.modal`, `.toast` y `.alt-screen` no tienen `width` ni `height` fijos mayores de 320 px, y el modal y el aviso limitan su ancho con `calc(100vw - 32px)`.
3. En móvil, el hero y Diseños quedan en una columna (incluido el orden de cascada), el selector y el aviso van a todo el ancho y `.nav` tiene `min-width:0`.
4. La meta viewport sigue en `index.html`.
5. `sw.js` usa la caché v10 o posterior (v11 en la III-C, v12 en la III-D, v13 en la III-D2).

Son comprobaciones estáticas del CSS: no miden el diseño renderizado.

## Verificación visual pendiente

**Procedimiento:**
1. En Chrome, abrir DevTools y activar Device Toolbar (Ctrl+Shift+M). Recargar dos veces para que se active la caché actual (v13 desde la Fase III-D2).
2. En cada ancho, revisar Inicio, Consultar (con el diálogo de revisión abierto), Resultado, Historial, Comunidad, Mi perfil (y pulsar "Quitar acceso sugerido" para ver el aviso con Deshacer) y Diseños.
3. Comprobar en cada pantalla:
   - La barra superior se ve completa.
   - La navegación es alcanzable hasta "Diseños".
   - No hay desplazamiento horizontal de la página (solo la barra de navegación en móvil). Se puede medir en la consola con `document.documentElement.scrollWidth <= document.documentElement.clientWidth`.
   - Los modales se ven completos.
   - La consulta y el resultado son legibles.
4. Zoom nativo al 200 %: ventana de 1280 px y Ctrl + hasta 200 %. Repetir la medición de la consola y, si es posible, `body.style.zoom=2` como en el diagnóstico de la Fase 2.
5. Guardar las capturas como `docs/evidencias/FASE_IIIB_<ancho>.png`.

| Ancho | Resultado esperado | Resultado obtenido | Captura |
|---|---|---|---|
| 320 px | Una columna; selector y aviso a todo el ancho; botones a todo el ancho; navegación desplazable; sin scroll horizontal. | Pendiente | Pendiente `FASE_IIIB_320.png` |
| 375 px | Igual que en 320 px, con relleno normal. | Pendiente | Pendiente `FASE_IIIB_375.png` |
| 414 px | Igual que en 375 px. | Pendiente | Pendiente `FASE_IIIB_414.png` |
| 768 px | Barra lateral arriba con navegación desplazable; tarjetas en dos columnas; Diseños en una columna; barra superior envuelta. | Pendiente | Pendiente `FASE_IIIB_768.png` |
| 950 px | Igual que en 768 px; "Diseños" alcanzable en la navegación. | Pendiente | Pendiente `FASE_IIIB_950.png` |
| 1024 px | Barra lateral fija; tres columnas; Diseños en tres columnas. | Pendiente | Pendiente `FASE_IIIB_1024.png` |
| Zoom 200 % (1280 px) | Reflujo como a 640 px; `scrollWidth <= clientWidth`; el desborde de 12 px ya no aparece. | Pendiente | Pendiente `FASE_IIIB_zoom200.png` |
| Teléfono real | Igual que en 375 o 414 px; el aviso con Deshacer no tapa el botón. | Pendiente | Pendiente `FASE_IIIB_telefono.png` |
