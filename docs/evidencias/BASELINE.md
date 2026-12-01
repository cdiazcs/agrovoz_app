# Línea base Fase I — AgroVoz PC3

**Fecha:** 30/11/2026 (America/Lima), 14:54 −05:00
**Rama:** `main` · **Último commit:** `06f0e3e feat: Avance  AgroVoz PC3 con IA voz y colaboracion`
**Estado inicial del repositorio:** `git status --short` sin salida (árbol limpio).
**Alcance:** verificación y corrección de documentación. No se modificó código (`AgroVoz-App/`, `backend/`, `tests/`), ni el PDF, ni los aportes. No se leyeron valores de `backend/.env`. Los comandos Python se ejecutaron con `PYTHONDONTWRITEBYTECODE=1`.

---

## 1. Resultados de pruebas

Entorno: Node v22.22.2 · Python 3.14.4 (`backend/.venv`).

| # | Comando | Resultado exacto |
|---|---|---|
| 1 | `node --check AgroVoz-App/app.js` | exit 0, sin errores |
| 2 | `node --check AgroVoz-App/modules/llm-client.js` | exit 0 |
| 3 | `node --check AgroVoz-App/modules/personalization.js` | exit 0 |
| 4 | `node --check AgroVoz-App/modules/rooms-client.js` | exit 0 |
| 5 | `node --check AgroVoz-App/modules/voice-commands.js` | exit 0 |
| 6 | `node --check AgroVoz-App/sw.js` | exit 0 |
| 7 | `node tests/smoke.test.cjs` | **8/8 aprobadas**, 0 fallidas, 0 saltadas |
| 8 | `node --test tests/voice-commands.test.cjs tests/emotional-design.test.cjs tests/phase_ii_frontend.test.cjs tests/personalization.test.cjs tests/rooms-client.test.cjs tests/integration_sw.test.cjs tests/pwa-accessibility.test.cjs` | **90 pruebas: 90 aprobadas**, 0 fallidas, 0 saltadas, 0 canceladas |
| 9 | `backend/.venv/bin/python tests/backend_smoke.py` | **3/3 aprobadas** (con un aviso de obsolescencia de `starlette.testclient`, que no es un fallo) |
| 10 | `env -u TEST_DATABASE_URL -u ALLOW_TEST_DB_WRITE backend/.venv/bin/python -m unittest tests.test_phase_i tests.test_phase_ii tests.test_salas` | **39 ejecutadas: 22 aprobadas, 0 fallidas, 17 saltadas** (`OK (skipped=17)`) |

Salida textual de cierre:

```
smoke:        TOTAL 8/8 pruebas correctas.
node --test:  # tests 90 / # pass 90 / # fail 0 / # cancelled 0 / # skipped 0 / # todo 0
backend:      PASS backend: health, falta de proveedor explicita y validacion de entrada (3/3)
unittest:     Ran 39 tests ... OK (skipped=17)
```

Desglose de `node --test` por archivo (según las llamadas `test()` de cada uno): voice-commands 10, emotional-design 5, phase_ii_frontend 29, personalization 20, rooms-client 14, integration_sw 1, pwa-accessibility 11.

Desglose de `unittest`: `test_phase_i` 8 aprobadas · `test_phase_ii` 6 aprobadas · `test_salas` 8 unitarias aprobadas y 17 saltadas (`PostgresRoomsTests`).

**Motivo de los 17 saltos:** `tests/test_salas.py:111`, `@unittest.skipUnless(os.getenv('TEST_DATABASE_URL') and os.getenv('ALLOW_TEST_DB_WRITE') == '1', ...)`. El mensaje es *«PostgreSQL aislado no configurado: no se usa DATABASE_URL real»*. Las variables se quitaron a propósito porque esas pruebas escriben en la base de datos.

Pruebas saltadas: `test_create_atomic_owner_and_repeatable_request`, `test_invalid_alerts_and_fields_are_422`, `test_join_second_user_and_membership_unique`, `test_member_publishes_and_another_member_reads_after_reconnect`, `test_non_members_cannot_read_publish_or_rotate`, `test_room_and_invitation_not_found`, `test_invitation_rotation_invalidates_old_code_not_members`, `test_idempotency_payload_conflict_and_stable_pagination`, `test_concurrent_same_request_one_row_and_distinct_requests_ordered`, `test_concurrent_creation_and_join_do_not_duplicate`, `test_tokens_are_hashed_expired_and_revoked_sessions_rejected`, `test_lists_only_own_rooms_and_limits_are_validated`, `test_database_constraints_and_runtime_cannot_ddl_or_delete`, `test_rollback_sequence_and_waiting_writer_do_not_lose_alerts`, `test_reader_cursor_does_not_skip_pending_commit`, `test_migration_repeated_and_unknown_schema_changes_rejected`, `test_join_rate_limit`.

**Pruebas no ejecutadas, por restricción de esta fase (escriben evidencias o en la base de datos):** `tests/*_live.py` (`phase_i_live.py`, `phase_ii_live.py`, `integration_pc3_live.py`), `tests/*-browser.cjs` (`emotional-browser.cjs`, `pwa-browser.cjs`, `rooms-browser.cjs`), `tests/phase_ii_browser.cjs`, `tests/phase_iii_browser*.cjs`, `tests/run_*.py`, `tests/salas_http_flow.py`, `tests/rooms_test_postgres.py`, `tests/pwa_backend_checks.py`.

Tras la nueva ejecución de `node tests/smoke.test.cjs` posterior a la edición del CSV: **8/8** (la prueba «Matriz consta de 49 filas» sigue pasando).

### 1.1 Coincidencia con los números documentados

| Fuente | Afirmación | Línea base | ¿Coincide? |
|---|---|---|---|
| `tests/RESULTADOS.md` | Node 8/8 | 8/8 | Sí |
| `tests/RESULTADOS.md` | FastAPI 3/3 | 3/3 | Sí |
| `tests/RESULTADOS.md` | Sección «Limitaciones» | Está vacía | Documento incompleto |
| `docs/PLAN_PRUEBAS.md` | smoke 8, backend 3 | 8 y 3 | Sí |
| `docs/PLAN_PRUEBAS.md` | «PostgreSQL y salas: 25 pruebas aprobadas» | 8 aprobadas y 17 saltadas (25 en total en `test_salas.py`) | **No reproducido.** Solo consta en `docs/evidencias/FASE_IV_II_SALAS_TESTS.json` (11/11/2026: `tests_run` 25, `failures` 0, `skipped` 0) |
| `docs/DISENO_EMOCIONAL.md` §7 | voice 10/10, emotional 5/5, phase_ii 29/29, personalization 20/20, rooms-client 14/14, sw 1/1, smoke 8/8 | Igual | Sí |
| `docs/DISENO_EMOCIONAL.md` §7 | «7 archivos aprobados» | Hoy son 7 archivos `.test.cjs` más el smoke; se suma `pwa-accessibility` (11) | Sí, con un archivo adicional posterior |
| `INFORMEPC03-IHC.pdf` §6 | «se ejecutaron pruebas técnicas automatizadas» | No da cifras | No verificable numéricamente |

---

## 2. Cambios de estado en la matriz

Se aplicaron por igual a `docs/MATRIZ_TRAZABILIDAD.md` y `docs/Matriz_Trazabilidad_PC2.csv`. Después de editar se compararon los dos archivos con un script: 49 filas en cada uno y **0 diferencias de estado**. El CSV conserva el BOM UTF-8, los finales de línea CRLF, 50 líneas y 7 columnas.

| ID | Estado anterior | Estado nuevo | Evidencia (archivo y línea) |
|---|---|---|---|
| RF-12 | Demostrado | **Implementado (modo servidor)** | `backend/services/llm.py:81` `generate_advice`; `backend/main.py:38` `POST /api/consult`; `AgroVoz-App/app.js:237` `consultLLM`. Modo por defecto: demo, en `app.js:23-25` (`mode:'demo'`), `app.js:227` y `app.js:192` `mockAdvice` |
| RF-14 | Demostrado | **Parcial** | Observación generada por el LLM (`llm.py:81`); los pasos son texto fijo (`llm.py:109-110`); `docs/evidencias/FASE_II_LLM_REAL.json` → `human_review: "pendiente; no validado por agrónomo"` |
| RF-18 | Implementado local | **Implementado** | `AgroVoz-App/modules/rooms-client.js:298` (`rooms-alert-form`, borrador por sala persistido), además del borrador demo en `app.js:206` |
| RF-19 | Demostrado local | **Implementado** | Confirmación en `rooms-client.js:325`; `backend/routers/salas.py:132`; `backend/services/rooms.py:162` `publish`. E2E en `docs/evidencias/SALAS_FASE_III_BROWSER.json` (PASS, 11/11/2026) |
| RF-20 | Demostrado local | **Implementado** | `salas.py:141` `GET /{room_id}/alerts`; `rooms.py:181` `alerts` y `rooms.py:90` `membership`; `rooms-client.js:24` (`pollMs=4000`) y `rooms-client.js:237` `refresh` |
| RF-25 | Pendiente | **Dependiente de navegador** | `AgroVoz-App/modules/voice-commands.js:2` `parseVoiceCommand` (8 frases); `app.js:104` `executeVoiceCommand`; `app.js:114` `startCommands`. La captura acústica real no se verificó (`docs/evidencias/FASE_III_NAVEGADOR.json`, campo `voice`) |
| RF-34 | Pendiente | **Parcial** | Sin autenticación real (selector demo en `app.js:153`). Las salas tienen sesión demo con token Bearer con hash y caducidad de 24 h (`rooms.py:63` `register`, `rooms.py:72` `actor`) y roles owner/member (`rooms.py:90`) |
| RNF-06 | Pendiente | **Parcial** | `backend/main.py:21-22` (límites de longitud); `backend/schemas/rooms.py:12-17` (`extra='forbid'`, caracteres de control); `salas.py:57` `token_dependency`; `rooms.py:65` hash; `rooms.py:90` permisos; `rooms.py:35` `JoinLimiter`; `backend/db/session.py:19` rol sin privilegios. Sin autenticación real ni HTTPS |
| RNF-12 | Demostrado local | **Implementado** | `app.js:6` `DB_KEY`, `app.js:67` `save` (localStorage real, no simulado); `AgroVoz-App/sw.js:2-8` caché del shell tras la primera carga. Pruebas: `integration_sw.test.cjs`, `pwa-accessibility.test.cjs` (aprobadas en la línea base) |
| RNF-13 | Pendiente | **Implementado** | `backend/services/llm.py:53-79` `LLMConfig.from_env` (URL base, modelo y clave por entorno); `llm.py:97` endpoint `/chat/completions` compatible con OpenAI; `tests/test_phase_i.py` y `test_phase_ii.py` aprobadas. Solo se ha probado con Ollama |

**Recuento de estados:** antes había 9 Implementado, 4 Implementado local, 4 Demostrado, 5 Demostrado local, 3 Dependiente de navegador, 14 Parcial y 10 Pendiente. Ahora hay 14 Implementado, 1 Implementado (modo servidor), 3 Implementado local, 2 Demostrado, 2 Demostrado local, 4 Dependiente de navegador, 17 Parcial y 6 Pendiente.

### 2.1 Filas verificadas sin cambio de estado

| ID | Estado (sin cambios) | Verificación |
|---|---|---|
| RF-15 | Pendiente | `llm.py:111`: `source` declara «No se ha integrado recuperación RAG ni manuales aprobados». No se muestran fuentes. Correcto |
| RF-33 | Pendiente | `grep -rniE "quechua" AgroVoz-App backend` → 0 coincidencias. Correcto |
| RNF-11 | Parcial | Hay módulos separados (`app.js:1-4`, `backend/main.py:8-9`), pero `app.js` (419 líneas) concentra todas las pantallas y el estado. Se mantiene Parcial; **solo se actualizó el texto de la evidencia** |

### 2.2 Contradicciones pendientes de decisión (no se modificaron)

- **RNF-03:** la matriz dice *Implementado* y `docs/TRAZABILIDAD.md` dice *Parcial* («respuestas reales aún poco útiles»). Ningún archivo y línea de código demuestra la comprensibilidad de las respuestas del LLM. Se recomienda bajarla a Parcial tras una revisión con rúbrica.
- **RNF-04:** la evidencia de la matriz dice «sin latencia LLM real», pero hay latencias registradas: 5,5 s en `FASE_II_LLM_REAL.json` y 11,7 s en `FASE_IV_CONJUNTA.json`. El estado Parcial es correcto; solo el texto de la evidencia está desactualizado.

---

## 3. Documentos de estado actualizados

- `docs/ESTADO_IMPLEMENTACION.md`: filas «Inteligencia artificial» (solo en modo servidor; por defecto, demo con reglas), «Pruebas» (cifras de esta línea base; sin pruebas con usuarios) y «Diseño emocional» (implementado en la interfaz; efecto no evaluado).
- `docs/TRAZABILIDAD.md`: nota de alineación; RF-04, RF-05 y RF-07 pasan de «Implementado» a «Dependiente de navegador», como en la matriz; RF-12 indica el modo servidor; se registra la contradicción de RNF-03.

### 3.1 Referencias rotas (no se crearon los documentos)

| Documento referenciado | Dónde se cita |
|---|---|
| `docs/FASE_II_IMPLEMENTACION.md` | `AgroVoz-App/modules/README.md:3` |
| `docs/POSTGRES_DISENO.md` | `AgroVoz-App/modules/README.md:7` |
| `docs/FASE_III_SALAS_VALIDACION.md` | `AgroVoz-App/modules/README.md:7` |
| `docs/FASE_IV_INTEGRACION.md` | `AgroVoz-App/modules/README.md:7` |
| `docs/GUIA_VOZ.md` | No se cita en el repositorio; propuesta de mejora que no existe |
| `docs/EVALUACION_HEURISTICA.md` | No se cita en el repositorio; el PDF (§7.1) afirma que hubo una evaluación heurística y no hay documento |

---

## 4. Discrepancias con INFORMEPC03-IHC.pdf

Solo se registran; **el PDF no se modificó**. «Pág.» es la página física del archivo PDF (18 páginas).

| # | Sección (pág.) | Afirmación del PDF | Lo que muestra el repositorio | Severidad |
|---|---|---|---|---|
| 1 | §6.1, Tabla 4 (pág. 16) | Efectividad «Cumplido (95 %)»; contraste ≥ 4.5 «verificado»; prevención de errores «validado en interfaz» | No hay sesiones con usuarios registradas. `docs/PLAN_PRUEBAS.md` §3: «Las siguientes metas son objetivos de evaluación, no resultados medidos». T01–T12 están «Por validar» o «Pendiente». Sí hay contraste medido en `FASE_III_NAVEGADOR.json`, pero ningún 95 % | **Crítica** |
| 2 | §7.1 (pág. 17) | Enoc realizó la «evaluación heurística y pruebas de usabilidad» | No existe ningún documento de evaluación heurística ni registros de pruebas de usabilidad | **Crítica** |
| 3 | Tabla 2 (pág. 10) | RF-33 «Simular expresiones quechua» = I | `grep -rniE quechua AgroVoz-App backend`: 0 coincidencias. La matriz dice Pendiente | **Crítica** |
| 4 | §3.5 (pág. 11) frente a la Tabla 2 (págs. 10-11) | «41 implementados (83,6 %), 6 EP, 2 P» | La Tabla 2 contiene **42 I, 5 EP y 2 P** (las 49 filas contadas). EP: RF-10, RF-13, RF-23, RF-25 y RNF-06 | Alta |
| 5 | Tabla 2 (págs. 10-11) | Marca como I filas que la matriz verificada no considera implementadas | RF-01 Parcial · RF-02 Parcial · RF-03 Demostrado · RF-04/05/07 Dependiente de navegador · RF-11 Demostrado · RF-14 Parcial · **RF-15 Pendiente** · RF-21 Parcial · RF-22 Demostrado local · RF-27 Parcial · RF-30 Parcial · **RF-33 Pendiente** · RF-34 Parcial · RF-35 Parcial · RNF-02, RNF-04, RNF-05, RNF-07, RNF-08, RNF-10, RNF-11 y RNF-14 Parcial. **24 filas en total.** RNF-01, RNF-03, RNF-09, RNF-12 y RNF-13 coinciden con la matriz (Implementado) | Alta |
| 6 | §4.2 (pág. 12) y §1 (pág. 3) | «visualiza en tiempo real las alertas compartidas» | Consulta periódica cada 4 s (`rooms-client.js:24` `pollMs=4000`, `:237` `refresh`); sin WebSocket ni SSE | Media |
| 7 | §2.2 (pág. 4) | Verde bosque `#1E7145` | `AgroVoz-App/styles.css:1` define `--green:#207451` (y `theme_color` `#207451` en el manifest) | Baja |
| 8 | §4.4 (pág. 14) | «archivo manifest.json» | El archivo es `AgroVoz-App/manifest.webmanifest` (`index.html:8`) | Baja |
| 9 | §5.1 (pág. 15) | El backend expone «endpoints de consultas agrícolas, perfiles y salas» | Solo hay `/health`, `/api/consult` (`main.py:32,38`) y 7 rutas `/api/rooms` (`salas.py:94-141`). No hay endpoints de perfiles; los perfiles viven en localStorage | Media |
| 10 | §4.3 (pág. 13) | El perfil registra preferencias explícitas como el «idioma» | No hay ninguna preferencia de idioma en `app.js` (`grep -ni idioma` sin resultados). El reconocimiento y la síntesis usan es-PE fijo | Media |
| 11 | §5.2 (págs. 14-15) | Guía de instalación con `--directory AgroVoz-App` y `http://127.0.0.1:8080` | Coincide con el README. Sin discrepancia | — |

---

## 5. Otros hallazgos de entregables

| Hallazgo | Comprobación | Severidad |
|---|---|---|
| `MiaporteCristianDiaz.docx` no es un documento Word | `file` → `Unicode text, UTF-8 text`; empieza con `# Aporte individual — Cristian Díaz` (Markdown). Word no podrá abrirlo como .docx | Alta (es un entregable) |
| `backend/ROOMS_README.md` vacío | `wc -c` → 0 bytes | Baja |
| `backend/routers/README.md` vacío | `wc -c` → 0 bytes | Baja |
| `backend/.env` existe y no está versionado | `ls -l` confirma que existe; `git check-ignore` → `.gitignore:1:.env`; `git ls-files --error-unmatch` → no versionado. **Valores no leídos.** Los nombres de variables esperados están en `backend/.env.example` | Informativo (correcto) |
| `docs/diagramas/c4_actual.dot` desactualizado | Solo modela navegador, localStorage y Web Speech; no incluye FastAPI, Ollama ni PostgreSQL | Media |
| `docs/GANTT.md` §5 desactualizado | Habla de «alertas comunitarias simuladas» y «sincronización entre dispositivos pendiente» (estado de la PC2) | Media |

### 5.1 Decisión vigente de almacenamiento de salas

**Según el código, las salas usan PostgreSQL**, con SQLAlchemy y el driver `postgresql+psycopg`:
- `backend/rooms_config.py:28`: solo acepta el driver `postgresql+psycopg`, las bases `agrovoz_pc3` o `agrovoz_pc3_test` y roles dedicados.
- `backend/db/base.py`: el esquema es `salas`.
- `backend/db/models_rooms.py`: tablas `participants`, `rooms`, `memberships`, `alerts` y `schema_migrations`.
- `backend/migrations/rooms/001_initial.sql`.
- `backend/routers/salas.py:45`: prefijo `/api/rooms`; se registra en `backend/main.py:16`.

Documentos que contradicen esta decisión:
- `docs/PC3_RAMAS_Y_CONTRATOS.md:22`: «Persistir en SQLite local».
- `docs/PC3_RAMAS_Y_CONTRATOS.md:24`: «dejar endpoints en `backend/routers/rooms.py`». El archivo real es `backend/routers/salas.py`.
- `docs/PC3_RAMAS_Y_CONTRATOS.md`, sección «Riesgos actuales de la PC2»: dice que las alertas usan almacenamiento del navegador. Ya no es así en modo servidor, aunque sigue siéndolo en el modo demo.
- `docs/GANTT.md` §5: alertas «simuladas».
- `docs/diagramas/c4_actual.dot`: no tiene base de datos de servidor.

Coinciden con la decisión: `README.md` §4-5, `docs/ESTADO_IMPLEMENTACION.md` y el PDF §4.2 y §5.1.

---

## 6. Archivos modificados en esta fase

- `docs/evidencias/BASELINE.md` (nuevo)
- `docs/MATRIZ_TRAZABILIDAD.md`
- `docs/Matriz_Trazabilidad_PC2.csv`
- `docs/ESTADO_IMPLEMENTACION.md`
- `docs/TRAZABILIDAD.md`

Sin commits, sin ramas nuevas y sin cambios en el código, las pruebas, el PDF ni los aportes.
