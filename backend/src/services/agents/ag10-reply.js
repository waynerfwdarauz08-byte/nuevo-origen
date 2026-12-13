const safe = (value) =>
  String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);

function comparisonReply(sources, extra = {}) {
  const needSource = sources.find((source) => source.id.startsWith("necesidad:"));
  const offerSources = sources.filter((source) => source.id.startsWith("oferta:"));
  const comparison = extra.comparacion || [];
  const need = needSource?.datos || {};
  const requested = safe(need.cantidad);
  const unit = safe(need.unidad?.nombre);
  const title = safe(needSource?.titulo || "tu necesidad");
  const lines = [
    `Tu necesidad «${title}» solicita ${requested || "una cantidad no especificada"}${unit ? ` ${unit}` : ""}.`,
  ];
  const limitaciones = [
    "El porcentaje solo resume los criterios de preselección declarados; no evalúa calidad técnica, seguridad, precio total, logística ni probabilidad de cerrar un acuerdo.",
  ];

  if (!comparison.length || !offerSources.length) {
    lines.push("No encontramos ofertas candidatas con los datos actuales.");
    return { respuesta: lines.join("\n\n"), limitaciones };
  }

  lines.push(`Encontramos ${comparison.length} oferta${comparison.length === 1 ? "" : "s"} candidata${comparison.length === 1 ? "" : "s"}:`);
  for (const option of comparison) {
    const offer = offerSources.find((source) => source.id === option.id);
    if (!offer) continue;
    const data = offer.datos || {};
    const amount = safe(data.cantidad_disponible);
    const offerUnit = safe(data.unidad?.nombre);
    const category = safe(data.categoria?.nombre);
    const score = option.porcentaje_orientativo;
    const price = data.precio_unitario == null
      ? ""
      : `; precio declarado ${safe(data.moneda)} ${safe(data.precio_unitario)}${offerUnit ? ` por ${offerUnit}` : ""}`;
    lines.push(`• ${safe(option.titulo || offer.titulo)}: ${amount || "cantidad no indicada"}${offerUnit ? ` ${offerUnit}` : ""} disponibles${category ? `; categoría ${category}` : ""}${offerUnit ? `; unidad ${offerUnit}` : ""}${price}.`);
    if (score == null) {
      lines.push("  Porcentaje: no calculado porque faltan datos para validar todas las propiedades explícitas de la necesidad.");
    } else {
      const enough = Boolean(data.cantidad_suficiente);
      lines.push(`  Ajuste orientativo: ${score}%. Fórmula: 40 puntos por coincidencia de categoría, unidad y restricciones explícitas, más ${enough ? "60 puntos por cantidad suficiente" : "0 puntos porque la cantidad declarada no alcanza"}.`);
    }
    for (const advantage of option.ventajas || []) lines.push(`  Ventaja: ${safe(advantage)}`);
    for (const limitation of option.limitaciones || []) {
      const text = safe(limitation);
      if (text) lines.push(`  Limitación: ${text}`);
    }
  }
  if (comparison.length === 1)
    lines.push("Solo hay una oferta candidata, así que no existe otra opción con la que comparar ventajas y desventajas.");
  return { respuesta: lines.join("\n"), limitaciones };
}

module.exports = { comparisonReply };
