# Matriz de trazabilidad completa (49 requisitos)

**Base:** matriz LEC06 del proyecto. Cada fila contiene las siete columnas pedidas por la PC2. *Implementado* significa presente en la aplicación local, NO desplegado en producción. La prioridad se mantiene conforme a la base. Este archivo es complementario al CSV editable.

**Actualización Fase I (30/11/2026):** estados verificados contra el código; cada cambio cita archivo y línea. El detalle de cambios y la línea base de pruebas están en [`evidencias/BASELINE.md`](evidencias/BASELINE.md). *Implementado (modo servidor)* indica que la función real solo opera al elegir «LLM conectado» en Mi perfil; el modo por defecto es la demostración por reglas. Este archivo y `Matriz_Trazabilidad_PC2.csv` deben mantener los mismos estados.

| ID | Tipo | Prioridad | Historia | Estado | Evidencia principal |
|---|---|---|---|---|---|
| RF-01 | RF | Alta | HU-01 | Parcial | Perfil permite cambiar nombre/localidad, sin registro real |
| RF-02 | RF | Alta | HU-02 | Parcial | Seleccionar/agregar cultivos, sin parcelas geográficas |
| RF-03 | RF | Media | HU-18 | Demostrado | Configuración persiste local |
| RF-04 | RF | Alta | HU-03 | Dependiente de navegador | Botón Hablar / permiso Web Speech API |
| RF-05 | RF | Alta | HU-03 | Dependiente de navegador | Transcripción editable si motor disponible |
| RF-06 | RF | Alta | HU-04 | Implementado | Consulta visible y confirmada antes del guardado |
| RF-07 | RF | Alta | HU-08 | Dependiente de navegador | Escuchar/pausar/detener en Resultado |
| RF-08 | RF | Alta | HU-05 | Implementado | input capture="environment" y vista previa |
| RF-09 | RF | Media | HU-05 | Implementado | Validación jpg/png/webp 6 MB |
| RF-10 | RF | Alta | HU-06 | Pendiente | Falta visión artificial |
| RF-11 | RF | Alta | HU-06 | Demostrado | Orientación ficticia con límites explícitos |
| RF-12 | RF | Alta | HU-07, HU-23 | Implementado (modo servidor) | LLM real vía FastAPI/Ollama (`backend/services/llm.py:81` `generate_advice`; `AgroVoz-App/app.js:237` `consultLLM`). Modo por defecto: demostración por reglas (`app.js:23-25` `mode:'demo'`; `app.js:192` `mockAdvice`) |
| RF-13 | RF | Alta | HU-07, HU-19 | Pendiente | Falta RAG y manuales aprobados |
| RF-14 | RF | Alta | HU-07 | Parcial | Observación generada por LLM (`llm.py:81`); pasos fijos en código (`llm.py:109-110`); utilidad no validada por agrónomo (`docs/evidencias/FASE_II_LLM_REAL.json`, `human_review`) |
| RF-15 | RF | Alta | HU-07 | Pendiente | Advierte ausencia de fuentes verificadas |
| RF-16 | RF | Media | HU-09 | Implementado local | Historial local por cuenta |
| RF-17 | RF | Media | HU-09, HU-21 | Implementado local | Historial de perfil de demo (sin seguridad real) |
| RF-18 | RF | Alta | HU-10 | Implementado | Borrador por sala persistido por perfil (`AgroVoz-App/modules/rooms-client.js:298` `rooms-alert-form`) y borrador local demo (`app.js:206`) |
| RF-19 | RF | Alta | HU-10 | Implementado | Confirmación (`rooms-client.js:325`) y POST `/api/rooms/{id}/alerts` en PostgreSQL (`backend/routers/salas.py:132`; `backend/services/rooms.py:162`). E2E: `docs/evidencias/SALAS_FASE_III_BROWSER.json` (11/11/2026) |
| RF-20 | RF | Alta | HU-11 | Implementado | GET `/api/rooms/{id}/alerts` solo para miembros (`salas.py:141`; `rooms.py:181` y `:90`); lectura periódica cada 4 s (`rooms-client.js:24` `pollMs`, `:237` `refresh`) |
| RF-21 | RF | Alta | HU-12 | Parcial | Datos guardados y app cacheada tras 1era carga |
| RF-22 | RF | Alta | HU-12, HU-13 | Demostrado local | Cola local con identificador |
| RF-23 | RF | Alta | HU-13 | Demostrado local | Reconciliación local idempotente, sin servidor |
| RF-24 | RF | Media | HU-14 | Implementado | Ayuda modal dependiente de pantalla |
| RF-25 | RF | Alta | HU-17 | Dependiente de navegador | 8 comandos exactos (`AgroVoz-App/modules/voice-commands.js:2` `parseVoiceCommand`; `app.js:104` `executeVoiceCommand`, `:114` `startCommands`); captura acústica real no verificada |
| RF-26 | RF | Alta | HU-16 | Implementado | Mensajes textuales y estados |
| RF-27 | RF | Alta | HU-15 | Parcial | Semántica y alternativa lista; falta auditoría lector |
| RF-28 | RF | Media | HU-19 | Pendiente | Sin administración de manuales |
| RF-29 | RF | Media | HU-20 | Pendiente | Sin moderación de alertas |
| RF-30 | RF | Alta | HU-22 | Parcial | Parcela con botones y lista, sin drag/zoom |
| RF-31 | RF | Alta | HU-23 | Implementado | Textarea de consulta |
| RF-32 | RF | Media | HU-25 | Implementado local | Acceso frecuente con aceptación reversible |
| RF-33 | RF | Baja | HU-24 | Pendiente | No implementado en prototipo |
| RF-34 | RF | Alta | HU-21 | Parcial | Sin autenticación real: selector demo local (`app.js:153`). Salas: sesión demo Bearer con hash y caducidad de 24 h (`rooms.py:63`, `:72`) y roles owner/member (`rooms.py:90`) |
| RF-35 | RF | Media | HU-18 | Parcial | Localidad declarada, no contexto climático real |
| RNF-01 | RNF | Alta | HU-03, HU-05, HU-09, HU-22 | Implementado | Rutas accesibles con 1 clic desde inicio |
| RNF-02 | RNF | Alta | HU-15, HU-16, HU-17, HU-22 | Parcial | Controles amplios, foco, texto y alternativa; auditar |
| RNF-03 | RNF | Alta | HU-07, HU-14 | Implementado | Textos sencillos y ayuda contextual |
| RNF-04 | RNF | Media | HU-03, HU-06, HU-23 | Parcial | Mensajes de error, sin latencia LLM real |
| RNF-05 | RNF | Alta | HU-12, HU-13 | Parcial | Cache PWA + cola simulada, sin IndexedDB/RPC |
| RNF-06 | RNF | Alta | HU-19, HU-20, HU-21 | Parcial | Validación de entrada (`backend/main.py:21-22`; `backend/schemas/rooms.py:12-17`), token Bearer con hash (`salas.py:57`; `rooms.py:65`), permisos por membresía (`rooms.py:90`), límite de uniones (`rooms.py:35`), rol sin privilegios (`backend/db/session.py:19`). Sin autenticación real ni HTTPS |
| RNF-07 | RNF | Alta | HU-10, HU-21, HU-25 | Parcial | Confirmación de alerta; privacidad local no segura |
| RNF-08 | RNF | Alta | HU-15, HU-22 | Parcial | CSS responsive a varios anchos; validar 200% |
| RNF-09 | RNF | Media | HU-14, HU-22 | Implementado | Componentes y navegación consistente |
| RNF-10 | RNF | Alta | HU-03, HU-05, HU-06, HU-13, HU-23 | Parcial | Errores de archivo/voz, cola para recuperar |
| RNF-11 | RNF | Media | HU-19 | Parcial | Módulos separados (`app.js:1-4`; `backend/main.py:8-9`; `services/`, `routers/`). `app.js` aún concentra todas las pantallas y el estado (419 líneas) |
| RNF-12 | RNF | Alta | HU-12 | Implementado | Datos en localStorage (`app.js:6` `DB_KEY`, `:67` `save`) y shell en caché tras la primera carga (`AgroVoz-App/sw.js:2-8`); pruebas `tests/integration_sw.test.cjs`, `tests/pwa-accessibility.test.cjs` |
| RNF-13 | RNF | Media | HU-07 | Implementado | Adaptador configurable por entorno, API compatible con OpenAI (`backend/services/llm.py:53-79` `LLMConfig.from_env`; `:97` `/chat/completions`); solo probado con Ollama |
| RNF-14 | RNF | Alta | HU-06, HU-07, HU-19 | Parcial | No atribuye referencias inexistentes; no RAG |
