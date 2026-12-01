# Evidencia: mejoras de interacción (Fase III)

**Estado:** cambios aplicados y pruebas automáticas superadas (DOM simulado). **La prueba manual está pendiente.** Nada de esta lista se validó con un lector de pantalla ni en un navegador real.

## Qué cambió

### 1. Modo LLM por defecto para cuentas nuevas
- `llm-client.js`: nueva función `checkProviderHealth()`. Consulta `GET http://127.0.0.1:8000/health` con un límite de 3 s y devuelve `true` solo si `provider_configured === true`. Cualquier error devuelve `false`.
- `app.js`: al cargar se llama a `detectDefaultMode()`. Las cuentas de fábrica ya no traen `mode:'demo'`. `modeOf(a)` devuelve `a.mode` si existe; si no, el modo detectado (`server` con backend configurado, `demo` en cualquier otro caso).
- No se escribe nada en la cuenta: el modo detectado solo vive en memoria. Una cuenta con `mode` guardado no cambia.
- **Nota para la demo:** un navegador que ya guardó `agrovozdemo_v3` antes de este cambio tiene `mode:'demo'` en las tres cuentas y lo conserva. Para ver el comportamiento nuevo hay que borrar los datos del sitio o elegir el modo en Mi perfil.

### 2. Diálogo accesible en lugar de `confirm()`
- Ya no queda ningún `confirm()` en `app.js`.
- Riesgo alto, con diálogo propio:
  - Revisión antes de enviar una consulta (`modal='review'`).
  - Olvidar o restablecer el aprendizaje (`modal='learning'`, irreversible).
  - Publicar una alerta comunitaria (diálogo que ya existía).
- Los tres diálogos reutilizan la estructura de `renderModal`:
  - `role="dialog"`, `aria-modal="true"`, `aria-labelledby` y `aria-describedby`.
  - Foco inicial en **Cancelar**.
  - Se cierran con Escape o con un clic en el fondo, con el foco atrapado dentro.
  - Al cerrar, el foco vuelve al control que abrió el diálogo (`modalReturn`).
- Riesgo bajo, sin confirmación: quitar el acceso sugerido (ver punto 3).
- En la app no existe una acción para "borrar historial", así que no se añadió ningún diálogo para ella.

### 3. Deshacer
- Acción elegida: **Mi perfil → Quitar acceso sugerido**.
- Muestra un aviso con el botón **Deshacer** durante 8 segundos. Al pulsarlo se restauran `quickAccess` y `quickSuggestionDismissed` de esa cuenta y se guardan.
- Cualquier aviso posterior anula el Deshacer pendiente. Las acciones irreversibles no ofrecen Deshacer.

## Pruebas automáticas (sin red ni base de datos), 2026-12-01

| Prueba | Antes | Después |
|---|---|---|
| `node --check` sobre `app.js`, `sw.js` y los 4 módulos | 6/6 | 6/6 |
| `node tests/smoke.test.cjs` | 8/8 | 8/8 |
| `node --test tests/*.test.cjs` | 100/100 | 105/105 |
| `tests/backend_smoke.py` (control) | 3/3 | 3/3 |

Pruebas nuevas en `tests/fase3-interaccion.test.cjs`:
1. Modo por defecto con backend (`server`) y sin backend (`demo`, tanto si responde `false` como si hay error de red), y comportamiento de `checkProviderHealth`.
2. Una cuenta con modo guardado no cambia.
3. Diálogo de revisión: `role="dialog"`, foco en Cancelar; Escape no envía nada y devuelve el foco.
4. Diálogo de aprendizaje: cancelar no borra; confirmar sí borra.
5. Deshacer: temporizador de 8 s, restauración guardada en `localStorage` y anulación por un aviso posterior.

Arneses adaptados, sin borrar pruebas: `smoke.test.cjs`, `phase_ii_frontend.test.cjs` y `fase1-interfaz.test.cjs`. Ahora aceptan el diálogo (`confirm-review` / `acceptReview()`) o lo cierran con Escape, en lugar de simular `confirm()`.

## Pendiente de prueba manual

| # | Prueba | Resultado esperado | Resultado obtenido |
|---|---|---|---|
| 1 | Datos del sitio borrados, backend y Ollama activos; recargar. | El pie dice "IA local…" y Mi perfil muestra "LLM conectado" seleccionado. | Pendiente |
| 2 | Igual que el 1, pero con el backend apagado. | Modo demostración. | Pendiente |
| 3 | Enviar una consulta con lector de pantalla (Orca o NVDA). | Se anuncian el diálogo, su título y su texto. El foco está en Cancelar, Tab no sale del diálogo, Escape lo cierra y el foco vuelve a "Revisar y enviar consulta". | Pendiente |
| 4 | Restablecer aprendizaje con teclado y lector de pantalla. | Igual que el 3; Cancelar no borra nada. | Pendiente |
| 5 | Quitar acceso sugerido y pulsar Deshacer antes de 8 s. | Vuelve el acceso en Inicio. | Pendiente |
| 6 | Quitar acceso sugerido, **recargar** y buscar el Deshacer. | El Deshacer no sobrevive a la recarga (solo está en memoria) y el cambio queda guardado. Confirmar que esto es aceptable. | Pendiente |
| 7 | Lector de pantalla con el aviso de Deshacer. | El aviso (`role="status"`) se anuncia y el botón es alcanzable con Tab antes de 8 s. | Pendiente |
