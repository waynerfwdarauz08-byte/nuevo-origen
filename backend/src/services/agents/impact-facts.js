// Numbers are accepted only inside whole, server-built statements. Matching an
// isolated number elsewhere in SQL context cannot justify a metric or its unit.
function facts(data) {
  const lines = [`Periodo: ${data.periodo.desde} a ${data.periodo.hasta}.`];
  if (data.entregas_con_uso_confirmado != null)
    lines.push(
      `Entregas con uso confirmado: ${data.entregas_con_uso_confirmado}.`,
    );
  if (data.acuerdos_con_uso_confirmado != null)
    lines.push(
      `Acuerdos con uso confirmado: ${data.acuerdos_con_uso_confirmado}.`,
    );
  for (const group of data.grupos || []) {
    const scope = group.direccion || "global";
    lines.push(`Cantidad (${scope}, ${group.unidad}): ${group.cantidad}.`);
    lines.push(`Masa medida (${scope}, kg): ${group.masa_medida_kg}.`);
    lines.push(`Masa estimada (${scope}, kg): ${group.masa_estimada_kg}.`);
    if (group.lineas_sin_masa != null)
      lines.push(
        `Líneas sin masa (${scope}, ${group.unidad}): ${group.lineas_sin_masa}.`,
      );
  }
  return lines;
}
function valid(text, data) {
  let remaining = text;
  for (const line of facts(data).sort((a, b) => b.length - a.length))
    remaining = remaining.split(line).join("");
  return !/\d/.test(remaining);
}
module.exports = { facts, valid };
