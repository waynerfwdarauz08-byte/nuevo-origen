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
// AG-02 may report fields and unknowns, but must not invent technical next
// steps. Allow such a recommendation only when the full normalized sentence is
// explicitly present in one of the authorized source values.
function validMaterialRecommendations(text, sources) {
  const normalized = normalize(text);
  const sourceText = sources
    .map((s) => normalize(JSON.stringify(s.datos ?? {})))
    .join(" ");
  const riskTerms =
    /\b(?:analisis|laboratorio|espectroscop|cromatograf|ft[\s-]?ir|ensayo|prueba|certific\w*|normativa|normas? locales?|regulacion|medir\w*|medicion|regla|calibre|conversion|convertir|propiedades? mecanic\w*|resistencia|flexibilidad)\b/;
  const action =
    /\b(?:debe|deberia|deberas|necesita|necesario|requiere|recomiend\w*|sugier\w*|realiz\w*|solicit\w*|mide\w*|medir\w*|utiliza\w*|usa\w*|consulta\w*|verifica\w*|convierte\w*|documenta\w*|registra\w*)\b/;
  return normalized.split(/[.!?\n]+/).every((sentence) => {
    const claim = sentence.trim();
    if (!claim || !riskTerms.test(claim) || !action.test(claim)) return true;
    return sourceText.includes(claim);
  });
}
module.exports = { valid, validMaterialRecommendations };
