# Aporte personal — Cristian Díaz

**Curso:** CC451 Interacción Humano-Computador · **Proyecto:** AgroVoz · **Entrega:** PC4 (2026-II)

## 1. Mi rol en el equipo

Mi parte del proyecto es la capa multiusuario y la integración final: las salas con PostgreSQL, la configuración del proveedor de IA mediante variables de entorno, los datos simulados que describen la API, el diagrama de arquitectura y la demostración en un entorno accesible desde otro dispositivo.

## 2. Lo que hice

### 2.1 Datos simulados y validador
- Creé `datos_simulados/` con `participantes.json` (7), `salas.json` (3), `alertas.json` (8) y `perfiles_demo.json` (3).
- Usé la misma forma de los contratos de la API: `ParticipantOut`, `RoomSummary`, `MembershipOut` y `AlertOut`, comprobados en `backend/schemas/rooms.py`, la migración `001_initial.sql` y el router `salas.py`.
- Escribí `tests/validate_datos_simulados.py`, que usa solo la biblioteca estándar. Comprueba IDs únicos, referencias entre archivos, cultivos de la lista cerrada, roles de cada sala, la secuencia de alertas, la ausencia de dosis, productos químicos, correos y teléfonos.
- Para verificar que el validador detecta errores, lo probé con una copia alterada a propósito: introduje seis fallas y el validador las marcó todas y salió con código 1.
- Los datos son ficticios. No incluyen tokens, códigos de invitación ni credenciales.

### 2.2 Diagrama C4 de contenedores
- Reescribí `docs/diagramas/c4_actual.dot` porque solo mostraba el navegador.
- Ahora incluye la persona, el navegador/PWA, el backend FastAPI con sus rutas, Ollama y PostgreSQL.
- Las flechas indican el protocolo: HTTP/JSON, API compatible con OpenAI (`/v1/chat/completions`) y SQL.
- Generé `c4_actual.png` y `c4_actual.svg` con Graphviz y revisé el PNG.

### 2.3 Configuración del proveedor LLM
- Revisé `backend/services/llm.py`. El proveedor se configura con `AGROVOZ_LLM_BASE_URL`, `AGROVOZ_MODEL` y `AGROVOZ_LLM_TIMEOUT_SECONDS`.
- La configuración valida la URL, el puerto y el rango del timeout (1 a 300 segundos) antes de llamar al modelo.
- La clave de API no aparece en la representación del objeto (`repr=False`).
- Esto permite cambiar de modelo o proveedor sin tocar el código. **Solo lo he probado con `llama3.2:1b` en Ollama.**

### 2.4 Sección de arquitectura y datos del README
- Escribí las secciones 3 (Arquitectura) y 6 (Datos simulados) del README del equipo.
- Revisé que todos los enlaces relativos apunten a archivos existentes.

### 2.5 Demostración multiusuario y despliegue simulado
- Preparé el recorrido de la demostración: crear una sala, unirse con el código de invitación y publicar una alerta desde otro contexto del navegador.
- Preparé un enlace temporal de Cloudflare para mostrar la app desde otro dispositivo. Es un túnel temporal, no un despliegue de producción.

## 3. Cómo verificar mi parte

```bash
python3 tests/validate_datos_simulados.py      # datos simulados: todas las comprobaciones OK
node --test                                     # 127 de 127
node tests/smoke.test.cjs                       # 8 de 8
backend/.venv/bin/python -m unittest tests/test_phase_i.py   # 17 pruebas OK
```

El validador no usa red, base de datos ni modelo. Las pruebas de salas con PostgreSQL están en `tests/` y sus resultados en `docs/evidencias/`.

## 4. Límites y pendientes

- La multiusuario funciona en red local con PostgreSQL configurado. No hay cuentas reales ni despliegue público.
- El cambio de modelo solo se ha probado con `llama3.2:1b`. No he probado un modelo más grande.
- El enlace de Cloudflare es temporal: deja de funcionar cuando se cierra el túnel.
- Antes de la demostración hay que confirmar que el túnel apunta solo al frontend y que el backend no está expuesto.
- La orientación agrícola no ha sido validada por un agrónomo.

## 5. Evidencias

- `datos_simulados/` y `tests/validate_datos_simulados.py`
- `docs/diagramas/c4_actual.dot`, `.png` y `.svg`
- `backend/services/llm.py` y `backend/.env.example` (sin valores reales)
- `README.md`, secciones 3 y 6