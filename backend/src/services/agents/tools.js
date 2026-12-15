const { IdentityError } = require("../identity.service");
const fail = (status, code, message) => {
  throw new IdentityError(status, code, message);
};
const names = {
  "AG-01": "Nori · Orquestador",
  "AG-02": "Materiales: ficha, compatibilidad y aprovechamiento",
  "AG-05": "Asistente documental RAG",
  "AG-06": "Seguimiento de acuerdos",
  "AG-08": "Revisor de publicaciones",
  "AG-09": "Administración de plataforma",
  "AG-10": "Comparación de materiales",
  "AG-11": "Soporte de la plataforma",
};
const permissions = {
  "AG-01": ["ag01.usar"],
  "AG-02": ["ag02.usar"],
  "AG-05": ["ag05.usar"],
  "AG-06": ["ag06.usar"],
  "AG-08": ["ag08.borrador", "ag08.caso"],
  "AG-09": ["ag09.global"],
  "AG-10": ["ag10.usar"],
  "AG-11": ["ag11.usar"],
};
const has = (auth, code) =>
  permissions[code]?.some((p) => auth.permissions.includes(p));
const catalog = (auth) =>
  Object.keys(permissions)
    .filter((code) => has(auth, code))
    .map((codigo) => ({
      codigo,
      nombre: names[codigo],
      disponible: true,
      motivo: ["AG-02", "AG-05", "AG-09"].includes(codigo)
        ? "Requiere modelo local preparado y documentos vigentes autorizados."
        : null,
    }));
function createTools(m) {
  const materials = require("../materials.service").createMaterialsService(m),
    operations = require("../operations.service").createOperationsService(m);
  const source = (id, titulo, ruta, datos) => ({ id, titulo, ruta, datos });
  async function prepare(auth, input, { embeddingCache } = {}) {
    if (!has(auth, input.agente))
      fail(403, "AI_FORBIDDEN", "Tu función no permite usar este agente.");
    let selected = input.agente;
    if (selected === "AG-01") {
      selected = require("./ag01.service")(input);
      if (!has(auth, selected))
        fail(
          403,
          "AI_FORBIDDEN",
          "Tu función no permite consultar el contexto solicitado.",
        );
    }
    await require("../ai-administration.service").enabled(m, selected);
    const permittedFields = {
      "AG-01": [],
      "AG-02": ["oferta_id", "necesidad_id"],
      "AG-05": [],
      "AG-06": ["solicitud_id"],
      "AG-08": ["oferta_id", "caso_id"],
      "AG-09": [],
      "AG-10": ["necesidad_id"],
      "AG-11": ["caso_id"],
    }[selected];
    for (const field of [
      "oferta_id",
      "necesidad_id",
      "solicitud_id",
      "caso_id",
      "desde",
      "hasta",
    ])
      if (input[field] && !permittedFields.includes(field))
        fail(
          400,
          "AI_CONTEXT_INVALID",
          "Combinación de campos no permitida para este agente.",
        );
    if (selected === "AG-02" && Boolean(input.oferta_id) === Boolean(input.necesidad_id))
      fail(400, "AI_CONTEXT_REQUIRED", "Elegí una oferta o una necesidad propia, solo una.");
    let sources = [],
      extra = {};
    const question = input.pregunta.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const privacyPolicyQuery =
      selected === "AG-05" &&
      /politica.{0,35}privacidad|privacidad.{0,35}politica/.test(question);
    const lifecycleQuery =
      selected === "AG-05" &&
      /etapas?.{0,100}(oferta|publicar).{0,140}(aprovechamiento|uso confirmado)|(?:desde|recorrido).{0,100}(publicar|publicacion).{0,100}oferta.{0,120}(confirmar|aprovechamiento|entrega)|oferta.{0,100}(hasta|a).{0,100}(confirmar|aprovechamiento)/.test(question);
    const useGuides = selected === "AG-02" && Boolean(input.oferta_id) && /ideas.*(uso|aprovech)|alternativa.*uso|para que.*(sirve|us)|que.*hacer.*(material|madera|carton|tela)|usos.*material|aprovechar.*material|verificaciones.*aprovechar/.test(question);
    let privacyPolicyMissing = false,
      privacyPolicyReply = null;
    if (["AG-05"].includes(selected) || useGuides) {
      const documents = require("../documents.service").createDocumentsService(
        m,
      );
      const focus = privacyPolicyQuery
        ? "privacidad"
        : lifecycleQuery
          ? "__guia_global__"
          : undefined;
      sources = await documents.retrieve(
        auth,
        input.pregunta,
        useGuides || lifecycleQuery
          ? "guia"
          : privacyPolicyQuery
            ? "politica"
            : undefined,
        embeddingCache,
        focus,
      );
      if (privacyPolicyQuery && !sources.some((s) => s.id.startsWith("fragmento:"))) {
        const policy = await m.Politica.findOne({
          where: { tipo: "privacidad", vigente: true, estado: "publicada" },
          order: [["id", "DESC"]],
        });
        privacyPolicyReply = require("./technical-claims").publishedPrivacyPolicyReply(policy);
        if (privacyPolicyReply?.source) sources = [privacyPolicyReply.source];
      }
      privacyPolicyMissing =
        privacyPolicyQuery &&
        !privacyPolicyReply &&
        !sources.some((s) => s.id.startsWith("fragmento:"));
      if (useGuides) {
        if (!input.oferta_id)
          fail(400, "AI_CONTEXT_REQUIRED", "Seleccioná una oferta propia.");
        const own = await require("./ag02.service")(
          m,
          { materials, operations, source },
          auth,
          input,
        );
        sources = [...own.sources, ...sources];
      }
      extra = {
        recuperacion: {
          local: true,
          modelo: require("./embeddings").MODEL,
          fragmentos: sources.filter((s) => s.id.startsWith("fragmento:"))
            .length,
          alcance:
            "Solo documentos vigentes autorizados; coincidencia semántica no garantiza evidencia suficiente.",
        },
      };
    }
    if (selected === "AG-01")
      sources = [
        source(
          "capacidades",
          "Capacidades de tu sesión",
          "/mi-espacio/ia",
          catalog(auth),
        ),
      ];
    if (selected === "AG-02" && input.necesidad_id) {
      ({ sources, extra } = await require("./ag03.service")(
        m,
        { materials, operations, source },
        auth,
        input,
      ));
    }
    if (selected === "AG-02" && input.oferta_id && !useGuides) {
      ({ sources, extra } = await require("./ag02.service")(
        m,
        { materials, operations, source },
        auth,
        input,
      ));
    }
    if (selected === "AG-06") {
      ({ sources, extra } = await require("./ag06.service")(
        m,
        { materials, operations, source },
        auth,
        input,
      ));
    }
    if (selected === "AG-08") {
      ({ sources, extra } = await require("./ag08.service")(
        m,
        { materials, operations, source },
        auth,
        input,
      ));
    }
    if (selected === "AG-09")
      ({ sources, extra } = await require("./ag09.service")(
        m, { source }, auth, input, embeddingCache,
      ));
    if (selected === "AG-10")
      ({ sources, extra } = await require("./ag10.service")(
        m, { materials, operations, source }, auth, input,
      ));
    if (selected === "AG-11")
      ({ sources, extra } = await require("./ag11.service")(
        m, { source }, auth, input,
      ));
    return {
      selected,
      sources,
      extra,
      privacyPolicyMissing,
      privacyPolicyReply,
      lifecycleQuery,
    };
  }
  return { prepare };
}
module.exports = { createTools, catalog, has };
