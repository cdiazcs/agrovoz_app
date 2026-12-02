# 🌱 AgroVoz — PC4 (CC451)

**Curso:** Interacción Humano-Computador (CC451) · **Universidad:** Universidad Nacional de Ingeniería · **Ciclo:** 2026-II
**Integrantes:** Enoc Rosales, Maurizio Berdiales y Cristian Díaz

## 1. Descripción

AgroVoz es una aplicación web progresiva (PWA) para pequeños agricultores. Permite hacer consultas por texto o voz, recibir orientación de un modelo de lenguaje local (Ollama), usar la app sin conexión y compartir alertas en salas comunitarias.

> La orientación agrícola es informativa. No ha sido validada por un agrónomo y no reemplaza una evaluación profesional.

## 2. Funcionalidades y estado

| Funcionalidad | Qué hace | Estado |
|---|---|---|
| Voz | Dictado en español (es-PE) con revisión antes de enviar, comandos cerrados («ir a inicio», «leer respuesta», «detener») y respuesta hablada. | Implementada. Depende del navegador. Probada en lógica; el micrófono físico está pendiente. |
| LLM con Ollama | El backend envía la consulta a `llama3.2:1b`, filtra dosis, productos químicos y cambios de riego, y deriva a un agrónomo. | Funciona con backend y Ollama activos. Consulta real verificada desde el backend. |
| Capa de abstracción LLM | `backend/services/llm.py` usa cualquier API compatible con OpenAI. Se cambia el proveedor con `AGROVOZ_LLM_BASE_URL` y `AGROVOZ_MODEL`. | Funciona. Solo probada con Ollama. |
| Asistente de uso | Explica cómo usar la app y da información general de cultivos (`POST /api/assist`). Solo propone pantallas de una lista cerrada. | Funciona con backend y Ollama. Las preguntas sobre dosis no llegan al modelo. |
| PWA sin conexión | El service worker guarda la interfaz. Con backend y Ollama en el mismo equipo, la consulta a la IA funciona sin internet. | Pruebas automáticas superadas. La prueba manual con el Wi-Fi apagado está pendiente. |
| Personalización | Preferencias, modalidad, cultivos, franjas horarias, valoraciones y check-in emocional, con resumen semanal. | Funciona si el usuario la activa. Se guarda en `localStorage`, no en el servidor. |
| Salas multiusuario | API `/api/rooms` con PostgreSQL: salas, invitaciones, unirse, publicar y leer alertas. | Funciona en red local con PostgreSQL configurado. Probada con tres contextos de navegador aislados. Sin cuentas reales ni despliegue público. |
| Diseño emocional | Bienvenida visual, estados de escucha y procesamiento, valoración de respuestas y resumen semanal. | Implementado. Su efecto no se ha evaluado con usuarios. |

## 3. Arquitectura

![Diagrama C4 de contenedores](docs/diagramas/c4_actual.png)

Fuente: [docs/diagramas/c4_actual.dot](docs/diagramas/c4_actual.dot).

- **Navegador / PWA** (`AgroVoz-App/`): HTML, CSS y JavaScript sin frameworks, con service worker, `localStorage` y Web Speech API.
- **Backend** (`backend/`): FastAPI en el puerto 8000. Expone `GET /health`, `POST /api/consult`, `POST /api/assist` y siete rutas en `/api/rooms`.
- **LLM:** Ollama local con `llama3.2:1b`, por la API compatible con OpenAI.
- **Base de datos:** PostgreSQL con SQLAlchemy, solo para salas y alertas.

## 4. Instalación en Ubuntu

Requisitos: Python 3, Ollama, PostgreSQL (solo para salas) y Chrome.

**Backend**

```bash
python3 -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r backend/requirements.txt
cp backend/.env.example backend/.env   # completar con valores locales; no publicar contraseñas
ollama pull llama3.2:1b
sudo systemctl start ollama
cd backend && uvicorn main:app --reload --port 8000 --env-file .env
```

Para las salas, la base PostgreSQL debe existir con los usuarios de `.env.example`. La migración se aplica manualmente con `backend/scripts/init_rooms_db.py --apply`; nunca se ejecuta al iniciar FastAPI.

**Frontend** (en otra terminal, desde la raíz)

```bash
python3 -u -m http.server 8080 --bind 127.0.0.1 --directory AgroVoz-App
```

Abrir `http://localhost:8080`. También puede usarse `npm start` dentro de `AgroVoz-App/` o la tarea de VS Code **AgroVoz: abrir en localhost** (F5).

El micrófono y el service worker requieren `localhost` o HTTPS.

## 5. Uso sin internet

1. Con internet, instalar las dependencias, descargar `llama3.2:1b` y abrir la app una vez.
2. Elegir **Mi perfil → Motor de orientación → LLM conectado**.
3. Apagar el Wi-Fi. Con backend, Ollama y frontend en el mismo equipo, la app debe seguir mostrando la interfaz y respondiendo con la IA local. Las respuestas reales quedan como «Guardada».

Las salas con otros equipos no funcionan sin red, y el dictado de Chrome puede necesitar internet. Escribir la consulta siempre funciona. Si Ollama o el backend están apagados, la app muestra un error y conserva el texto. La prueba completa está en [docs/evidencias/OFFLINE_LLM.md](docs/evidencias/OFFLINE_LLM.md) y aún no se ha hecho con el Wi-Fi apagado.

## 6. Datos simulados

En [datos_simulados/](datos_simulados/) hay datos ficticios para demostración, sin nombres, correos, teléfonos ni credenciales:

- `participantes.json`: 7 participantes.
- `salas.json`: 3 salas con sus membresías.
- `alertas.json`: 8 alertas.
- `perfiles_demo.json`: 3 ejemplos de la personalización.

Son archivos estáticos: la app no los carga ni se insertan en PostgreSQL. Las tres cuentas de demostración de `app.js` siguen existiendo.

Validación (solo biblioteca estándar):

```bash
python3 tests/validate_datos_simulados.py
```

## 7. Trazabilidad y diseño emocional

- Matriz editable: [docs/Matriz_Trazabilidad_PC2.csv](docs/Matriz_Trazabilidad_PC2.csv).
- Matriz con evidencias: [docs/MATRIZ_TRAZABILIDAD.md](docs/MATRIZ_TRAZABILIDAD.md). Ambas tienen 49 requisitos con los mismos estados.
- Diseño emocional, según los tres niveles de Norman:
  - **Visceral:** identidad verde y un brote animado al abrir Inicio. Con `prefers-reduced-motion` no hay animación.
  - **Conductual:** estados de «Escuchando» y «Procesando», cancelación y confirmación de guardado solo si el guardado funcionó.
  - **Reflexivo:** la pregunta «¿Te sirvió esta orientación?» y el resumen «Tu semana con AgroVoz».
- Documento completo: [docs/DISENO_EMOCIONAL.md](docs/DISENO_EMOCIONAL.md).

## 8. Capturas

| Pantalla | Captura |
|---|---|
| Inicio | ![Inicio](screenshot/Inicio.png) |
| Mis parcelas | ![Mis parcelas](screenshot/Parcelas.png) |
| Consultar | ![Consultar](screenshot/Consultar.png) |
| Asistente IA | ![Asistente IA](screenshot/AsistenteIA.png) |
| Comunidad | ![Comunidad](screenshot/Comunidad.png) |
| Mi perfil | ![Mi perfil](screenshot/Perfil.png) |
| Vista en celular | ![Vista en celular](screenshot/Vistacelular.jpeg) |

## 9. Pruebas

Resultados del 2 de diciembre de 2026 (Node 22.22.2, Python 3.14.4):

| Comando | Resultado |
|---|---|
| `node --test` | 127 de 127 aprobadas |
| `node tests/smoke.test.cjs` | 8 de 8 aprobadas |
| `backend/.venv/bin/python -m unittest tests/test_phase_i.py` | 17 pruebas OK |

Estas pruebas no usan red, micrófono, Ollama real ni PostgreSQL. Las pruebas con navegador real y base de datos están en `tests/`, con sus resultados en `docs/evidencias/`.

## 10. Estado del proyecto

**Verificado:** lógica de la interfaz, voz, personalización y asistente (en DOM simulado); contratos del backend y filtros del LLM; consulta real a Ollama; salas y alertas con PostgreSQL en tres contextos de navegador aislados.

**Pendiente:** pruebas con usuarios reales; prueba en un celular físico; dictado con micrófono físico y escucha audible; revisión con lector de pantalla; prueba sin internet con el Wi-Fi apagado.

**Límites de la IA:** la orientación no ha sido validada por un agrónomo. `llama3.2:1b` es pequeño y puede dar respuestas imprecisas. No hay RAG ni fuentes citadas, y los filtros bloquean dosis, productos y cambios de riego, pero no garantizan la exactitud agrícola.

## 11. Licencia y aportes

Licencia MIT. Ver [LICENSE](LICENSE).

| Integrante | Responsabilidades |
|---|---|
| **Cristian Díaz** | Salas multiusuario con PostgreSQL, configuración del proveedor LLM mediante variables de entorno y despliegue simulado con túnel temporal. |
| **Maurizio Berdiales** | Integración de Ollama, consultas con IA, filtros de seguridad, asistente de uso e interfaz de voz, con sus pruebas. |
| **Enoc Rosales** | Evaluación de métricas (Lighthouse, WAVE, Axe y revisión en celular), PWA sin conexión, personalización y pruebas asociadas. |

---

© AgroVoz · App para pequeños agricultores
