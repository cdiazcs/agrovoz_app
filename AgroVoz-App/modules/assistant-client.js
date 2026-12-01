/* Cliente de POST /api/assist: solo envía el mensaje y el historial acotado; nunca perfil, consultas ni fotos. */
import {routeAssistantText} from './assistant.js';

const ASSIST_ENDPOINT = 'http://127.0.0.1:8000/api/assist';
export const ASSIST_UNAVAILABLE = 'El asistente con IA no está disponible. Puedes usar el menú para encontrar la sección.';
export const ASSIST_MAX_TURNS = 6;
// Orígenes de respuesta que conoce el frontend; cualquier otro se trata como desconocido.
export const ASSIST_SOURCES = Object.freeze(['llm', 'regla-dosis', 'derivacion']);

// Últimos 6 turnos válidos, solo rol y texto, recortados a 300 caracteres.
export function boundHistory(history = []) {
  return history.filter(turn => (turn?.role === 'user' || turn?.role === 'assistant') && typeof turn.content === 'string' && turn.content.trim())
    .slice(-ASSIST_MAX_TURNS).map(({role, content}) => ({role, content: content.trim().slice(0, 300)}));
}

export async function askAssistant(message, {history = [], signal, timeoutMs = 120000, fetchImpl = globalThis.fetch} = {}) {
  const text = typeof message === 'string' ? message.trim() : '';
  if (text.length < 2 || text.length > 200) throw new Error('Escribe una pregunta de 2 a 200 caracteres.');
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, {once: true});
  const timer = setTimeout(abort, timeoutMs);
  try {
    const response = await fetchImpl(ASSIST_ENDPOINT, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({message: text, history: boundHistory(history)}), signal: controller.signal,
    });
    if (!response.ok) throw new Error(ASSIST_UNAVAILABLE);
    const data = await response.json();
    if (!data || typeof data.reply !== 'string' || !data.reply.trim()) throw new Error(ASSIST_UNAVAILABLE);
    const source = ASSIST_SOURCES.includes(data.source) ? data.source : null;
    const notice = typeof data.notice === 'string' && data.notice.trim() ? data.notice.trim() : null;
    // Una respuesta del modelo sin aviso no se muestra.
    if (source === 'llm' && !notice) throw new Error(ASSIST_UNAVAILABLE);
    // Ruta fuera de la lista cerrada: se descarta y no se ofrece botón.
    return {reply: data.reply.trim(), route: routeAssistantText(data.route), source, notice};
  } catch (error) {
    if (controller.signal.aborted) throw new Error(signal?.aborted ? 'Espera cancelada. Puedes volver a preguntar.' : ASSIST_UNAVAILABLE);
    throw new Error(ASSIST_UNAVAILABLE);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
