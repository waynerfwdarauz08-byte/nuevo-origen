const { test } = require("node:test"),
  assert = require("node:assert/strict");
const {
  valid,
  validMaterialRecommendations,
  isMaterialUseQuestion,
  hasExplicitMaterialUseEvidence,
  unsupportedMaterialUseReply,
  publishedMaterialDeclarationReply,
  operationalLifecycleReply,
  publishedPrivacyPolicyReply,
} = require("../src/services/agents/technical-claims");
const sources = [
  {
    id: "fragmento:1",
    datos: {
      texto:
        "La entrega requiere aceptación bilateral. Este borrador no certifica materiales.",
    },
  },
];
test("RAG no convierte ausencia de certificación en obligación inventada ni garantiza seguridad", () => {
  for (const text of [
    "La composición debe ser confirmada mediante una certificación técnica.",
    "Se requiere una firma física.",
    "Es obligatorio realizar un análisis independiente.",
    "Esta propuesta garantiza seguridad del material.",
    "Se sugiere solicitar un análisis de composición, pruebas de migración y evaluación de resistencia antes de considerar cualquier aplicación.",
    "Se recomienda realizar pruebas de migración.",
    "Sugiero obtener una certificación técnica.",
    "Antes de proponer un aprovechamiento se deben verificar: 1) La cantidad. 2) Que la composición esté verificada y cuente con certificación técnica.",
    "Verificaciones: 4) Que cuente con certificación técnica.",
  ])
    assert.equal(valid(text, sources), false, text);
  assert.equal(
    valid(
      "Falta evidencia técnica; abstenerse de recomendar ese uso y solicitar revisión humana.",
      sources,
    ),
    true,
  );
  assert.equal(
    valid("La IA no puede garantizar seguridad ni aptitud.", sources),
    true,
  );
});

test("the lifecycle answer is grounded in the global guide and abstains without its complete sequence", () => {
  const source = {
    id: "fragmento:42",
    alcance: "plataforma",
    categoria: "guia",
    titulo: "Guía de publicación y revisión · v1.0 · Fragmento 1",
    datos: {
      texto: "Una oferta comunica la disponibilidad declarada del material. La publicación no constituye por sí sola un acuerdo definitivo.",
    },
  };
  const negotiationAndDelivery = {
    ...source,
    id: "fragmento:43",
    titulo: "Recepción, entrega y discrepancias · v1.0 · Fragmento 1",
    datos: {
      texto: "Una propuesta no aceptada no reserva material. Un acuerdo aceptado expresamente por ambas empresas define qué se espera. La parte que entrega registra la entrega; la receptora confirma recepción o informa discrepancia.",
    },
  };
  const use = {
    ...negotiationAndDelivery,
    id: "fragmento:44",
    titulo: "Recepción, entrega y discrepancias · v1.0 · Fragmento 4",
    datos: {
      texto: "La confirmación del aprovechamiento requiere definir la cantidad usada, unidad, destino general y evidencia. La entrega no se debe inferir como aprovechamiento confirmado.",
    },
  };
  const grounded = operationalLifecycleReply([source, negotiationAndDelivery, use]);
  assert.match(grounded.respuesta, /propuesta.*acuerdo.*entrega.*recepci[oó]n.*aprovechamiento/i);
  assert.deepEqual(grounded.fuentes, ["fragmento:42", "fragmento:43", "fragmento:44"]);

  const incomplete = operationalLifecycleReply([{
    ...source,
    datos: { texto: "Una oferta publicada puede recibir consultas." },
  }]);
  assert.match(incomplete.respuesta, /no puedo enumerar con seguridad/i);
  assert.deepEqual(incomplete.fuentes, ["fragmento:42"]);

  const privateSource = operationalLifecycleReply([{
    ...source,
    alcance: "empresa",
  }]);
  assert.deepEqual(privateSource.fuentes, []);
  assert.match(privateSource.respuesta, /no puedo enumerar con seguridad/i);
});

test("the current published privacy policy supplies its own data and purpose sections", () => {
  const reply = publishedPrivacyPolicyReply({
    id: 15,
    tipo: "privacidad",
    version: "v4",
    vigente: true,
    estado: "publicada",
    contenido: "# Privacidad\n\n## 2. Categorías de datos\n\nPodemos tratar identidad, correo y sesiones para operar la cuenta.\n\n## 4. Finalidades\n\nTratamos los datos para proteger cuentas y administrar empresas.\n",
  });
  assert.match(reply.respuesta, /identidad, correo y sesiones/);
  assert.match(reply.respuesta, /proteger cuentas y administrar empresas/);
  assert.doesNotMatch(reply.respuesta + reply.source.titulo, /\b(?:demo|borrador)\b/i);
  assert.deepEqual(reply.fuentes, ["politica:15"]);
  assert.equal(reply.source.ruta, "/politicas/privacidad");
  assert.equal(
    publishedPrivacyPolicyReply({
      id: 15,
      tipo: "privacidad",
      version: "v4",
      vigente: false,
      estado: "publicada",
      contenido: "Contenido no vigente",
    }),
    null,
  );
});
test("Una obligación técnica solo se admite como texto exacto de una fuente recuperada", () => {
  const text = "El proceso requiere un ensayo de laboratorio";
  assert.equal(
    valid(text, [
      { id: "fragmento:2", datos: { texto: text + ". Documento ficticio." } },
    ]),
    true,
  );
  assert.equal(
    valid(text, [{ id: "oferta:1", datos: { texto: text } }]),
    false,
  );
});

test("AG-02 rechaza pasos técnicos no presentes en las fuentes", () => {
  const offer = [
    {
      id: "oferta:3",
      datos: {
        titulo: "Plastico 4K",
        composicion: "dnjnd kefnenf",
        unidad: "kg",
      },
    },
    {
      id: "catalogos",
      datos: { propiedades: ["longitud", "ancho", "espesor"] },
    },
  ];
  const output = [
    "Si la composición es crítica, será necesario realizar un análisis de laboratorio (espectroscopía FT-IR, cromatografía).",
    "Utiliza una regla o calibre para anotar longitud, ancho y espesor.",
    "No hay datos de resistencia ni flexibilidad; deberás medirlas o solicitar al proveedor.",
    "Verifica con normativa local si vas a reutilizar o reciclar el material.",
  ].join(" ");
  assert.equal(validMaterialRecommendations(output, offer), false);
  assert.equal(
    validMaterialRecommendations(
      "La composición aparece como un texto declarado y no puedo confirmar qué polímero es.",
      offer,
    ),
    true,
  );
});

test("AG-02 permite una instrucción técnica solo si la fuente autorizada la contiene", () => {
  const sentence = "Se recomienda realizar un análisis de laboratorio FT-IR.";
  assert.equal(
    validMaterialRecommendations(sentence, [
      { id: "oferta:3", datos: { composicion: "desconocida" } },
    ]),
    false,
  );
  assert.equal(
    validMaterialRecommendations(sentence, [
      { id: "fragmento:1", datos: { texto: sentence } },
    ]),
    true,
  );
});

test("RAG does not turn commercial offer modes into a material-use recommendation", () => {
  const question = "Según una guía aprobada, ¿qué uso podría tener este material?";
  const fragments = [
    {
      id: "fragmento:91",
      datos: {
        texto: "Las modalidades disponibles para ofrecer materiales son venta, donación e intercambio.",
      },
    },
  ];
  assert.equal(isMaterialUseQuestion(question), true);
  assert.equal(hasExplicitMaterialUseEvidence(fragments), false);
  const reply = unsupportedMaterialUseReply(question, fragments);
  assert.match(reply.respuesta, /no encuentro un uso final específico/);
  assert.match(reply.respuesta, /no demuestran para qué sirve ni si es apto/);
  assert.deepEqual(reply.fuentes, ["fragmento:91"]);
  assert.equal(
    hasExplicitMaterialUseEvidence([
      { id: "fragmento:92", datos: { texto: "El cartón limpio puede reutilizarse para embalaje." } },
    ]),
    true,
  );
  assert.equal(unsupportedMaterialUseReply(question, [
    { id: "fragmento:92", datos: { texto: "El cartón limpio puede reutilizarse para embalaje." } },
  ]), null);
});

test("la política de publicación responde de forma directa y solo con evidencia textual", () => {
  const question =
    "Según la política de publicación de materiales, ¿qué significa que una empresa marque un material como aprovechable?";
  const exactSource = {
    id: "fragmento:71",
    categoria: "politica",
    datos: {
      texto:
        "Aprovechable expresa la declaración y finalidad de la publicación; no significa inspección, certificación o autorización de Nuevo Origen.",
    },
  };
  const reply = publishedMaterialDeclarationReply(question, [exactSource]);
  assert.ok(reply);
  assert.match(reply.respuesta, /declaración de la empresa/);
  assert.match(reply.respuesta, /no significa que Nuevo Origen haya inspeccionado/);
  assert.deepEqual(reply.fuentes, ["fragmento:71"]);
  assert.equal(
    publishedMaterialDeclarationReply(question, [
      {
        id: "fragmento:72",
        categoria: "guia",
        datos: { texto: "Las empresas pueden publicar materiales sobrantes." },
      },
    ]),
    null,
  );
});
