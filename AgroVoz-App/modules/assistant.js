/* Asistente de uso: lista cerrada de pantallas a las que puede llevar (fuente única en el frontend). */
export const ASSIST_ROUTES = Object.freeze({inicio:'Inicio',parcelas:'Mis parcelas',consultar:'Consultar',planta:'Revisar planta',historial:'Historial',alertas:'Comunidad',perfil:'Mi perfil',alternativas:'Diseños'});

// Otros nombres con que se puede referir cada pantalla (sin tildes, en minúsculas).
const ALIASES = {comunidad:'alertas','mis parcelas':'parcelas','revisar planta':'planta','mi perfil':'perfil',disenos:'alternativas',diseno:'alternativas'};
const plain = text => String(text).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();

// Devuelve el id de pantalla si el texto nombra exactamente una de la lista; si no, null.
export function routeAssistantText(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const key = plain(text);
  for (const [id, label] of Object.entries(ASSIST_ROUTES)) if (key === id || key === plain(label)) return id;
  return ALIASES[key] || null;
}
