
# Aporte personal — Elias Rosales

**Curso:** CC451 Interacción Humano-Computador · **Proyecto:** AgroVoz · **Entrega:** PC4 (2026-II)

## 1. Mi rol en el equipo

Mi responsabilidad en el desarrollo de AgroVoz se centró en la calidad de la experiencia de usuario, la evaluación de usabilidad y accesibilidad, el funcionamiento de la aplicación web progresiva (PWA) sin conexión y la personalización de la interfaz.

Mi trabajo buscó garantizar que la aplicación fuera accesible, adaptable a distintos dispositivos y capaz de conservar las preferencias del usuario, manteniendo una experiencia de uso consistente.

## 2. Lo que hice

### 2.1 Evaluación de calidad y usabilidad

- Realicé la evaluación de calidad de la aplicación utilizando Lighthouse, considerando aspectos de rendimiento, accesibilidad y buenas prácticas.
- Utilicé WAVE y Axe como herramientas de apoyo para identificar posibles problemas de accesibilidad en los componentes de la interfaz.
- Revisé la organización visual, la navegación, la claridad de los elementos interactivos y la retroalimentación proporcionada al usuario.
- Revisé la adaptación de la interfaz a diferentes tamaños de pantalla, incluyendo dispositivos móviles.
- Identifiqué oportunidades de mejora relacionadas con la accesibilidad y la facilidad de interacción.

### 2.2 Funcionamiento de la PWA sin conexión

- Trabajé en la funcionalidad offline de AgroVoz, verificando el comportamiento de la aplicación web progresiva.
- Revisé el funcionamiento del Service Worker encargado de almacenar los recursos necesarios para mostrar la interfaz.
- Comprobé el comportamiento de la aplicación cuando se pierde la conexión a internet.
- Verifiqué que la interfaz pudiera seguir utilizándose localmente y que las consultas pudieran realizarse mediante el modelo de inteligencia artificial local cuando el backend y Ollama estuvieran activos.
- Revisé los mensajes de error y la conservación del texto cuando los servicios necesarios no estaban disponibles.

### 2.3 Personalización de la experiencia del usuario

- Trabajé en las funcionalidades de personalización para adaptar la experiencia de AgroVoz a las preferencias de cada usuario.
- Revisé el almacenamiento persistente de preferencias mediante `localStorage`.
- Consideré opciones relacionadas con la modalidad de uso, cultivos de interés y franjas horarias.
- Trabajé en elementos de valoración de respuestas y check-in emocional.
- Revisé el resumen semanal de actividad como mecanismo de retroalimentación para el usuario.

### 2.4 Pruebas y verificación

- Realicé verificaciones de las funcionalidades relacionadas con personalización y experiencia de usuario.
- Revisé el comportamiento de los componentes de la interfaz en diferentes escenarios de interacción.
- Utilicé pruebas automatizadas disponibles en el proyecto para comprobar que los cambios no afectaran funcionalidades existentes.
- Revisé los resultados generales de las pruebas del equipo y las evidencias de funcionamiento.

## 3. Cómo verificar mi parte

Las siguientes verificaciones permiten revisar los componentes y pruebas relacionados con mis responsabilidades.

**Pruebas automatizadas del proyecto:**

```bash
node --test
node tests/smoke.test.cjs
```

**Documentación relacionada:**

- `docs/evidencias/OFFLINE_LLM.md`: procedimiento de verificación del funcionamiento offline.
- `docs/MATRIZ_TRAZABILIDAD.md`: matriz de requisitos y evidencias.
- `docs/Matriz_Trazabilidad_PC2.csv`: matriz editable de trazabilidad.
- `docs/DISENO_EMOCIONAL.md`: documentación del diseño emocional.
- `AgroVoz-App/`: interfaz, personalización y componentes de la PWA.

**Herramientas de evaluación:**

- Lighthouse: evaluación de calidad y rendimiento.
- WAVE: revisión de accesibilidad.
- Axe: identificación de problemas de accesibilidad.

## 4. Límites y pendientes

- La experiencia offline depende de que el frontend, backend y Ollama estén disponibles localmente para las consultas con IA.
- Las salas comunitarias compartidas requieren conexión de red y PostgreSQL.
- La prueba manual completa con el Wi-Fi desactivado debe registrarse como evidencia independiente.
- La validación en un dispositivo móvil físico requiere pruebas adicionales.
- La revisión con lectores de pantalla y usuarios reales continúa siendo necesaria.
- Los resultados de las evaluaciones Lighthouse, WAVE y Axe deben conservarse como evidencias para documentar las observaciones y mejoras identificadas.

## 5. Evidencias

- `AgroVoz-App/`: implementación de la interfaz y funcionalidades PWA.
- `docs/evidencias/`: documentación y resultados de pruebas.
- `docs/evidencias/OFFLINE_LLM.md`: procedimiento de prueba offline.
- `docs/MATRIZ_TRAZABILIDAD.md`: trazabilidad de requisitos.
- `docs/DISENO_EMOCIONAL.md`: documentación del diseño emocional.
- Capturas y reportes de evaluación de Lighthouse, WAVE y Axe.
