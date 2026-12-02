/* Lista cerrada de pantallas del asistente (fuente única en el frontend). */
export const ASSIST_ROUTES = Object.freeze({inicio:'Inicio',parcelas:'Mis parcelas',consultar:'Consultar',planta:'Revisar planta',historial:'Historial',alertas:'Comunidad',perfil:'Mi perfil',alternativas:'Diseños'});

// Alias sin tildes y en minúsculas.
const ALIASES = {comunidad:'alertas','mis parcelas':'parcelas','revisar planta':'planta','mi perfil':'perfil',disenos:'alternativas',diseno:'alternativas'};
const plain = text => String(text).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();

// Solo acepta si se nombra exactamente una pantalla.
export function routeAssistantText(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const key = plain(text);
  for (const [id, label] of Object.entries(ASSIST_ROUTES)) if (key === id || key === plain(label)) return id;
  return ALIASES[key] || null;
}
