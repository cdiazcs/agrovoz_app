# Evidencia: modo oscuro (Fase III-C)

**Estado:** cambios aplicados; contrastes calculados y pruebas automáticas superadas. **La verificación visual y con lector de pantalla está pendiente.** No se abrió ningún navegador desde esta sesión.

## Decisiones

- **Primer uso:** si no hay preferencia guardada, se sigue la del sistema (`matchMedia('(prefers-color-scheme: dark)')`).
- **Preferencia guardada:** clave `agrovoz_theme` en `localStorage`, con valor `"light"` o `"dark"`. Cualquier otro valor se ignora y se usa la del sistema.
- **Sin cambios en la cuenta:** el tema es una preferencia del navegador, no del perfil. No se guarda en `db` ni en la cuenta.
- **Antes de pintar:** un script en `<head>` de `index.html`, antes del CSS, pone `data-theme` en `<html>`. Va envuelto en `try/catch`, así que funciona aunque `localStorage` esté bloqueado.
- **Botón** en `.top-actions`: texto fijo "🌙 Modo oscuro" (desde la Fase III-D); `aria-pressed="true"` cuando el oscuro está activo; acción `toggle-theme`. Cambia el atributo, guarda en `localStorage` (si falla, el cambio sigue en la sesión) y actualiza solo `aria-pressed`, sin `render()`, para no perder el foco.
- **Tema claro sin cambios:** las variables nuevas tienen los valores anteriores (`--bg:#f5f7f1`, `--surface:#fff`, `--surface-2:#fff`, `--text:#263d32`, `--text-muted:#597063`).
- **Decisión tomada (Fase III-D):** con `aria-pressed`, la recomendación ARIA es que el nombre del botón no cambie. En la Fase III-C el texto alternaba ("☀️ Modo claro" en oscuro), y un lector de pantalla diría "Modo claro, presionado". Desde la Fase III-D el texto es fijo, "🌙 Modo oscuro", y el estado lo comunica solo `aria-pressed`.

## Diagnóstico (paso 0)

**`styles.css`: 102 colores fijos fuera de `:root`.** Casi todos están en la línea 1, minificada.
- Fondos blancos (`#fff` / `white`) en: `.skip-link`, `.topbar`, `.user-switch`, `.card`, `.btn.light`, `.field`, `.step`, `.listitem`, `.modal`, `.alt-screen`, `.empty`, `.query-status` (l. 5) y `var(--white)` en `.voice-tools` (l. 57) y `.home-more` (l. 78).
- Tintes claros: `.banner` y `.banner.warn`, `.notice` y `.notice.positive`, `.status` y `.status.offline`, `.tag` (y sus variantes), `.btn.secondary`, `.btn.danger`, `.crop-item`, `.step.current`, `.image-preview`, `.image-drop`, `.result-box`, `.kbd`, `.alt-screen .mic-big`, `.mini-grid span`, `.mini-bar` y `.loading-bar`.
- Textos fijos: `p` `#476154`, `.field-hint`, `.crop-meta`, `.result-lead`, `.field` y el error `#923b28` (l. 7 y 36).
- Contornos de foco fijos `#164a37`: l. 17, 22 y 42. Serían invisibles sobre fondo oscuro.
- Problema de diseño: `--deep` es a la vez el fondo de `.sidebar` y un color de texto y foco.

**`app.js`: 3 colores inline.**
- `pageInicio` (l. 177): `color:#d0f4df` en la etiqueta del hero. Va sobre el degradado verde, que no cambia en oscuro, así que se conservó.
- `pageAlternativas` (l. 232 y 234): `background:#e5f3e8` en dos `.mini-bar`. En oscuro dejarían texto claro sobre fondo claro, así que se movieron a la clase `.mini-bar.accent`.

**`index.html`:** el script se insertó justo antes de `<link rel="stylesheet">`.

## Cambios

- **`styles.css`, fondos:** se sustituyeron 14 fondos blancos por `var(--surface)` o `var(--surface-2)` (los campos y el selector de usuario). Se mantuvieron por ser semánticos: `.hero .btn.secondary` (botón blanco sobre verde), el texto blanco de `.btn` y el fondo y texto de `.toast`.
- **`styles.css`, bloque `[data-theme="dark"]` al final:**
  - Redefine las variables y aclara textos y enlaces (el párrafo con `:where(p)` para no anular `.hero p` ni `.banner p`).
  - Mantiene el fondo oscuro de la barra lateral aunque `--deep` pase a ser un color claro.
  - Avisos con fondo oscuro, texto claro y el mismo tono: verde para lo informativo y ámbar para advertencias y "Sin conexión".
  - Foco amarillo `#f8e19a`. El verde de marca `#207451` sigue como fondo del botón primario.
  - En total, una regla de variables y 31 reglas oscuras sobre colores fijos.
- **`app.js`:** botón y acción `toggle-theme` (`isDark`, `themeLabel`, `toggleTheme`) y los 2 colores inline pasados a una clase. No hay cambios de lógica de negocio.
- **`index.html`:** script de tema de una línea dentro de `try/catch`.
- **`sw.js`:** caché `agrovoz-shell-v11-pwa` (v12 en la III-D, v13 en la III-D2). Se actualizaron las menciones en `OFFLINE_LLM.md` y `FASE_IIIB_RESPONSIVE.md`.
- **`tests/fase3b-responsive.test.cjs`:** ahora exige caché v10 o posterior, en lugar de exactamente v10. La comprobación se conserva.

## Contrastes calculados (WCAG 2.x, valores leídos de `styles.css`)

Mínimo exigido: 4.5:1 para texto normal y 3:1 para el título del hero (texto grande). Si el fondo es un degradado, se usa el peor extremo.

| Combinación | Claro | Oscuro |
|---|---|---|
| Texto general sobre fondo | 10.83 | 14.48 |
| Texto sobre tarjeta | 11.69 | 12.81 |
| Párrafo sobre tarjeta | 6.76 | 10.14 |
| Texto secundario sobre tarjeta | 5.35 | 8.62 |
| Ayuda de campo sobre tarjeta | 4.65 | 8.62 |
| Texto de campo | 11.35 | 11.14 |
| Enlace sobre tarjeta | 5.71 | 9.07 |
| Banner informativo | 7.34 | 10.26 |
| Banner de advertencia (Sin conexión) | 6.34 | 10.47 |
| Aviso | 7.64 | 10.47 |
| Aviso positivo | 8.05 | 10.04 |
| Estado Con conexión | 7.20 | 9.35 |
| Estado Sin conexión | 6.74 | 9.64 |
| Botón primario | 5.71 | 5.71 |
| Botón secundario | 6.16 | 9.70 |
| Botón claro | 5.71 | 10.08 |
| Botón de peligro | 6.04 | 9.47 |
| Aviso flotante (toast) | 7.85 | 7.85 |
| Mensaje de error de consulta | 7.30 | 8.30 |
| Etiqueta ámbar | 5.86 | 9.64 |
| Texto del hero sobre degradado | 4.54 | 4.54 |
| Título del hero (grande, mín. 3) | 4.54 | 4.54 |

- **Mínimos:** 4.54 en ambos temas (el texto del hero sobre el extremo claro del degradado, `#238659`; es igual en los dos temas y apenas supera 4.5). Sin contar el hero, el mínimo es 4.65 en claro ("Ayuda de campo") y 5.71 en oscuro ("Botón primario").
- **Limitaciones:** el cálculo usa los valores del CSS, no el render. No cubre transparencias, imágenes, el texto de los emojis ni los estilos de `rooms-client.js`.

## Pruebas automáticas, 2026-12-01

| Prueba | Antes | Después |
|---|---|---|
| `node --check` sobre `app.js`, `sw.js` y los 4 módulos | 6/6 | 6/6 |
| `node tests/smoke.test.cjs` | 8/8 | 8/8 |
| `node --test tests/*.test.cjs` | 110/110 | 115/115 |

Pruebas nuevas en `tests/fase3c-tema.test.cjs`:
1. Contraste del tema claro (22 combinaciones).
2. Contraste del tema oscuro (22 combinaciones).
3. El tema claro conserva sus valores.
4. El script de `index.html` va antes del CSS. Se ejecuta con preferencia guardada o sin ella, con el sistema en claro u oscuro, con un valor inválido y con `localStorage` bloqueado.
5. `toggleTheme` se ejecuta en un DOM mínimo: cambia el atributo, el texto y `aria-pressed`, no llama a `render()` ni toca la cuenta y funciona aunque `localStorage` falle.

## Verificación manual pendiente

**Procedimiento:**
1. En Chrome, recargar dos veces para que entre la caché actual (v13 desde la Fase III-D2).
2. Para emular el sistema oscuro: DevTools → Rendering → "Emulate CSS media feature prefers-color-scheme: dark", o cambiar el tema del sistema operativo.
3. Para simular el primer uso: en la consola, `localStorage.removeItem('agrovoz_theme')` y recargar.

| # | Prueba | Resultado esperado | Resultado obtenido | Captura |
|---|---|---|---|---|
| 1 | Sistema en oscuro, sin `agrovoz_theme`, primer uso. | La app abre en oscuro sin destello claro y el botón dice "🌙 Modo oscuro" con `aria-pressed="true"`. | Pendiente | Pendiente `FASE_IIIC_primer_uso.png` |
| 2 | Pulsar el botón y recargar. | El tema cambia sin perder el foco del botón y, tras recargar, se mantiene el elegido aunque el sistema diga lo contrario. | Pendiente | Pendiente `FASE_IIIC_recarga.png` |
| 3 | Lector de pantalla (Orca o NVDA) sobre el botón. | Se anuncia como botón de alternancia con su estado (presionado o no presionado) al pulsarlo. Debe oírse "Modo oscuro, botón de alternancia, presionado" (o "no presionado"). | Pendiente | — |
| 4 | En oscuro: banner, diálogo de revisión, diálogo de aprendizaje y aviso con Deshacer. | Texto legible, avisos con su tono (verde o ámbar), modal completo y botón Deshacer visible. | Pendiente | Pendiente `FASE_IIIC_avisos.png`, `FASE_IIIC_modal.png` |
| 5 | En oscuro: "Simular offline" y un error de consulta (backend apagado). | Banner y estado "Sin conexión" legibles; mensaje de error rojo claro legible. | Pendiente | Pendiente `FASE_IIIC_offline.png`, `FASE_IIIC_error.png` |
| 6 | En oscuro: Diseños, Parcelas, Historial, Comunidad y Mi perfil. | Ningún bloque claro con texto claro y foco visible (amarillo) al usar Tab. | Pendiente | Pendiente `FASE_IIIC_<pantalla>.png` |
| 7 | `localStorage` bloqueado (ventana privada con cookies bloqueadas). | El botón cambia el tema en la sesión, sin errores en la consola. | Pendiente | — |
