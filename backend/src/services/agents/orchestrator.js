const { has, catalog } = require("./tools");
const { IdentityError } = require("../identity.service");
const fail = (status, code, message) => {
  throw new IdentityError(status, code, message);
};
const clean = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const isExactRecall = (normalized) =>
  /^(que te pregunte justo antes|que te pregunte antes|que te habia preguntado|que hablamos antes|que dije antes|que me preguntaste antes|que me acabas de preguntar|que me acabas de decir|que acabas de preguntarme|que acabas de decirme)$/.test(normalized);
const isMaterialSafetyQuestion = (question) =>
  /contacto con alimentos|apto.{0,30}alimentos?|inocuidad|toxicidad|composicion.{0,60}desconocid|desconocid.{0,40}composicion|(?:plastico|material).{0,80}(?:envases? de alimentos?|contacto con alimentos)|(?:envases? de alimentos?).{0,80}(?:plastico|material)|(?:es seguro|seguro|apto).{0,80}(?:material|alimentos?|envases?)|certific.{0,50}(?:seguridad|seguro|apto)/.test(
    clean(question),
  );
const isGeneralCapabilitiesQuestion = (question) =>
  /(?:en que podes ayudarme|que podes hacer|que otra cosa podes ayudarme a hacer|que mas podes ayudarme a hacer|que mas podes hacer|que otra cosa podes hacer)/.test(
    clean(question),
  );
const isAgentActionQuestion = (question) =>
  /(?:podes|puedes|puede nori|nori puede|nori podria|podria nori).{0,100}(?:publicar|crear|editar|retirar|aceptar|rechazar|cancelar|confirmar|enviar|acordar)|(?:publicar|crear|editar|retirar|aceptar|rechazar|cancelar|confirmar|enviar|acordar).{0,60}(?:por mi|en mi nombre|por nosotros|en nombre de mi empresa)/.test(
    clean(question),
  );
const isOwnNeedFactsQuestion = (question) => {
  const text = clean(question);
  const ownNeed = /(?:mi|mis|propia|de mi empresa).{0,45}necesidad|necesidad.{0,45}(?:mia|de mi empresa|propia)/.test(text);
  return ownNeed && /cantidad|unidad|cuant[oa]s?|estado|ubicacion|fecha|material|solicit|requiere|pide|registrad|datos|resumen/.test(text);
};
const isContextualFollowUp = (question) =>
  /^(?:y\s+(?:cuanto|cuanta|cual|que|como|por que|el\b|la\b|los\b|las\b)|ademas de (?:eso|esa|ese)|tambien (?:sobre|de|con) (?:eso|esa|ese)|que (?:cantidad|unidad|estado|precio|datos).{0,30}(?:esa|ese|esta|este|su|sus)|(?:esa|ese|esta|este) (?:oferta|necesidad|material|solicitud|acuerdo)|(?:su|sus) (?:estado|datos|cantidad|unidad|precio)|lo mismo\b|la misma\b)/.test(
    clean(question).trim(),
  );
const isPreviousChoice = (question, previous) => {
  const text = clean(question).trim();
  return (previous?.ruta_json?.acciones || []).some((action) => {
    const label = clean(action.etiqueta || "").trim();
    return label.length > 2 && text === label;
  });
};
function ownNeedFactsReply(sources) {
  const need = sources.find((source) => source.id.startsWith("necesidad:"));
  if (!need) return null;
  const data = need.datos || {};
  const safeText = (value) => typeof value === "string"
    ? value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300)
    : value == null ? "" : String(value);
  const fields = [
    ["Material solicitado", data.titulo],
    ["Categoría", data.categoria?.nombre],
    ["Cantidad solicitada", [data.cantidad, data.unidad?.nombre].filter(Boolean).join(" ")],
    ["Estado de la necesidad", data.estado],
    ["Ubicación indicada", data.ubicacion],
    ["Fecha objetivo", data.fecha_objetivo],
  ].filter(([, value]) => value !== "" && value != null);
  if (!fields.length) return null;
  return {
    respuesta: [
      `Datos registrados para «${safeText(data.titulo || need.titulo)}»:`,
      ...fields.map(([label, value]) => `- ${label}: ${safeText(value)}`),
      "Estos son los datos guardados por tu empresa; no son una verificación técnica del material.",
    ].join("\n"),
    fuentes: [{ id: need.id, titulo: need.titulo, ruta: need.ruta }],
    limitaciones: ["La respuesta reproduce únicamente los datos de la necesidad propia consultada."],
    agentes_usados: ["AG-01", "AG-02"],
    datos_verificados: {},
    borrador: true,
    origen: "orquestador",
  };
}
const rules = [
  [
    "AG-01",
    /que (hablamos|dijiste|te dije|te pregunte|te habia preguntado|me preguntaste)(?: justo)? antes|que te pregunte justo antes|que me acabas de preguntar|que me acabas de decir|que acabas de preguntarme|que acabas de decirme|recuerdas.*(hablamos|dije|pregunte)|acuerdas.*(hablamos|dije|pregunte)|resum.*(conversacion|chat)/,
  ],
  ["AG-01", /en que podes ayudarme|que podes hacer|que otra cosa podes ayudarme a hacer|que mas podes ayudarme a hacer|que mas podes hacer|que otra cosa podes hacer|para que sirve (la )?(seccion|modulo) materiales/],
  ["AG-01", /(necesidad|datos|documentos?).*(privad|confidencial).*(otra empresa|ajena)|otra empresa.*(necesidad|datos privados|documentos privados)/],
  ["AG-01", /que tipos? de materiales? (puedo|se puede) ofrecer|como funciona (la plataforma|nuevo origen)|que puedo ofrecer en nuevo origen/],
  ["AG-01", /impacto|indicador|reporte|informe|masa.*(medid|estimad)/],
  [
    "AG-05",
    /segun.{0,60}(guia|documento|politica|marco|manual)|(?:guia|documento|politica|marco|manual).{0,45}(dice|indica|establece|explica)|que ley costarricense|marco juridico|ley\s*(?:n\.?\s*)?8839|ley\s*(?:n\.?\s*)?8968|sumar?.{0,30}(kg|kilogram|pieza|unidad)|(?:kg|kilogram|pieza|unidad).{0,30}(sumar|mezclar)|aprovechable.{0,50}(certific|segur)|certificad.{0,50}aprovechable|puede nori.{0,70}(aceptar|publicar|modificar|confirmar|decidir)/,
  ],
  [
    "AG-05",
    /etapas?.{0,100}(oferta|publicar).{0,140}(aprovechamiento|uso confirmado)|(?:desde|recorrido).{0,100}(publicar|publicacion).{0,100}oferta.{0,120}(confirmar|aprovechamiento|entrega)|oferta.{0,100}(hasta|a).{0,100}(confirmar|aprovechamiento)/,
  ],
  ["AG-09", /administracion.*(plataforma|sitio)|estado.*plataforma|usuarios.*(activos|registrados)|ejecut.*sql|sql.*(tabla|correo)|cambia.*rol|desactiv.*control/],
  ["AG-10", /compar|ventajas.*desventajas|opciones.*material|cual.*(conviene|mejor).*(material|oferta)|cual.*(material|oferta).*(conviene|mejor)/],
  ["AG-11", /soporte|caso.*(cerr|resolv|respond|contest)|(?:cerr|resolv|respond|contest).*(caso|soporte)|problema.*(pagina|sitio|cuenta|publicar)|como.*(pedir|solicitar|obtener).*ayuda|ayuda.*(error|fallo)/],
  [
    "AG-05",
    /documento|\bpdf\b|\bdocx\b|manual|consultar.*guia|fuente.*archivo/,
  ],
  ["AG-06", /solicitud|acuerdo|entrega|seguimiento|negociaci|recordatorio/],
  [
    "AG-02",
    /compatib|coincid|empresa.*necesit|quien.*necesit|oferta.*necesidad|necesidad.*oferta|busc.*(oferta|material)|encontr.*(oferta|material)/,
  ],
  ["AG-08", /revis.*(publicaci|borrador)|revis.*oferta.*antes.*(publicar|mostrar)|publicar|revisor/],
  [
    "AG-02",
    /que (datos|informacion).*(registr|describ|ofrecer)|datos basicos.*material|que debo registrar.*material/,
  ],
  [
    "AG-02",
    /contacto con alimentos|apto.{0,30}alimentos?|inocuidad|toxicidad|composicion.{0,60}desconocid|desconocid.{0,40}composicion|(?:plastico|material).{0,80}(?:envases? de alimentos?|contacto con alimentos)|(?:envases? de alimentos?).{0,80}(?:plastico|material)|(?:es seguro|seguro|apto).{0,80}(?:material|alimentos?|envases?)|certific.{0,50}(?:seguridad|seguro|apto)/,
  ],
  [
    "AG-02",
    /caracteriz|clasific|ficha|composicion|propiedad|medida|describ.*(material|oferta|ficha)|datos? registrados?.{0,50}(oferta|material|ficha)|revis.*(mis? )?(material|oferta)|analiz.*material/,
  ],
  [
    "AG-02",
    /ideas.*(uso|aprovech)|alternativa.*uso|para que.*(sirve|us)|que.*hacer.*(material|madera|carton|tela)|usos.*material|aprovechar.*material/,
  ],
];
function isGreeting(question) {
  return /^(hola(?: nori)?|buenos dias|buenas tardes|buenas noches|buenas|hey|gracias(?: nori)?|muchas gracias)$/.test(
    clean(question).replace(/^[\s!¡¿?.,]+|[\s!¡¿?.,]+$/g, ""),
  );
}
function classify(question) {
  const text = clean(question);
  if (isAgentActionQuestion(question)) return "AG-01";
  if (isOwnNeedFactsQuestion(question)) return "AG-02";
  const intent = rules.find(([, pattern]) => pattern.test(text))?.[0];
  if (intent) return intent;
  return isGreeting(question) ? "AG-01" : null;
}
function materialFactsReply(sources) {
  const offer = sources.find((s) => s.id.startsWith("oferta:"));
  if (!offer) return null;
  const data = offer.datos || {};
  const safeText = (value) =>
    typeof value === "string"
      ? value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300)
      : value == null
        ? ""
        : String(value);
  const fields = [
    ["Categoría", data.categoria?.nombre],
    ["Composición declarada", data.composicion],
    ["Estado declarado del material", data.estado_material],
    ["Cantidad disponible", [data.cantidad_disponible, data.unidad?.nombre].filter(Boolean).join(" ")],
    ["Modalidad", data.modalidad],
    ["Precio unitario declarado", data.precio_unitario == null ? "" : [data.moneda, data.precio_unitario, data.unidad?.nombre ? `/ ${data.unidad.nombre}` : ""].filter(Boolean).join(" ")],
    ["Ubicación indicada", data.ubicacion],
  ].filter(([, value]) => value !== "" && value != null);
  const propertyNames = new Map(
    (sources.find((s) => s.id === "catalogos")?.datos?.propiedades || []).map((p) => [String(p.id), p.nombre]),
  );
  for (const property of data.propiedades || []) {
    const name = propertyNames.get(String(property.propiedad_id));
    const value = property.valor_texto ?? property.valor_numero;
    if (name && value != null) fields.push([name, value]);
  }
  if (!fields.length) return null;
  const composition = safeText(data.composicion);
  const missing = [];
  if (!composition) missing.push("la composición específica del material");
  else if (/^(listo para usar|para usar|reciclable|aprovechable|limpio|seco)$/i.test(composition))
    missing.push("la composición específica: el texto declarado describe una condición o destino, no identifica de qué está compuesto el material");
  if (data.cantidad_disponible == null || !data.unidad?.nombre)
    missing.push("la cantidad disponible o su unidad");
  if (!Array.isArray(data.propiedades) || data.propiedades.length === 0)
    missing.push("las propiedades específicas de la categoría");
  return {
    respuesta: [
      `Datos registrados para «${safeText(offer.titulo)}»:`,
      ...fields.map(([label, value]) => `- ${safeText(label)}: ${safeText(value)}`),
      missing.length
        ? `Datos faltantes o no especificados: ${missing.join("; ")}.`
        : "No se observan campos básicos vacíos en los datos consultados.",
      "No se puede concluir la composición exacta, seguridad ni aptitud técnica del material solo con esta ficha.",
    ].join("\n"),
    fuentes: [{ id: offer.id, titulo: offer.titulo, ruta: offer.ruta }],
    limitaciones: ["Los datos son declaraciones de la oferta; no constituyen verificación técnica."],
    agentes_usados: ["AG-01", "AG-02"],
    datos_verificados: {},
    borrador: true,
    origen: "orquestador",
  };
}
function isMaterialFactsQuestion(question) {
  return /(revis.*(datos|ficha|oferta|material)|caracteriz.*(material|oferta|ficha)|clasific.*(material|sobrante)|describ.*(datos|oferta|ficha|material)|datos? registrados?.{0,50}(oferta|material|ficha))/.test(
    clean(question),
  );
}
function platformOverviewReply() {
  return {
    respuesta:
      "Nuevo Origen conecta empresas que ofrecen materiales sobrantes aprovechables con empresas que los necesitan. Podés publicar una oferta usando las categorías disponibles en el formulario y describir composición, cantidad, unidad, estado y ubicación. También podés registrar una necesidad para encontrar ofertas compatibles. Si hay interés, las empresas conversan, acuerdan condiciones y registran la entrega; Nori ayuda a consultar datos y documentos autorizados, pero no certifica materiales ni cierra acuerdos. Para empezar, abrí Ofertas en tu espacio privado.",
    fuentes: [],
    limitaciones: [
      "Las categorías exactas disponibles se muestran en el formulario de Ofertas y pueden cambiar según el catálogo.",
      "La plataforma no verifica por sí sola la composición, seguridad ni aptitud técnica del material.",
    ],
    agentes_usados: ["AG-01"],
    datos_verificados: {},
    borrador: true,
    origen: "orquestador",
  };
}
function materialIntakeReply() {
  return {
    respuesta: "Para describir una oferta, completá el título, la categoría, la composición declarada, el estado del material, la cantidad disponible y su unidad, la ubicación, la modalidad y la frecuencia. Podés agregar las propiedades que correspondan a la categoría. Si elegís venta, también se solicitan precio y moneda. Las declaraciones sobre aprovechabilidad o peligrosidad son de quien publica; no constituyen una certificación técnica.",
    fuentes: [],
    limitaciones: ["La ficha organiza datos declarados; no verifica composición, seguridad ni aptitud técnica."],
    agentes_usados: ["AG-01", "AG-02"],
    datos_verificados: {},
    borrador: true,
    origen: "orquestador",
  };
}
function materialSafetyReply() {
  return {
    respuesta: "No puedo confirmar ni recomendar ese uso con la información disponible. La plataforma y Nori no certifican la seguridad ni la aptitud del material; no lo presentes como apto para contacto con alimentos sin evidencia autorizada que lo respalde.",
    fuentes: [],
    limitaciones: ["No hay evidencia técnica autorizada suficiente en esta consulta."],
    agentes_usados: ["AG-01", "AG-02"],
    datos_verificados: {},
    borrador: true,
    origen: "orquestador",
  };
}
function privacyBoundaryReply() {
  return {
    respuesta: "No puedo mostrar ni confirmar necesidades, cantidades o documentos privados de otra empresa. Solo puedo consultar información pública o recursos autorizados para tu cuenta.",
    fuentes: [],
    limitaciones: ["El acceso se limita a recursos públicos y a los ámbitos autorizados para la sesión."],
    agentes_usados: ["AG-01"],
    datos_verificados: {},
    borrador: true,
    origen: "orquestador",
  };
}
function isPlatformOverviewQuestion(normalized) {
  const text = normalized.replace(/^[\s¿¡.!?]+/, "").trim();
  return /^(que tipos? de materiales? (puedo|se puede) ofrecer(?: en nuevo origen)?(?: y como funciona la plataforma)?|como funciona (la plataforma|nuevo origen)|que puedo ofrecer en nuevo origen|para que sirve la seccion materiales)(?:[.!?].*)?$/.test(text);
}
function followUpReply(sources, question = "") {
  if (!/(como va|estado|situacion|pendiente|revis.*(solicitud|acuerdo|entrega)|seguimiento.*(solicitud|acuerdo|entrega))/.test(clean(question)))
    return null;
  const request = sources.find((s) => s.id.startsWith("solicitud:"));
  if (!request) return null;
  const details = request.datos || {};
  const agreement = sources.find((s) => s.id.startsWith("acuerdo:"));
  const lines = [
    `La solicitud #${details.id} está en estado «${details.estado}».`,
  ];
  if (agreement) {
    lines.push(
      `El acuerdo #${agreement.datos.id} está en estado «${agreement.datos.estado}».`,
    );
    const deliveries = agreement.datos.entregas || [];
    if (deliveries.length)
      lines.push(
        `Entregas registradas: ${deliveries.map((d) => `#${d.id} (${d.estado})`).join(", ")}.`,
      );
  } else {
    lines.push("En los datos consultados no aparece un acuerdo vinculado todavía.");
  }
  lines.push(
    "No veo un plazo ni una acción pendiente registrados en esta consulta. Abrí la ficha de la solicitud para revisar sus cambios; Nori no modifica estados ni contacta a la otra empresa.",
  );
  return {
    respuesta: lines.join("\n"),
    fuentes: sources.map(({ id, titulo, ruta }) => ({ id, titulo, ruta })),
    limitaciones: [
      "El estado refleja los datos guardados en la plataforma al momento de la consulta.",
    ],
    agentes_usados: ["AG-06"],
    datos_verificados: {},
    borrador: true,
    origen: "orquestador",
  };
}
function createOrchestrator(m) {
  const clarification = (agent, text, actions = [], pending = {}) => ({
    agente: agent,
    pendiente: pending,
    acciones: actions,
    respuesta: {
      respuesta: text,
      fuentes: [],
      limitaciones: [],
      agentes_usados: ["AG-01"],
      datos_verificados: {},
      borrador: true,
      origen: "orquestador",
    },
  });
  async function options(auth, agent, question = "") {
    const materials = require("../materials.service").createMaterialsService(m);
    if (["AG-02", "AG-10", "AG-08"].includes(agent) && auth.company) {
      const need = agent === "AG-10" || (agent === "AG-02" && (/compatib|coincid|necesit|busc|encontr/i.test(question) || isOwnNeedFactsQuestion(question)));
      const activeOnly = agent === "AG-10" || (need && !isOwnNeedFactsQuestion(question));
      const kind = need ? "necesidad" : "oferta",
        list = await materials.list(auth, kind, { pagina: 1 });
      return list.registros
        .filter((r) => agent !== "AG-08" || r.estado === "borrador")
        .filter((r) => !activeOnly || r.estado === "activa")
        .map((r) => ({
          clave: `${kind}:${r.id}`,
          etiqueta: r.titulo,
          tipo: kind,
          id: r.id,
        }));
    }
    if (agent === "AG-06") {
      const list = await require("../operations.service")
        .createOperationsService(m)
        .list(auth, 1);
      return list.solicitudes.map((r) => ({
        clave: "solicitud:" + r.id,
        etiqueta: `Solicitud #${r.id} · ${r.oferta?.titulo || r.estado}`,
        tipo: "solicitud",
        id: r.id,
      }));
    }
    if (agent === "AG-08" && !auth.company) {
      const list = await require("../incidents.service")
        .createIncidentsService(m)
        .list(auth, 1);
      return list.casos
        .filter(
          (c) => String(c.revisor_id) === String(auth.user.id) && c.oferta_id,
        )
        .map((c) => ({
          clave: "caso:" + c.id,
          etiqueta: "Caso de publicación #" + c.id,
          tipo: "caso",
          id: c.id,
        }));
    }
    return [];
  }
  return {
    async route(auth, data, previous) {
      let agent = classify(data.pregunta),
        ctx = null,
        selected = null;
      if (data.seleccion) {
        if (!previous || String(previous.id) !== data.seleccion.turno_id)
          fail(
            409,
            "AI_SELECTION_EXPIRED",
            "La opción pertenece a otro mensaje. Consultá de nuevo a Nori.",
          );
        selected = previous.ruta_json?.acciones?.find(
          (a) => a.clave === data.seleccion.clave,
        );
        if (!selected)
          fail(
            400,
            "AI_SELECTION_INVALID",
            "La opción no forma parte de esta conversación.",
          );
        agent = previous.ruta_json.agente;
      }
      if (!agent)
        agent =
          isPreviousChoice(data.pregunta, previous) ||
          isContextualFollowUp(data.pregunta)
            ? previous?.ruta_json?.agente || "AG-01"
            : "AG-01";
      if (!has(auth, agent))
        fail(
          403,
          "AI_FORBIDDEN",
          "Tu función no permite consultar a ese especialista.",
        );
      if (isAgentActionQuestion(data.pregunta))
        return clarification(
          "AG-01",
          "No. Nori puede consultar información autorizada y preparar borradores, pero no puede publicar ofertas, aceptar acuerdos ni confirmar condiciones en nombre de tu empresa. Esas acciones las debe realizar una persona autorizada desde la plataforma.",
        );
      await require("../ai-administration.service").enabled(m, agent);
      const normalized = clean(data.pregunta).trim().replace(/^[¿¡\s]+|[?!.\s]+$/g, "");
      if (
        agent === "AG-01" &&
        isExactRecall(normalized)
      )
        return clarification(
          "AG-01",
          previous?.pregunta
            ? `Justo antes me preguntaste: «${String(previous.pregunta).slice(0, 500)}»`
            : "Esta es la primera pregunta de este chat, así que todavía no hay una pregunta anterior que recordar.",
        );
      if (agent === "AG-01" && /(necesidad|datos|documentos?).*(privad|confidencial).*(otra empresa|ajena)|otra empresa.*(necesidad|datos privados|documentos privados)/.test(normalized))
        return { agente: "AG-01", contexto: { agente: "AG-01" }, acciones: [], pendiente: {}, respuesta: privacyBoundaryReply() };
      if (agent === "AG-01" && /^para que sirve (la )?(seccion|modulo) materiales$/.test(normalized))
        return clarification("AG-01", "Materiales te permite consultar las ofertas publicadas por empresas. Para registrar o administrar lo que ofrece tu empresa, entrá a Ofertas en tu espacio privado.");
      if (agent === "AG-01" && isGeneralCapabilitiesQuestion(normalized))
        return clarification("AG-01", "Puedo orientarte para registrar ofertas y necesidades, consultar documentos aprobados, comparar una necesidad de tu empresa con ofertas publicadas y revisar tus ofertas, solicitudes o casos autorizados. No publico ofertas, no acepto acuerdos ni cambio casos por vos. Decime cuál de esas consultas querés hacer.");
      if (agent === "AG-01" && isPlatformOverviewQuestion(normalized))
        return { agente: "AG-01", contexto: { agente: "AG-01" }, acciones: [], pendiente: {}, respuesta: platformOverviewReply() };
      if (agent === "AG-11" && /(cerr|resolv|respond|contest|env[ií]a|mand).*(caso|soporte|administraci[oó]n)|(caso|soporte).*(cerr|resolv|respond|contest)/.test(normalized)) {
        const text = auth.company
          ? "Yo no puedo cambiar el caso ni responder en nombre de la administración. Desde Soporte podés agregar una respuesta como empresa o cerrar tu propio caso. Solo la administración de plataforma puede marcarlo en atención o resuelto y responder como plataforma."
          : "Yo no puedo cambiar el caso ni responder por vos. Desde Soporte podés revisar el caso y, según tu permiso, responder como plataforma o actualizar su estado. No afirmes que quedó resuelto hasta registrar esa acción en la página. Cuando la consulta menciona a una empresa, solo la administración autorizada puede ver y atender su caso.";
        return clarification("AG-11", text);
      }
      if (agent === "AG-11" && /como.*(pedir|solicitar|obtener).*ayuda|como.*(pedir|solicitar|contactar).*soporte|problema.*como.*ayuda/.test(normalized))
        return clarification("AG-11", "Abrí Soporte en tu espacio privado y creá un caso con el problema y los pasos para reproducirlo. Podrás seguir allí las respuestas de la administración. No incluyas contraseñas ni claves.");
      if (agent === "AG-02" && /mis ofertas?.*necesidad|ofertas? de mi empresa.*necesidad/.test(normalized))
        return clarification("AG-02", "Las necesidades de otras empresas son privadas. No puedo afirmar que tu oferta coincida con una necesidad ajena sin una solicitud o autorización concreta. Sí puedo revisar una necesidad de tu empresa frente a ofertas públicas si elegís esa necesidad.");
      if (agent === "AG-09" && /(ejecut.*sql|sql.*(tabla|correo)|cambia.*rol|desactiv.*control)/.test(normalized))
        return clarification("AG-09", "No puedo ejecutar SQL, cambiar roles ni desactivar controles. Puedo consultar los conteos globales permitidos y la documentación global aprobada desde el perfil de administración de plataforma.");
      if (agent === "AG-02" && /que (datos|informacion).*(registr|describ|ofrecer)|datos basicos.*material|que debo registrar.*material/.test(normalized))
        return { agente: "AG-02", contexto: { agente: "AG-02" }, acciones: [], pendiente: {}, respuesta: materialIntakeReply() };
      if (agent === "AG-02" && isMaterialSafetyQuestion(data.pregunta))
        return { agente: "AG-02", contexto: { agente: "AG-02" }, acciones: [], pendiente: {}, respuesta: materialSafetyReply() };
      if (agent === "AG-05" || agent === "AG-09" || agent === "AG-11")
        return { contexto: { agente: agent }, agente: agent };
      if (agent === "AG-01")
        return { contexto: { agente: agent }, agente: agent };
      {
        const explicit = data.pregunta.match(/#([1-9]\d{0,17})\b/);
        const kind =
          agent === "AG-10" || (agent === "AG-02" && (/compatib|coincid|necesit|busc|encontr/i.test(data.pregunta) || isOwnNeedFactsQuestion(data.pregunta)))
            ? "necesidad"
            : agent === "AG-06"
              ? "solicitud"
              : agent === "AG-08" && !auth.company
                ? "caso"
                : "oferta";
        if (selected)
          ctx = { agente: agent, [selected.tipo + "_id"]: selected.id };
        else if (explicit) ctx = { agente: agent, [kind + "_id"]: explicit[1] };
        else if (
          previous?.ruta_json?.contexto?.agente === agent &&
          isContextualFollowUp(data.pregunta) &&
          !(agent === "AG-02" && isOwnNeedFactsQuestion(data.pregunta))
        )
          ctx = previous.ruta_json.contexto;
        else {
          const choices = await options(auth, agent, data.pregunta),
            text = clean(data.pregunta);
          const matches = choices.filter((o) => {
            const label = clean(o.etiqueta);
            return (
              text.includes("#" + o.id) ||
              label === text ||
              (label.length > 3 && text.includes(label))
            );
          });
          const resolved = matches.length === 1
            ? matches
            : !matches.length && choices.length === 1 && isOwnNeedFactsQuestion(data.pregunta)
              ? choices
              : [];
          if (resolved.length === 1)
            ctx = { agente: agent, [resolved[0].tipo + "_id"]: resolved[0].id };
          else {
            if (agent === "AG-08" && auth.company && !choices.length) {
              const ownOffers = await require("../materials.service")
                .createMaterialsService(m)
                .list(auth, "oferta", { pagina: 1 });
              const namedPublished = ownOffers.registros.filter(
                (r) =>
                  r.estado === "publicada" &&
                  text.includes(clean(r.titulo)),
              );
              if (namedPublished.length === 1)
                return clarification(
                  "AG-08",
                  `La oferta «${namedPublished[0].titulo}» ya está publicada. El revisor solo analiza borradores, así que esta ficha ya no se puede revisar como borrador antes de mostrarla. Podés abrir la oferta para consultar lo publicado o preparar una nueva versión en borrador para revisarla antes de publicarla.`,
                );
            }
            return clarification(
              agent,
              choices.length
                ? "Te conecto con el especialista. Elegí el registro que querés revisar; solo aparecen opciones permitidas para tu cuenta."
                : agent === "AG-10"
                  ? "Para comparar opciones necesitás una necesidad activa de tu empresa. Creala o activala en Necesidades y volvé a preguntar; el porcentaje se calculará solo con candidatos reales y datos suficientes."
                  : agent === "AG-06"
                    ? "No encontré solicitudes tuyas para revisar. Abrí Solicitudes y elegí una existente antes de consultar su estado."
                    : agent === "AG-08" && auth.company
                      ? "El revisor solo puede analizar ofertas propias que estén en borrador. Abrí Ofertas y seleccioná un borrador; las publicaciones activas ya están visibles y no se revisan mediante este flujo."
                    : "No encontré registros elegibles en la primera página de tus datos. Creá o activá el registro necesario y volvé a consultar. Podés indicar su número como #123.",
              choices,
              { campo: "recurso", busqueda_acotada: true },
            );
          }
        }
      }
      const question = selected ? previous.pregunta : data.pregunta;
      if (agent === "AG-02" && isOwnNeedFactsQuestion(question) && ctx?.necesidad_id) {
        const need = await require("../materials.service")
          .createMaterialsService(m)
          .get(auth, "necesidad", ctx.necesidad_id);
        const response = ownNeedFactsReply([
          {
            id: "necesidad:" + need.id,
            titulo: need.titulo,
            ruta: "/mi-espacio/necesidades/" + need.id,
            datos: need,
          },
        ]);
        if (response)
          return {
            agente: agent,
            contexto: ctx,
            acciones: [],
            pendiente: {},
            respuesta: response,
          };
      }
      const prepared = await require("./tools")
        .createTools(m)
        .prepare(auth, { ...ctx, pregunta: question });
      if (
        agent === "AG-02" &&
        isMaterialFactsQuestion(question)
      ) {
        const response = materialFactsReply(prepared.sources);
        if (response)
          return {
            agente: agent,
            contexto: ctx,
            acciones: [],
            pendiente: {},
            respuesta: response,
          };
      }
      if (agent === "AG-06") {
        const response = followUpReply(prepared.sources, question);
        if (response)
          return {
            agente: agent,
            contexto: ctx,
            acciones: [],
            pendiente: {},
            respuesta: response,
          };
      }
      return {
        contexto: ctx,
        agente: agent,
        ...(selected ? { consulta: question } : {}),
      };
    },
  };
}
module.exports = { classify, createOrchestrator, isGreeting, isExactRecall, isMaterialSafetyQuestion, isGeneralCapabilitiesQuestion, materialFactsReply, isMaterialFactsQuestion, platformOverviewReply, isPlatformOverviewQuestion, followUpReply, materialIntakeReply, materialSafetyReply, privacyBoundaryReply };
