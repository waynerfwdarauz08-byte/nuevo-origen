import { uiText } from "./i18n.js";
export const notificationNames = {
  aviso_plataforma: "Aviso de Nuevo Origen",
  soporte_nuevo: "Nueva solicitud de soporte",
  soporte_respuesta: "Respuesta de soporte",
  soporte_estado: "Cambio en tu caso de soporte",
  mensaje_nuevo: "Nuevo mensaje",
  solicitud_nueva: "Nueva solicitud",
  propuesta_nueva: "Nueva propuesta",
  acuerdo_confirmado: "Acuerdo confirmado",
  acuerdo_cancelado: "Acuerdo cancelado",
  entrega_pendiente: "Entrega pendiente",
  confirmacion_entrega: "Confirmación de entrega",
};
export const notificationTitle = (type) =>
  uiText(notificationNames[type] || "Actualización de tu actividad");
export const notificationLabel = (count) =>
  uiText("Notificaciones{p0}", {
    p0: count ? ", " + uiText("{p0} sin leer", { p0: count }) : "",
  });
