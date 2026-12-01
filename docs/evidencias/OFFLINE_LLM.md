# Evidencia: LLM local sin conexión a internet (Fase I)

**Requisito:** el LLM debe funcionar sin internet usando backend (FastAPI) y Ollama en el mismo equipo.

**Estado:** cambios de código aplicados y pruebas automáticas superadas. **Prueba manual pendiente.** Nada de esta tabla se ha validado con el Wi-Fi apagado.

## Cambios aplicados

| Archivo | Cambio |
|---|---|
| `AgroVoz-App/app.js` | `makeRecord` ya no bloquea el modo servidor cuando no hay conexión (`!connected()`). Una respuesta real se guarda con estado `guardada` y no entra en la cola. El banner sin conexión y el pie indican que la IA local funciona sin internet si el backend y Ollama están en este equipo. |
| `AgroVoz-App/modules/llm-client.js` | El error de conexión menciona el backend local (puerto 8000) y Ollama. |
| `AgroVoz-App/sw.js` | Caché `agrovoz-shell-v9-pwa`, para que el navegador cargue el nuevo `app.js`. |
| `tests/phase_ii_frontend.test.cjs` | La prueba sin conexión ahora espera la llamada al backend local, `real=true`, `status=guardada` y una cola vacía. |
| `tests/pwa-accessibility.test.cjs` | Dos aserciones adaptadas al nuevo texto. |

Los contratos de `GET /health`, `POST /api/consult` y `/api/rooms` no cambian.

## Pruebas automáticas (sin red ni base de datos), 2026-12-01

| Prueba | Resultado |
|---|---|
| `node --check` sobre `app.js`, `sw.js` y los 4 módulos | 6/6 OK |
| `node tests/smoke.test.cjs` | 8/8 |
| `node --test tests/*.test.cjs` | 100/100 |
| `backend/.venv/bin/python tests/backend_smoke.py` | 3/3 |
| `python -m unittest test_phase_i` | 8/8 OK (Fase I); 11/11 OK tras añadir la limpieza de etiquetas (Fase II) |

## Prueba manual

### Preparación (con internet)

1. `ollama pull llama3.2:1b` y confirmar con `ollama list`.
2. Iniciar Ollama, el backend (`uvicorn main:app --port 8000 --env-file .env`) y el frontend (`http.server 8080`).
3. Abrir `http://localhost:8080`, recargar una vez para que se active `agrovoz-shell-v13-pwa` (v9 en la Fase I, v10 en la III-B, v11 en la III-C, v12 en la III-D, v13 en la III-D2) y elegir **Perfil → Motor de orientación → LLM conectado**.

### Pasos

| # | Paso | Resultado esperado | Resultado obtenido | Captura |
|---|---|---|---|---|
| 1 | Desconectar el Wi-Fi del sistema (y el cable). No usar el modo offline de DevTools ni el botón "Simular offline" de la app. | El indicador cambia a "● Sin conexión". El banner dice que la IA local funciona sin internet si el backend y Ollama están en este equipo. | Pendiente | Pendiente `OFFLINE_1_banner.png` |
| 2 | Escribir una consulta (p. ej., papa, "Hojas amarillas en la parte baja") y enviarla. | Aparece una respuesta real del modelo (aviso "Respuesta LLM no validada"), sin etiquetas como "Síntoma declarado:", "Incertidumbre sobre causas:" o "Comprobación:". En Historial figura como **Guardada**, no como Pendiente. | Pendiente | Pendiente `OFFLINE_2_respuesta.png` |
| 3 | Recargar la página (F5) sin conexión. | La interfaz carga desde el service worker y la consulta sigue en el Historial. | Pendiente | Pendiente `OFFLINE_3_recarga.png` |
| 4 | Detener Ollama (`sudo systemctl stop ollama`) y volver a consultar. | Mensaje claro de error. El texto se conserva y se ofrece "Revisar y reintentar". No se guarda ninguna orientación. | Pendiente | Pendiente `OFFLINE_4_ollama_apagado.png` |
| 5 | Detener también el backend y consultar. | Mensaje: no se pudo conectar al backend local (puerto 8000) ni a Ollama. El texto se conserva. | Pendiente | Pendiente `OFFLINE_5_backend_apagado.png` |

## Limitaciones conocidas

- El dictado por voz de Chrome (Web Speech API) puede requerir internet. Sin conexión, la consulta debe escribirse.
- Las salas de comunidad requieren su servidor. Esta fase no las modifica.
- En el paso 4, el backend responde 502 cuando no llega a Ollama (lo cubre `test_phase_i`). La app debería mostrar "Ollama no pudo completar una orientación válida…". Debe anotarse el mensaje real que aparezca.
