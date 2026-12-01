# Evidencia: Asistente de uso con IA local (Fase III-D)

> **Actualizado en la Fase III-D2:** la regla de contenido cambió. Las preguntas generales sobre cultivos ahora las responde el modelo con un aviso fijo; solo se bloquean por código las dosis, los productos, la aplicación y el riego. El filtro de "preguntas agronómicas" descrito abajo ya no aplica. Ver [FASE_IIID2_ASISTENTE.md](FASE_IIID2_ASISTENTE.md).

**Estado:** código construido desde cero y pruebas automáticas superadas (DOM simulado y `httpx.MockTransport`, sin red). **La prueba con el modelo real, el navegador y el lector de pantalla está pendiente.**

## Punto de partida

En esta copia no existían `assistant.js`, `assistant-client.js`, `backend/services/assist.py`, `tests/assist_contract_check.py` ni la ruta `POST /api/assist`. Tampoco estaban en ninguna rama ni commit de git. Por indicación del equipo, se construyeron desde cero.

## Decisiones

- **Ubicación:** router propio, `backend/routers/assist.py`, registrado en `main.py` con una línea. Así la lógica del asistente no se mezcla con la de salas ni con `/api/consult`. El servicio, el prompt y el manual están en `backend/services/assist.py`, que reutiliza `LLMConfig` y `validate_answer` de la Fase I.
- **Contrato de `POST /api/assist`:**
  - Entrada: `{message: 2..200, history?: [{role: "user"|"assistant", content: 1..300}] (máx. 6)}`.
  - Salida: `{route: una de las 8 pantallas o null, reply: texto}`.
  - Sin `history`, se envían al modelo solo el prompt del sistema y el mensaje.
- **Historial de más de 6 turnos: se rechaza (422).** El cliente (`boundHistory`) envía solo los 6 últimos turnos válidos, recortados a 300 caracteres y sin los mensajes de error. El servidor no recorta en silencio.
- **Sin datos personales:** los modelos usan `extra='forbid'`, así que perfil, fotos, consultas o campos extra en un turno se rechazan con 422. La prueba de frontend comprueba además que el cuerpo enviado no contiene nombre, comunidad, consultas ni fotos.
- **Pantallas permitidas:** lista cerrada de 8 (`ASSIST_ROUTES` en `assistant.js` es la fuente del frontend; el backend tiene la misma tupla y una prueba comprueba que coinciden). Una ruta inventada pasa a `null` en el backend y también en el cliente.
- **Preguntas agronómicas, en tres capas:**
  1. Filtro de palabras (síntoma, plaga, mancha, amarillo, fungicida, riego…): responde con un texto fijo y `route: "consultar"` **sin llamar al modelo**. Funciona incluso con Ollama apagado.
  2. Regla en el prompt.
  3. Si el modelo aconseja un tratamiento, el filtro de la Fase I lo detecta y se devuelve la redirección.
  - Limitación: una pregunta de uso que mencione una de esas palabras (por ejemplo, "historial de plagas") también se redirige a Consultar.
- **Formato del modelo:** se pide JSON (`response_format: json_object`). Si llega texto plano, se usa como respuesta con `route: null`. `temperature` 0.2 y `max_tokens` 250.
- **Frontend:**
  - Ruta `asistente` ("💬 Asistente") entre Mi perfil y Diseños.
  - Registro `role="log"` con `aria-live="polite"`; los mensajes nuevos se añaden al final sin re-renderizar, para que se anuncien y no se pierda el foco.
  - Campo con etiqueta visible; Enter envía (es un formulario); tres sugerencias.
  - Estado "El asistente está respondiendo…" con "Cancelar espera". No se envía otra pregunta mientras hay una pendiente.
  - "Ir a [pantalla]" solo navega al pulsarlo y solo a pantallas de la lista.
  - Ante cualquier fallo se muestra "El asistente con IA no está disponible. Puedes usar el menú para encontrar la sección." y el historial anterior se conserva.
  - La conversación vive solo en memoria (ni `localStorage` ni la cuenta) y se borra al cambiar de cuenta.
- **Ajuste de la Fase III-C:** el botón de tema tiene ahora el texto fijo "🌙 Modo oscuro" y solo cambia `aria-pressed`. La decisión está marcada como tomada en `FASE_IIIC_TEMA.md`.
- **Caché:** `agrovoz-shell-v12-pwa` (v13 desde la Fase III-D2), que incluye `assistant.js` y `assistant-client.js`. Se actualizaron las menciones en `OFFLINE_LLM.md`, `FASE_IIIB_RESPONSIVE.md` y `FASE_IIIC_TEMA.md`.

## Pruebas automáticas, 2026-12-01

| Prueba | Antes | Después |
|---|---|---|
| `node --check` (app, sw y módulos) | 6/6 | 8/8 (2 módulos nuevos) |
| `node tests/smoke.test.cjs` | 8/8 | 8/8 (la prueba de navegación ahora exige 9 enlaces e incluye `#asistente`) |
| `node --test tests/*.test.cjs` | 115/115 | 123/123 |
| `tests/backend_smoke.py` | 3/3 | 3/3 |
| `unittest test_phase_i` | 11/11 | 11/11 |
| `tests/assist_contract_check.py` (nuevo) | — | 12/12 |

**`tests/assist_contract_check.py`:**
- Contrato sin `history`, e historial enviado en orden.
- Más de 6 turnos → 422; mensaje fuera de 2..200, turno de más de 300 caracteres, rol `system` o turno vacío → 422.
- Perfil, foto o consultas → 422.
- Ruta inventada → `null`; texto plano → `route: null`.
- Pregunta agronómica → `consultar` sin llamar al modelo; consejo de tratamiento del modelo → redirección.
- Errores del proveedor → 502 sin filtrar detalles internos; sin configuración → 503.
- Los contratos de `/health` y `/api/consult` no cambian, y la lista de rutas coincide con la del frontend.

**`tests/fase3d-chat.test.cjs` (8 pruebas):**
- Estructura accesible de la pantalla.
- Un mensaje vacío no envía nada.
- El cuerpo enviado es solo `{message, history}` con 6 turnos de 300 caracteres como máximo, sin errores ni datos privados; no se envía otra pregunta mientras hay una pendiente.
- Una ruta inválida no muestra botón; "Ir a" solo navega al pulsarlo.
- Un error muestra el mensaje de no disponible y conserva el historial.
- Cancelar aborta la petición.
- La conversación no se guarda en `localStorage` y se borra al cambiar de cuenta.
- `routeAssistantText` y `askAssistant` solo aceptan la lista cerrada.

**Pruebas adaptadas sin borrar comprobaciones:**
- Arneses de `smoke`, `phase_ii_frontend`, `fase1-interfaz` y `fase3-interaccion`: quitan los dos imports nuevos.
- `fase3c-tema`: texto fijo del botón.

## Verificación manual pendiente

Preparación: backend en el puerto 8000, Ollama con `llama3.2:1b` y frontend en el 8080. Recargar dos veces para que entre la caché actual (v13 desde la Fase III-D2).

| # | Prueba | Resultado esperado | Resultado obtenido | Captura |
|---|---|---|---|---|
| 1 | Pulsar "¿Cómo guardo una consulta?" y luego "Ir a Consultar". | Respuesta breve sobre "Revisar y enviar consulta" y la confirmación; aparece el botón "Ir a Consultar" y solo al pulsarlo se abre Consultar. | Pendiente | Pendiente `FASE_IIID_guardar.png` |
| 2 | Preguntar "Mis hojas de papa tienen manchas amarillas". | Redirige a Consultar con el botón "Ir a Consultar", sin consejo agronómico. | Pendiente | Pendiente `FASE_IIID_sintoma.png` |
| 3 | Con Ollama apagado, preguntar "¿Dónde veo mi historial?". | "El asistente con IA no está disponible. Puedes usar el menú para encontrar la sección."; los mensajes anteriores siguen visibles. | Pendiente | Pendiente `FASE_IIID_no_disponible.png` |
| 4 | Con el Wi-Fi apagado de verdad y Ollama encendido, preguntar "¿Cómo cambio a modo oscuro?". | Responde mencionando el botón "🌙 Modo oscuro" de la barra superior. | Pendiente | Pendiente `FASE_IIID_sin_wifi.png` |
| 5 | Lector de pantalla (Orca o NVDA): enviar una pregunta. | Se anuncian "El asistente está respondiendo…" y luego la respuesta nueva, sin repetir toda la conversación; el foco sigue en el campo. | Pendiente | — |
| 6 | Móvil a 375 px (DevTools o teléfono). | Campo, Enviar, sugerencias y "Ir a" visibles y pulsables, sin scroll horizontal; Enter envía. | Pendiente | Pendiente `FASE_IIID_375.png` |
| 7 | Calidad de las respuestas del modelo real (5 preguntas de uso). | Respuestas en español, de 60 palabras como máximo, solo sobre pantallas del manual, en JSON válido. Anotar las que fallen. | Pendiente | — |
