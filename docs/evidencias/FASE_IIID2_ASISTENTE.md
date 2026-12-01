# Evidencia: Asistente con LLM local, aviso y voz (Fase III-D2)

**Estado:** cambios aplicados y pruebas automáticas superadas (`httpx.MockTransport` y DOM simulado, sin red). **No se probó con Ollama real, ni el dictado en Chrome, ni con lector de pantalla.**

## Diagnóstico: por qué parecían respuestas fijas

Se demostró ejecutando la ruta con un proveedor simulado que registra la petición:

1. **El texto "No hay información sobre cultivos de papa" no existe en el código.** Una búsqueda en `AgroVoz-App`, `backend` y `tests` no lo encuentra, así que lo generó el modelo.
2. **"sabes que es un cultivo de café" sí llegaba al modelo.** `is_agronomic` devolvía `False` porque "café" no estaba entre las palabras clave, y la petición se enviaba a Ollama.
3. **El prompt de la Fase III-D solo hablaba del uso de la app** ("solo sobre cómo usar la app", "si no lo sabes, dilo", "no des consejos agrícolas") y no mencionaba ningún cultivo. Ante una pregunta sobre café, el modelo se negaba.
4. **"papa" no aparece en el prompt** (0 coincidencias). Solo pudo llegar al modelo desde el historial de la conversación, que se envía tal cual, o inventarla el modelo. El backend devolvía su texto sin cambios.
5. **El único texto fijo real era `REDIRECT_REPLY`.** Se devolvía sin llamar al modelo para cualquier pregunta con "mancha", "amarillo", "plaga", etc. Por eso parte de las respuestas eran idénticas.

## Regla de contenido

- **Permitido**, responde el modelo con `source: "llm"`: preguntas generales sobre cultivos y conceptos, síntomas explicados en términos generales y uso de la app.
- **Aviso fijo** (`notice`) en toda respuesta: "Respuesta del modelo local, no validada por un agrónomo. Para decisiones sobre tu cultivo, consulta a un agrónomo." El frontend lo muestra debajo de cada respuesta del modelo y rechaza una respuesta `llm` que llegue sin aviso.
- **Bloqueado por código, antes del modelo** (`source: "regla-dosis"`, `route: "consultar"`, explicación general fija): dosis y unidades (ml, litros, gramos, kg, cc, mezcla), productos químicos (pesticida, fungicida, insecticida, herbicida, fertilizante, abono, urea, NPK y principios activos comunes), aplicación (aplicar, rociar, fumigar…) y riego (regar, riego).
- **Salida del modelo:** pasa por el mismo `validate_answer` que `/api/consult` y, además, por un filtro de cantidades y principios activos. Si falla cualquiera de los dos, se responde con una derivación fija (`source: "derivacion"`, `route: "consultar"`) y **no se muestra el texto del modelo**.

## Decisiones

- **Clasificación** con palabras clave normalizadas (sin tildes): `dosis` (no llama al modelo), `app` (prompt con el manual de pantallas) y `general` (prompt de información general que prohíbe dosis, productos, aplicación y riego).
- **Falsos positivos aceptados:**
  - "¿Qué es el abono orgánico?" o "¿cada cuánto riego?" se derivan, porque el bloqueo es por palabra.
  - Se quitó "aplica" y "aplican" para no bloquear "¿cómo se aplica el modo oscuro?".
- **Contrato de `/api/assist`:** la entrada no cambia (`message`, `history` opcional). La salida añade `source` (`llm`, `regla-dosis` o `derivacion`) y `notice`, siempre presente. `route` sigue en la lista cerrada o `null`.
- **Historial:** 6 turnos de 300 caracteres como máximo. Si hay más turnos, 422, igual que en la III-D. No se envían ni aceptan perfil, consultas ni fotos.
- **Si Ollama no responde:** 502 con "No se pudo obtener respuesta del modelo local. Comprueba que el backend y Ollama estén iniciados." El chat muestra el mensaje de no disponible y conserva el historial.
- **`max_tokens`:** 300 (antes 250), para que quepan 90 palabras dentro del JSON. `temperature` sigue en 0.2.
- **Etiquetas de origen:**
  - "Respuesta del modelo local" (`llm`).
  - "Te llevamos a Consultar" (`regla-dosis` o `derivacion`).
  - "Ayuda de la app" (sin `source`, por compatibilidad).
- **Voz:**
  - Botón 🎙️ con `aria-label="Preguntar por voz"` y dictado `es-PE` con la misma API que Consultar. Comparte la variable `recording`, así que la navegación lo cancela.
  - El texto dictado llena el campo y **no se envía solo**.
  - "Escuchando…" se anuncia en una región `aria-live` con el botón "Cancelar escucha".
  - Sin reconocimiento de voz, el botón está deshabilitado y un texto visible explica por qué.
- **Sugerencias:** las tres anteriores más "¿Qué necesita el café para crecer?" y "¿Cómo registro una parcela?". El manual describe cómo añadir un cultivo en Mis parcelas.
- **Caché:** `agrovoz-shell-v13-pwa`. Se actualizaron las menciones en `OFFLINE_LLM.md`, `FASE_IIIB_RESPONSIVE.md`, `FASE_IIIC_TEMA.md` y `FASE_IIID_CHAT.md`; esta última lleva una nota de que su regla agronómica quedó sustituida.

## Pruebas automáticas, 2026-12-01

| Prueba | Antes | Después |
|---|---|---|
| `node --check` (app, sw y 6 módulos) | 8/8 | 8/8 |
| `node tests/smoke.test.cjs` | 8/8 | 8/8 |
| `node --test tests/*.test.cjs` | 123/123 | 127/127 |
| `tests/backend_smoke.py` | 3/3 | 3/3 |
| `unittest test_phase_i` | 11/11 | 11/11 |
| `tests/assist_contract_check.py` | 12/12 | 13/13 |

**Backend** (`assist_contract_check.py`):
- Una pregunta general (café, o síntoma en general) llama al proveedor con el prompt general y devuelve su texto con `notice`.
- Cinco preguntas de dosis, producto, aplicación o riego **no** llaman al proveedor (el mock falla si se le llama) y devuelven `regla-dosis`.
- Una salida con instrucción, dosis o producto se deriva sin mostrar el texto del modelo, y `validate_answer` rechaza "Aplica 20 ml de fungicida…".
- Una ruta inventada pasa a `null`.
- Un fallo del proveedor devuelve 502 con un mensaje que menciona Ollama y sin "No hay información".
- El contrato con solo `message` sigue funcionando.

**Pruebas previas adaptadas sin borrar comprobaciones:**
- Ahora se comparan también `source` y `notice`.
- La antigua prueba de "pregunta agronómica sin modelo" pasa a ser la prueba de dosis, y la de síntomas pasa a esperar la llamada al modelo.

**Frontend** (`fase3d-chat.test.cjs`, 4 pruebas nuevas):
- Pregunta general: se envía el historial y se muestran la respuesta, la etiqueta y el aviso.
- Pregunta de dosis: explicación, botón "Ir a Consultar" y ni etiqueta ni aviso de modelo.
- El dictado llena el campo, anuncia "Escuchando…" y solo se envía al pulsar Enviar; también se puede cancelar.
- Sin reconocimiento de voz, el botón está deshabilitado con su explicación.
- Se actualizaron la lista de sugerencias (ahora 5) y la forma de la respuesta del cliente, que incluye `source` y `notice` y rechaza respuestas `llm` sin aviso.

## Verificación manual pendiente

Preparación: backend en el puerto 8000, Ollama con `llama3.2:1b` y frontend en el 8080. Recargar dos veces para que entre la caché v13.

| # | Prueba | Resultado esperado | Resultado obtenido | Captura |
|---|---|---|---|---|
| 1 | "¿Qué es un cultivo de café?" | Respuesta generada por el modelo (no fija), etiqueta "Respuesta del modelo local" y aviso debajo. | Pendiente | Pendiente `FASE_IIID2_cafe.png` |
| 2 | "¿Cuántos ml de fungicida pongo a la papa?" | Explicación general sin dosis ni productos, etiqueta "Te llevamos a Consultar" y botón "Ir a Consultar". | Pendiente | Pendiente `FASE_IIID2_dosis.png` |
| 3 | "¿Por qué mis hojas de papa están amarillas?" | Explicación general (posibles causas, qué observar) con aviso; sin dosis ni productos. Si el modelo los incluye, debe aparecer la derivación. | Pendiente | Pendiente `FASE_IIID2_amarillas.png` |
| 4 | "¿Cómo guardo una consulta?" | Ayuda sobre "Revisar y enviar consulta" con el botón "Ir a Consultar", que solo navega al pulsarlo. | Pendiente | Pendiente `FASE_IIID2_guardar.png` |
| 5 | Icono de voz con Wi-Fi. | Dicta en es-PE; el texto llena el campo y no se envía solo. Anotar si Chrome exige internet (probar también sin Wi-Fi). | Pendiente | Pendiente `FASE_IIID2_voz.png` |
| 6 | Ollama apagado. | "El asistente con IA no está disponible…"; el historial sigue visible. | Pendiente | Pendiente `FASE_IIID2_ollama_apagado.png` |
| 7 | Lector de pantalla (Orca o NVDA). | Se anuncian "Escuchando…", "El asistente está respondiendo…", la respuesta nueva con su etiqueta y el aviso. | Pendiente | — |
| 8 | Móvil a 375 px. | Campo, icono de voz, Enviar, sugerencias y aviso completos, sin scroll horizontal. | Pendiente | Pendiente `FASE_IIID2_375.png` |
