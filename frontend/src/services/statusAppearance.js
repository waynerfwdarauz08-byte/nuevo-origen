const positive = new Set([
  "aceptada",
  "confirmado",
  "aprovechamiento_confirmado",
  "publicada",
  "activa",
  "activo",
  "completada",
  "resuelta",
  "resuelto",
]);
const warning = new Set([
  "pendiente",
  "en_negociacion",
  "en_revision",
  "disputada",
  "entrega_pendiente",
  "en_atencion",
]);
const negative = new Set([
  "fallida",
  "rechazada",
  "cancelada",
  "cancelado",
  "anulada",
  "interrumpida",
]);
export function statusAppearance(value) {
  if (positive.has(value)) return { tone: "positive", symbol: "✓" };
  if (warning.has(value)) return { tone: "warning", symbol: "!" };
  if (negative.has(value)) return { tone: "negative", symbol: "×" };
  return { tone: "neutral", symbol: "•" };
}
