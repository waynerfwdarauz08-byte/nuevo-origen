import { uiText } from "./i18n.js";
// Presentation only: HTTP status, error codes and backend permissions are unchanged.
const errors = {
  AI_CORPUS_EMPTY:
    "Todavía no hay documentos aprobados disponibles para responder esta consulta.",
  AI_CORPUS_PENDING:
    "Todavía no hay documentos disponibles para responder esta consulta.",
  AI_CORPUS_LIMIT:
    "No pudimos revisar todos los documentos. Consultá con la administración.",
  EMBEDDINGS_UNAVAILABLE:
    "La consulta de documentos no está disponible por el momento. Avisá a la administración.",
  EMBEDDINGS_TOO_LONG:
    "La pregunta es demasiado extensa. Probá con una consulta más breve.",
  AI_NOT_CONFIGURED:
    "Nori todavía no está disponible. La administración debe habilitarlo.",
  AI_PRIVATE_DATA_BLOCKED:
    "Nori todavía no está habilitado para consultar información privada.",
  AI_AUTH_FAILED:
    "Nori no está disponible por el momento. Avisá a la administración.",
  AI_MODEL_NOT_AUTHORIZED:
    "Nori no está disponible por el momento. Avisá a la administración.",
  AI_PROVIDER_UNAVAILABLE:
    "Nori no pudo responder en este momento. Intentá nuevamente más tarde.",
  AI_RATE_LIMITED:
    "Nori recibió muchas consultas. Esperá un momento antes de volver a intentar.",
  AI_TIMEOUT: "Nori tardó más de lo esperado. Podés intentar nuevamente.",
  AI_INTERRUPTED:
    "La respuesta se interrumpió. Podés preparar una nueva consulta.",
  AI_RESPONSE_INVALID:
    "Nori no pudo dar una respuesta confiable. Probá aclarando la pregunta o revisando los documentos disponibles.",
  AI_RESPONSE_INCOMPLETE:
    "La respuesta de Nori quedó incompleta. Podés intentar nuevamente.",
  AI_CONTEXT_REQUIRED:
    "Falta seleccionar una oferta, necesidad o solicitud propia para esta consulta.",
  AI_NEED_INACTIVE:
    "La necesidad elegida debe estar activa para buscar opciones.",
  AI_BUSY:
    "Nori todavía está preparando otra respuesta. Esperá un momento.",
  AI_QUOTA:
    "Alcanzaste el límite diario de consultas de Nori.",
  CSRF_REJECTED:
    "La verificación de seguridad venció. Actualizá la página y volvé a intentar.",
};
export function userError(
  code,
  fallback = "No pudimos completar la solicitud.",
) {
  return errors[code] || fallback;
}
const agents = {
  "AG-01": "Nori",
  "AG-02": "Caracterización de materiales",
  "AG-05": "Consulta de documentos",
  "AG-06": "Seguimiento de acuerdos",
  "AG-08": "Revisión de publicaciones",
  "AG-09": "Administración de plataforma",
  "AG-10": "Comparación de materiales",
  "AG-11": "Soporte",
};
export const agentName = (code) => uiText(agents[code] || "Asistencia de Nori");
export function readableFinding(text) {
  return text
    .replaceAll(
      "declaracion_no_peligroso",
      "Declaración sobre materiales peligrosos",
    )
    .replaceAll("declaracion_aprovechable", "Declaración de aprovechamiento")
    .replaceAll("titulo/composicion", "Título y composición")
    .replace(/^composicion:/, "Composición:");
}
