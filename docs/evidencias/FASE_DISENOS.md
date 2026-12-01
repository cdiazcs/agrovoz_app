# Alternativas de diseño de AgroVoz (antes, sección "Diseños")

Etapa 2, diseño de interacciones: estas son las tres alternativas de interacción del diseño inicial. Hasta esta versión se mostraban en la app como la sección **Diseños** (ruta `#alternativas`). Esa sección se retiró del menú y de la app, y su contenido se conserva aquí como texto.

## A. Centrada en voz

- **Idea:** la entrada principal es el micrófono, con texto como alternativa.
- **Boceto:** saludo "Hola, agricultor 🌿", un micrófono grande, la pregunta "¿Qué quieres consultar?", un campo "Escribir pregunta…" y un botón "Escuchar respuesta".
- **Fortaleza:** se escribe poco.
- **Riesgo:** el ruido del entorno o la falta de permiso del micrófono.

## B. Parcela interactiva

- **Idea:** metáfora espacial, con accesos directos y una lista equivalente.
- **Boceto:** "Mi parcela 🌱" con una cuadrícula de cultivos (🥔 Papa, 🌽 Maíz, 🍅 Tomate, 🌾 Otro) y los botones "🎙️ Consultar" y "📷 Revisar planta".
- **Fortaleza:** los cultivos se reconocen de un vistazo.
- **Riesgo:** necesita una alternativa para lector de pantalla (la lista equivalente).

## C. Guiada paso a paso

- **Idea:** un asistente secuencial con una decisión por pantalla.
- **Boceto:** "Revisar mi planta" con los pasos ① Elegir cultivo ✓, ② Describir síntomas ✓, ③ Adjuntar fotografía, ④ Confirmar y consultar, y el botón "Siguiente →".
- **Fortaleza:** la guía es clara.
- **Riesgo:** hay más transiciones entre pantallas.

## Selección argumentada

Se adopta provisionalmente la alternativa **B (parcela interactiva)**, combinada con la voz de A y los pasos guiados de C. La decisión requiere validar sus hipótesis con agricultores reales.

## Capturas de referencia

No existe una captura de la sección Diseños. Estas capturas muestran cómo cada alternativa quedó integrada en la interfaz actual:

- **Alternativa B en Mis parcelas:** `screenshot/mis_parcelas.png`
- **Alternativa A en Consultar con voz:** `screenshot/consulta_voz.png`
- **Alternativa C en el flujo de Revisar planta con foto:** `screenshot/carga_foto.png`
- **Inicio con los accesos principales:** `docs/evidencias/FASE_2_DISENO_INICIO.png`
