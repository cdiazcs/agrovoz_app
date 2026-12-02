# AgroVoz — Aportes Técnicos y Guía de Exposición (PC4)

**Curso:** Interacción Humano-Computador (CC451)  
**Universidad:** Universidad Nacional de Ingeniería · **Ciclo:** 2026-II  
**Integrante:** Maurizio Berdiales

---

## 1. Aportes Técnicos en el Proyecto

* **Integración de IA Local y Consultas (`Consultar`):** Implementación del flujo de consultas agrícolas (`POST /api/consult`) y de la capa de abstracción compatible con OpenAI (`backend/services/llm.py`) operando sobre **Ollama 2.5**.
* **Filtros de Seguridad Agrícola:** Desarrollo de reglas de validación y bloqueo en el backend que impiden que el modelo emita prescripciones de dosis, productos agroquímicos o cambios bruscos de riego, derivando siempre a un ingeniero agrónomo.
* **Interfaz de Voz y Asistente de Uso:** Implementación del reconocimiento de voz en español (`es-PE`), comandos cerrados de navegación («ir a inicio», «leer respuesta», «detener»), lectura hablada de respuestas y del endpoint de asistencia (`POST /api/assist`).
* **Validación y Pruebas del Backend:** Desarrollo y ejecución de la batería de pruebas unitarias para contratos del backend y filtros de seguridad del LLM (`tests/test_phase_i.py`), logrando 17 pruebas aprobadas.

---

## 2. Participación en la Exposición en Vivo

| Tiempo | Pantalla (`AgroVoz-App`) | Acción en Pantalla | Componente Técnico Demostrado |
| :--- | :--- | :--- | :--- |
| **0:30 – 1:15** | `Mis parcelas` → `Consultar` | Seleccionar un cultivo, realizar una consulta por voz o texto y mostrar la tarjeta de respuesta generada. | Conexión del backend FastAPI con **Ollama 2.5** local, lectura en voz alta y filtros de seguridad agrícola. |
| **2:10 – 2:25** | `Asistente` | Mostrar una consulta sobre el funcionamiento de la plataforma y una pregunta general de cultivo. | Endpoint `POST /api/assist`, navegación guiada por lista cerrada de pantallas y bloqueo de consultas sobre dosis. |

---

## 3. Guion de Intervención (Maurizio Berdiales)

> "En **Mis parcelas**, el agricultor gestiona sus cultivos registrados. Al pasar a **Consultar**, puede dictar su problema en español peruano o escribirlo. En este momento, nuestro frontend envía la petición al backend en FastAPI, el cual se comunica de manera local con el modelo **Ollama 2.5** sin depender de la nube. Como se observa en pantalla, la inteligencia artificial no emite diagnósticos definitivos ni receta agroquímicos: aplicamos filtros de seguridad estrictos que bloquean dosis o cambios de riego peligrosos, entregando pasos de verificación prácticos, citando sus limitaciones y ofreciendo lectura en voz alta para mayor accesibilidad. Asimismo, implementamos un **Asistente** que guía el uso de la plataforma y responde dudas generales sobre cultivos."