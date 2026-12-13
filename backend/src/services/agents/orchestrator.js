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
const rules = [
  [
    "AG-01",
    /que (hablamos|dijiste|te dije|te pregunte|te habia preguntado|me preguntaste)(?: justo)? antes|que te pregunte justo antes|que me acabas de preguntar|que me acabas de decir|que acabas de preguntarme|que acabas de decirme|recuerdas.*(hablamos|dije|pregunte)|acuerdas.*(hablamos|dije|pregunte)|resum.*(conversacion|chat)/,
  ],
  ["AG-01", /en que podes ayudarme|que podes hacer|para que sirve (la )?(seccion|modulo) materiales/],
  ["AG-01", /que tipos? de materiales? (puedo|se puede) ofrecer|como funciona (la plataforma|nuevo origen)|que puedo ofrecer en nuevo origen/],
  ["AG-01", /impacto|indicador|reporte|informe|masa.*(medid|estimad)/],
  ["AG-09", /administracion.*(plataforma|sitio)|estado.*plataforma|usuarios.*(activos|registrados)/],
  ["AG-10", /compar|ventajas.*desventajas|opciones.*material|cual.*(conviene|mejor).*(material|oferta)|cual.*(material|oferta).*(conviene|mejor)/],
  ["AG-11", /soporte|problema.*(pagina|sitio|cuenta|publicar)|como.*(pedir|solicitar|obtener).*ayuda|ayuda.*(error|fallo)/],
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
    /caracteriz|clasific|ficha|composicion|propiedad|medida|describ.*material|revis.*(mis? )?(material|oferta)|analiz.*material/,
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
  return {
    respuesta: [
      `Datos registrados para «${safeText(offer.titulo)}»:`,
      ...fields.map(([label, value]) => `- ${safeText(label)}: ${safeText(value)}`),
      `Datos que faltan: ${(data.propiedades || []).length ? "la ficha no registra otras propiedades fuera de las enumeradas" : "no hay propiedades adicionales registradas en la ficha"}.`,
      "Estos datos corresponden a lo declarado en la ficha; no son una certificación técnica.",
    ].join("\n"),
    fuentes: [{ id: offer.id, titulo: offer.titulo, ruta: offer.ruta }],
    limitaciones: ["La ficha no verifica por sí sola la composición, seguridad ni aptitud del material."],
    agentes_usados: ["AG-01", "AG-02"],
    datos_verificados: {},
    borrador: true,
    origen: "orquestador",
  };
}
function isMaterialFactsQuestion(question) {
  return /(revis.*(datos|ficha|oferta|material)|caracteriz.*(material|oferta|ficha)|clasific.*(material|sobrante))/.test(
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
function isPlatformOverviewQuestion(normalized) {
  return /^(que tipos? de materiales? (puedo|se puede) ofrecer(?: en nuevo origen)?(?: y como funciona la plataforma)?|como funciona (la plataforma|nuevo origen)|que puedo ofrecer en nuevo origen)$/.test(
    normalized,
  );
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
      const need = agent === "AG-10" || (agent === "AG-02" && /compatib|coincid|necesit|busc|encontr/i.test(question));
      const kind = need ? "necesidad" : "oferta",
        list = await materials.list(auth, kind, { pagina: 1 });
      return list.registros
        .filter((r) => agent !== "AG-08" || r.estado === "borrador")
        .filter((r) => !need || r.estado === "activa")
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
      if (!agent) agent = previous?.ruta_json?.agente || "AG-01";
      if (!has(auth, agent))
        fail(
          403,
          "AI_FORBIDDEN",
          "Tu función no permite consultar a ese especialista.",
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
      if (agent === "AG-01" && /^para que sirve (la )?(seccion|modulo) materiales$/.test(normalized))
        return clarification("AG-01", "Materiales te permite consultar las ofertas publicadas por empresas. Para registrar o administrar lo que ofrece tu empresa, entrá a Ofertas en tu espacio privado.");
      if (agent === "AG-01" && /^(que podes hacer|en que podes ayudarme|en que podes ayudarme con los materiales de mi empresa)$/.test(normalized))
        return clarification("AG-01", "Soy Nori. Puedo orientarte sobre fichas y ofertas de materiales, buscar coincidencias con necesidades, comparar opciones, consultar documentos aprobados y ayudarte a seguir solicitudes o pedir soporte. Para revisar datos concretos te pediré seleccionar un registro de tu empresa; si no hay evidencia, te lo diré.");
      if (agent === "AG-01" && isPlatformOverviewQuestion(normalized))
        return { agente: "AG-01", contexto: { agente: "AG-01" }, acciones: [], pendiente: {}, respuesta: platformOverviewReply() };
      if (agent === "AG-11" && /como.*(pedir|solicitar|obtener).*ayuda|como.*(pedir|solicitar|contactar).*soporte|problema.*como.*ayuda/.test(normalized))
        return clarification("AG-11", "Abrí Soporte en tu espacio privado y creá un caso con el problema y los pasos para reproducirlo. Podrás seguir allí las respuestas de la administración. No incluyas contraseñas ni claves.");
      if (agent === "AG-02" && /mis ofertas?.*necesidad|ofertas? de mi empresa.*necesidad/.test(normalized))
        return clarification("AG-02", "Las necesidades de otras empresas son privadas. No puedo afirmar que tu oferta coincida con una necesidad ajena sin una solicitud o autorización concreta. Sí puedo revisar una necesidad de tu empresa frente a ofertas públicas si elegís esa necesidad.");
      if (agent === "AG-05" || agent === "AG-09" || agent === "AG-11")
        return { contexto: { agente: agent }, agente: agent };
      if (agent === "AG-01")
        return { contexto: { agente: agent }, agente: agent };
      {
        const explicit = data.pregunta.match(/#([1-9]\d{0,17})\b/);
        const kind =
          agent === "AG-10" || (agent === "AG-02" && /compatib|coincid|necesit|busc|encontr/i.test(data.pregunta))
            ? "necesidad"
            : agent === "AG-06"
              ? "solicitud"
              : agent === "AG-08" && !auth.company
                ? "caso"
                : "oferta";
        if (selected)
          ctx = { agente: agent, [selected.tipo + "_id"]: selected.id };
        else if (explicit) ctx = { agente: agent, [kind + "_id"]: explicit[1] };
        else if (previous?.ruta_json?.contexto?.agente === agent)
          ctx = previous.ruta_json.contexto;
        else {
          const choices = await options(auth, agent, data.pregunta),
            text = clean(data.pregunta);
          const matches = choices.filter(
            (o) => text.includes("#" + o.id) || clean(o.etiqueta) === text,
          );
          if (matches.length === 1)
            ctx = { agente: agent, [matches[0].tipo + "_id"]: matches[0].id };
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
module.exports = { classify, createOrchestrator, isGreeting, isExactRecall, materialFactsReply, isMaterialFactsQuestion, platformOverviewReply, isPlatformOverviewQuestion, followUpReply };
