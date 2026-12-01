# Auditoría de alcance e implementación — AgroVoz PC3

| Módulo | Estado | Implementación realizada |
|---|---|---|
| Parcelas y cultivos | Implementado | Registro, selección y visualización de cultivos. |
| Consultas agrícolas | Implementado | Consultas por texto y voz con confirmación. |
| Inteligencia artificial | Implementado (modo servidor) | Integración real con Ollama (`llama3.2:1b`) mediante FastAPI (`backend/services/llm.py:81`, `AgroVoz-App/app.js:237`). **Solo funciona si se elige «LLM conectado» en Mi perfil**: las tres cuentas arrancan en modo demostración (`app.js:23-25`, `mode:'demo'`), que responde con reglas de texto sin IA (`app.js:192`, `mockAdvice`). La utilidad agrícola de las respuestas no fue validada por un agrónomo (`docs/evidencias/FASE_II_LLM_REAL.json`, `human_review`). No hay RAG ni fuentes (RF-13 y RF-15 pendientes). |
| Respuestas por voz | Implementado | Reproducción de respuestas mediante Web Speech API. |
| Perfil e historial | Implementado | Preferencias y consultas persistentes mediante `localStorage`. |
| Personalización | Implementado | Sugerencias de preferencias que pueden aceptarse o revertirse. |
| Fotografías | Parcial | Carga y visualización; diagnóstico visual con IA pendiente. |
| PostgreSQL | Implementado | Base de datos para participantes, salas y alertas. |
| Multiusuario | Backend probado | Siete endpoints REST, sesiones demo y control de acceso. |
| Alertas comunitarias | Backend probado | Publicación, persistencia y consulta entre usuarios independientes. |
| PWA | Implementado | Manifiesto, service worker y recursos locales. |
| Diseño emocional | Implementado en la interfaz; efecto no evaluado | Mecanismos de los tres niveles de Norman (bienvenida, estados, valoración y resumen semanal; ver `DISENO_EMOCIONAL.md`). No hay pruebas con usuarios que demuestren el efecto emocional, y la revisión con lector de pantalla y el zoom nativo al 200 % siguen pendientes (`docs/evidencias/FASE_2_DISENO_NAVEGADOR.json`: PARTIAL). |
| Pruebas | Automatizadas: aprobadas. Con usuarios: no realizadas | Línea base del 30/11/2026 (`docs/evidencias/BASELINE.md`): `node --test` 90/90, smoke 8/8, backend_smoke 3/3 y `unittest` 39 (22 aprobadas, 17 saltadas por no tener PostgreSQL aislado configurado). Las 25 pruebas de salas con PostgreSQL constan como aprobadas en `docs/evidencias/FASE_IV_II_SALAS_TESTS.json` (11/11/2026); no se repitieron en la línea base. Pendientes: pruebas manuales T01–T12 (`PLAN_PRUEBAS.md`), audio físico, dos dispositivos (T11) y sesiones con usuarios. |
| GitHub | Implementado | Desarrollo mediante ramas y Pull Requests. |
| Documentación | En actualización | README, arquitectura, trazabilidad e informes PC3. |

## Aportes de los integrantes

| Integrante | Aporte principal |
|---|---|
| **Cristian Díaz** | Integración de Ollama, consultas con IA, voz, personalización y pruebas. |
| **Maurizio Berdiales** | PostgreSQL, salas multiusuario, alertas, API REST y pruebas de persistencia. |
| **Enoc Rosales** | Historias de usuario, requisitos, matriz de trazabilidad, usabilidad y documentación. |

## Conclusión

AgroVoz evolucionó de un prototipo demostrativo en PC2 a una aplicación con inteligencia artificial local y servicios colaborativos respaldados por PostgreSQL.


