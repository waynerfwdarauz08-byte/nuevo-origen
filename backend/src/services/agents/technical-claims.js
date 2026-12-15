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
function isMaterialUseQuestion(question) {
  return /que usos?.{0,80}(?:material|carton|madera|plastico|tela|este|esta)|que uso podria tener|para que se puede (?:usar|utilizar|reutilizar|aprovechar)/.test(
    normalize(question),
  );
}
function hasExplicitMaterialUseEvidence(sources) {
  return sources
    .filter((source) => source.id.startsWith("fragmento:"))
    .some((source) => {
      const text = normalize(source.datos?.texto || "");
      const material = "(?:material|residuo|sobrante|carton|madera|plastico|metal|tela|papel|vidrio|textil|caucho|cobre|aluminio)";
      const action = "(?:reutiliz\\w*|aprovech\\w*|us(?:ar|arse)|utiliz\\w*|emple\\w*|aplic\\w*)";
      return new RegExp(`${material}.{0,100}${action}.{0,100}\\b(?:para|en|como)\\b|${action}.{0,60}${material}.{0,80}\\b(?:para|en|como)\\b`).test(text);
    });
}
function unsupportedMaterialUseReply(question, sources) {
  if (!isMaterialUseQuestion(question) || hasExplicitMaterialUseEvidence(sources))
    return null;
  const fragments = sources.filter((source) => source.id.startsWith("fragmento:"));
  if (!fragments.length) return null;
  const mentionsOfferModes = fragments.some((fragment) =>
    /\b(?:venta|donacion|intercambio)\b/.test(
      normalize(fragment.datos?.texto || ""),
    ),
  );
  const modeNote = mentionsOfferModes
    ? " Las referencias a venta, donación o intercambio describen cómo se ofrece el material; no demuestran para qué sirve ni si es apto para un uso."
    : "";
  return {
    respuesta:
      "En los fragmentos aprobados consultados no encuentro un uso final específico para este material." +
      modeNote +
      " No puedo inferirlo sin una fuente que lo indique expresamente.",
    fuentes: fragments.map((fragment) => fragment.id),
    limitaciones: [
      "Los fragmentos recuperados no expresan un uso final específico del material.",
    ],
  };
}
function publishedMaterialDeclarationReply(question, sources) {
  const normalizedQuestion = normalize(question);
  if (
    !/\baprovechable\b/.test(normalizedQuestion) ||
    !/\b(significa|significar|representa|representar|implica|implicar)\b/.test(
      normalizedQuestion,
    )
  )
    return null;
  const source = sources.find((candidate) => {
    if (
      !candidate.id.startsWith("fragmento:") ||
      candidate.categoria !== "politica"
    )
      return false;
    const text = normalize(candidate.datos?.texto || "");
    return (
      /aprovechable.{0,100}declaracion/.test(text) &&
      /no significa.{0,140}(inspeccion|certificacion|autorizacion)/.test(text)
    );
  });
  if (!source) return null;
  return {
    respuesta:
      "La política define «aprovechable» como una declaración de la empresa y la finalidad de su publicación. Aclara que eso no significa que Nuevo Origen haya inspeccionado, certificado o autorizado el material.",
    fuentes: [source.id],
    limitaciones: [
      "La declaración publicada no es una inspección ni una certificación técnica del material.",
    ],
  };
}
function operationalLifecycleReply(sources) {
  const guides = sources.filter(
    (source) =>
      source.id.startsWith("fragmento:") &&
      source.alcance === "plataforma" &&
      source.categoria === "guia",
  );
  const text = guides.map((source) => normalize(source.datos?.texto || "")).join(" ");
  const required = [
    "recorrido de referencia",
    "oferta o una necesidad",
    "evaluacion entre las partes",
    "solicitud",
    "propuesta",
    "acuerdo",
    "entrega",
    "confirmacion del uso",
  ];
  const complete = required.every((phrase) => text.includes(phrase));
  const used = complete
    ? guides.filter((source) => {
        const fragment = normalize(source.datos?.texto || "");
        return required.some((phrase) => fragment.includes(phrase));
      })
    : guides.filter((source) =>
        /recorrido|oferta|solicitud|propuesta|acuerdo|entrega|confirmacion/.test(
          normalize(source.datos?.texto || ""),
        ),
      );
  if (complete) {
    return {
      respuesta:
        "Según la guía global, el recorrido es: publicar o registrar una oferta o necesidad; revisar la posible coincidencia entre las partes; conversar y definir una propuesta; aceptar expresamente y registrar el acuerdo; coordinar y registrar la entrega; y confirmar el uso con datos que respalden el resultado. Publicar una oferta o firmar un acuerdo, por sí solos, no confirma el aprovechamiento.",
      fuentes: used.map((source) => source.id),
      limitaciones: [
        "Los pasos concretos dependen de los datos y estados registrados para cada operación.",
      ],
    };
  }
  return {
    respuesta:
      "No puedo enumerar con seguridad todas las etapas: los fragmentos globales recuperados no describen el recorrido completo desde la publicación hasta la confirmación del uso.",
    fuentes: used.map((source) => source.id),
    limitaciones: ["La evidencia recuperada no cubre todas las etapas."],
  };
}
module.exports = {
  valid,
  validMaterialRecommendations,
  isMaterialUseQuestion,
  hasExplicitMaterialUseEvidence,
  unsupportedMaterialUseReply,
  publishedMaterialDeclarationReply,
  operationalLifecycleReply,
};
