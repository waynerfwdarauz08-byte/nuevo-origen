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
const rules = [
  ["AG-07", /impacto|indicador|reporte|informe|masa.*(medid|estimad)/],
  [
    "AG-05",
    /documento|\bpdf\b|\bdocx\b|manual|consultar.*guia|fuente.*archivo/,
  ],
  ["AG-06", /solicitud|acuerdo|entrega|seguimiento|negociaci|recordatorio/],
  [
    "AG-03",
    /compatib|coincid|empresa.*necesit|quien.*necesit|busc.*(oferta|material)|encontr.*(oferta|material)/,
  ],
  ["AG-08", /revis.*(publicaci|oferta|borrador)|publicar|revisor/],
  [
    "AG-02",
    /caracteriz|clasific|ficha|composicion|propiedad|medida|describ.*material/,
  ],
  [
    "AG-04",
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
  async function options(auth, agent) {
    const materials = require("../materials.service").createMaterialsService(m);
    if (["AG-02", "AG-03", "AG-04", "AG-08"].includes(agent) && auth.company) {
      const kind = agent === "AG-03" ? "necesidad" : "oferta",
        list = await materials.list(auth, kind, { pagina: 1 });
      return list.registros
        .filter((r) => agent !== "AG-08" || r.estado === "borrador")
        .filter((r) => agent !== "AG-03" || r.estado === "activa")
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
      if (agent === "AG-05")
        return { contexto: { agente: agent }, agente: agent };
      if (agent === "AG-01")
        return { contexto: { agente: agent }, agente: agent };
      if (agent === "AG-07") {
        const dates = data.pregunta.match(/\d{4}-\d{2}-\d{2}/g);
        if (dates?.length === 2)
          ctx = { agente: agent, desde: dates[0], hasta: dates[1] };
        else if (previous?.ruta_json?.contexto?.agente === agent)
          ctx = previous.ruta_json.contexto;
        if (!ctx)
          return clarification(
            agent,
            "Te conecto con el especialista en impacto. ¿Qué periodo querés revisar? Escribí las dos fechas, por ejemplo: 2026-11-01 a 2026-11-30.",
            [],
            { campo: "periodo" },
          );
      } else {
        const explicit = data.pregunta.match(/#([1-9]\d{0,17})\b/);
        const kind =
          agent === "AG-03"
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
          const choices = await options(auth, agent),
            text = clean(data.pregunta);
          const matches = choices.filter(
            (o) => text.includes("#" + o.id) || clean(o.etiqueta) === text,
          );
          if (matches.length === 1)
            ctx = { agente: agent, [matches[0].tipo + "_id"]: matches[0].id };
          else
            return clarification(
              agent,
              choices.length
                ? "Te conecto con el especialista. Elegí el registro que querés revisar; solo aparecen opciones permitidas para tu cuenta."
                : "No encontré registros elegibles en la primera página de tus datos. Creá o activá el registro necesario y volvé a consultar. Podés indicar su número como #123.",
              choices,
              { campo: "recurso", busqueda_acotada: true },
            );
        }
      }
      const question = selected ? previous.pregunta : data.pregunta;
      await require("./tools")
        .createTools(m)
        .prepare(auth, { ...ctx, pregunta: question });
      return {
        contexto: ctx,
        agente: agent,
        ...(selected ? { consulta: question } : {}),
      };
    },
  };
}
module.exports = { classify, createOrchestrator, isGreeting };
