const normalize = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
// Conservative guard for obligations with high technical/legal impact. This is
// not a general entailment checker; other statements still require evaluation.
function valid(text, sources) {
  const normalized = normalize(text);
  const assurances = normalized.replace(
    /\bno (?:se |puede |podemos |podra |podria )*garantiz\w*/g,
    "sin garantia",
  );
  if (/garantiz\w*.{0,50}(segur|inocu|aptitud)/.test(assurances)) return false;
  const evidence = sources
    .filter((s) => s.id.startsWith("fragmento:"))
    .map((s) => normalize(s.datos.texto));
  const requirementsList =
    /deben?\s+(verificar|comprobar|validar|cumplir)/.test(normalized);
  for (const sentence of normalized.split(/[.!?\n]+/)) {
    const technical =
      /certific|firma\s+(fisica|oficial)|estudio\s+(tecnico|de seguridad)|analisis\s+(independiente|de\s+composicion)|ensayo\s+de\s+laboratorio|pruebas?\s+de\s+(migracion|resistencia)|evaluacion\s+de\s+resistencia/.test(
        sentence,
      );
    const obligation =
      requirementsList ||
      /debe|obligatori|exig|necesit|requier|indispens|mediante|sugier|recomiend|solicitar|realizar|cuente\s+con|contar\s+con|disponga|tenga|hasta\s+(obtener|contar)/.test(
        sentence,
      );
    if (
      technical &&
      obligation &&
      !evidence.some((source) => source.includes(sentence.trim()))
    )
      return false;
  }
  return true;
}
module.exports = { valid };
