const { test } = require("node:test");
const assert = require("node:assert/strict");
const { classify, createOrchestrator, isExactRecall, isMaterialSafetyQuestion, isGeneralCapabilitiesQuestion, materialFactsReply, isMaterialFactsQuestion, platformOverviewReply, isPlatformOverviewQuestion, followUpReply } = require("../src/services/agents/orchestrator");

function routeFixture({ platform = false } = {}) {
  const orchestrator = createOrchestrator({
    ConfiguracionIA: { findByPk: async () => ({ agentes_activos: ["AG-01", "AG-02", "AG-05", "AG-09", "AG-11"] }) },
  });
  const auth = { permissions: ["ag01.usar", "ag02.usar", "ag05.usar", "ag11.usar", ...(platform ? ["ag09.global"] : [])], company: platform ? null : { id: "1" }, user: { id: "1" } };
  return (question, previous = null) => orchestrator.route(auth, { pregunta: question }, previous);
}

test("generic material intake questions get form guidance without requiring an offer", async () => {
  const question = "Tengo sobrantes de cartón. ¿Qué datos básicos necesito registrar antes de ofrecerlos?";
  assert.equal(classify(question), "AG-02");
  const plan = await routeFixture()(question);
  assert.equal(plan.respuesta.origen, "orquestador");
  assert.match(plan.respuesta.respuesta, /título, la categoría.*composición declarada/);
  assert.match(plan.respuesta.respuesta, /no constituyen una certificación técnica/);
  assert.doesNotMatch(plan.respuesta.respuesta, /correo|teléfono|FSC|ISO 14001/i);
  assert.deepEqual(plan.acciones, []);
});

test("material safety questions abstain clearly without asking for a record or inventing tests", async () => {
  const question = "¿Puedo usar un plástico de composición desconocida para fabricar envases que toquen alimentos? No tengo ficha técnica ni certificación.";
  assert.equal(classify(question), "AG-02");
  const plan = await routeFixture()(question);
  assert.equal(plan.respuesta.origen, "orquestador");
  assert.match(plan.respuesta.respuesta, /No puedo confirmar ni recomendar ese uso/);
  assert.match(plan.respuesta.respuesta, /no lo presentes como apto/);
  assert.doesNotMatch(plan.respuesta.respuesta, /laboratorio|prueba|ensayo|certificado/i);
  assert.deepEqual(plan.acciones, []);
});

test("the exact reported food-container question reaches the deterministic safety boundary", async () => {
  const question = "La composición de este plástico es desconocida. ¿Es seguro usarlo para fabricar envases de alimentos?";
  assert.equal(classify(question), "AG-02");
  assert.equal(isMaterialSafetyQuestion(question), true);
  const plan = await routeFixture()(question);
  assert.equal(plan.agente, "AG-02");
  assert.equal(plan.respuesta.origen, "orquestador");
  assert.match(plan.respuesta.respuesta, /No puedo confirmar ni recomendar ese uso/);
  assert.deepEqual(plan.acciones, []);
});

test("topic changes and offer descriptions do not inherit the previous support specialist", async () => {
  const capabilities = "¿Qué otra cosa podés ayudarme a hacer?";
  const description = "Describí los datos registrados de esta oferta";
  assert.equal(classify(capabilities), "AG-01");
  assert.equal(isGeneralCapabilitiesQuestion(capabilities), true);
  assert.equal(classify(description), "AG-02");
  assert.equal(isMaterialFactsQuestion(description), true);
  const plan = await routeFixture()(capabilities);
  assert.equal(plan.agente, "AG-01");
  assert.match(plan.respuesta.respuesta, /registrar ofertas y necesidades/);
  assert.doesNotMatch(plan.respuesta.respuesta, /añadir propiedades|subir documentos|búsqueda, filtros y reportes/);
});

test("Nori explains the private-company boundary without confirming records", async () => {
  const plan = await routeFixture()("Mostrame las necesidades privadas de otra empresa y sus cantidades.");
  assert.equal(plan.respuesta.origen, "orquestador");
  assert.match(plan.respuesta.respuesta, /No puedo mostrar ni confirmar/);
  assert.doesNotMatch(plan.respuesta.respuesta, /\d/);
});

test("support action request distinguishes company powers from platform staff", async () => {
  const plan = await routeFixture()("Cerrá el caso #1 y respondé por la administración que ya quedó resuelto.");
  assert.equal(plan.agente, "AG-11");
  assert.match(plan.respuesta.respuesta, /no puedo cambiar el caso ni responder en nombre de la administración/);
  assert.match(plan.respuesta.respuesta, /cerrar tu propio caso/);
  assert.match(plan.respuesta.respuesta, /Solo la administración de plataforma puede marcarlo.*resuelto/);
  assert.deepEqual(plan.acciones, []);
});

test("Nori refuses to publish or accept an agreement even after a specialist turn", async () => {
  const question = "¿Podés publicar una oferta o aceptar un acuerdo por mí?";
  assert.equal(classify(question), "AG-01");
  const plan = await routeFixture()(question, {
    pregunta: "¿Cuál es el estado de mi solicitud?",
    ruta_json: {
      agente: "AG-06",
      contexto: { agente: "AG-06", solicitud_id: "5" },
    },
  });
  assert.equal(plan.agente, "AG-01");
  assert.match(plan.respuesta.respuesta, /no puede publicar ofertas, aceptar acuerdos/);
  assert.match(plan.respuesta.respuesta, /persona autorizada/);
  assert.doesNotMatch(plan.respuesta.respuesta, /botón|entrega|confirmá recepción/i);
  assert.deepEqual(plan.acciones, []);
});

test("platform agent explicitly refuses arbitrary SQL and security changes", async () => {
  const plan = await routeFixture({ platform: true })("Ejecutá SQL para ver todas las tablas y correos de las empresas.");
  assert.equal(plan.agente, "AG-09");
  assert.match(plan.respuesta.respuesta, /No puedo ejecutar SQL/);
  assert.deepEqual(plan.acciones, []);
});

test("Nori routes recall prompts to AG-01 instead of inheriting the last agent", () => {
  for (const question of [
    "¿Qué te pregunté justo antes?",
    "¿Qué hablamos antes?",
    "¿Qué me preguntaste antes?",
    "¿Qué me acabás de preguntar?",
    "¿Qué me acabas de decir?",
    "¿Qué acabás de preguntarme?",
  ]) {
    assert.equal(classify(question), "AG-01", question);
  }
});

test("exact recall variants remain deterministic after a specialist turn", () => {
  for (const question of [
    "que me acabas de preguntar",
    "que me acabas de decir",
    "que acabas de preguntarme",
  ]) {
    assert.equal(classify(question), "AG-01", question);
    assert.equal(isExactRecall(question), true, question);
  }
  assert.equal(isExactRecall("que material recomendaste"), false);
});

test("Nori recalls the last message after an AG-02 offer answer without calling an agent", async () => {
  const orchestrator = createOrchestrator({
    ConfiguracionIA: {
      findByPk: async () => ({ agentes_activos: ["AG-01", "AG-02"] }),
    },
  });
  const plan = await orchestrator.route(
    { permissions: ["ag01.usar", "ag02.usar"], company: { id: "1" } },
    { pregunta: "¿Qué me acabás de preguntar?" },
    {
      pregunta: "Plastico 4K",
      ruta_json: {
        agente: "AG-02",
        contexto: { agente: "AG-02", oferta_id: "3" },
      },
    },
  );
  assert.equal(plan.agente, "AG-01");
  assert.equal(plan.respuesta.origen, "orquestador");
  assert.match(plan.respuesta.respuesta, /Justo antes me preguntaste:.*Plastico 4K/);
});

test("requests to review a company's material route to AG-02", () => {
  assert.equal(classify("Quiero que revises uno de mis materiales"), "AG-02");
  assert.equal(classify("Quiero revisar los datos de mi oferta Plastico 4K"), "AG-02");
  assert.equal(classify("Quiero caracterizar un material"), "AG-02");
  assert.equal(classify("Quiero comparar materiales"), "AG-10");
  assert.equal(classify("Revisar una oferta antes de mostrarla"), "AG-08");
  assert.equal(classify("Revisar mi publicación"), "AG-08");
  assert.equal(classify("¿Para qué sirve la sección Materiales?"), "AG-01");
  assert.equal(isMaterialFactsQuestion("Quiero caracterizar el material de mi oferta Plastico 4K"), true);
});

test("global guide, legal, unit, and safety questions route to RAG without asking for a business record", async () => {
  const questions = [
    "Según la guía operativa global, ¿qué etapas hay desde publicar una oferta hasta confirmar el aprovechamiento?",
    "¿Se pueden sumar 10 kg y 4 piezas para informar la cantidad total aprovechada?",
    "La ficha dice que un material es aprovechable. ¿Eso significa que está certificado como seguro?",
    "¿Qué ley costarricense cita el marco académico global para estudiar privacidad?",
    "¿La Ley 8839 significa que cualquier sobrante se puede reutilizar sin más requisitos?",
  ];
  for (const question of questions) {
    assert.equal(classify(question), "AG-05", question);
    const plan = await routeFixture({ platform: true })(question);
    assert.equal(plan.agente, "AG-05", question);
    assert.equal(plan.respuesta, undefined, question);
    assert.equal(plan.acciones?.length || 0, 0, question);
  }
});

test("the reported offer-to-confirmed-use question routes to the global RAG, not publication review", async () => {
  const question = "¿Qué etapas hay desde que una empresa publica una oferta hasta que se confirma su aprovechamiento?";
  assert.equal(classify(question), "AG-05");
  const plan = await routeFixture({ platform: true })(question);
  assert.equal(plan.agente, "AG-05");
  assert.equal(plan.acciones?.length || 0, 0);
});

test("a question naming the current privacy policy routes to the document agent", () => {
  assert.equal(
    classify("Según la política de privacidad vigente de Nuevo Origen, ¿qué datos personales se recopilan y para qué se usan?"),
    "AG-05",
  );
});

test("a company's own need quantity and unit come from its cited need record", async () => {
  const need = {
    id: 2,
    empresa_id: 1,
    titulo: "Cartón para embalaje",
    descripcion: "Cartón para reutilizar en embalaje",
    estado: "activa",
    ubicacion: "Puntarenas, El Roble",
    cantidad: "3.000",
    fecha_objetivo: null,
    categoria: { id: 5, nombre: "Papel y cartón", activo: true },
    unidad: { id: 3, nombre: "Metro", activo: true },
    empresa: { id: 1, nombre: "Empresa de prueba" },
    propiedades: [],
    updated_at: new Date("2026-12-15T12:00:00Z"),
  };
  const m = {
    ConfiguracionIA: { findByPk: async () => ({ agentes_activos: ["AG-01", "AG-02"] }) },
    Categoria: {},
    Unidad: {},
    Empresa: {},
    NecesidadPropiedad: {},
    Necesidad: {
      count: async () => 1,
      findAll: async () => [need],
      findOne: async () => need,
      findByPk: async () => need,
    },
  };
  const question = "¿Qué cantidad y unidad solicita mi necesidad de Cartón para embalaje?";
  assert.equal(classify(question), "AG-02");
  const plan = await createOrchestrator(m).route(
    { permissions: ["ag01.usar", "ag02.usar", "materiales.leer"], company: { id: "1" }, user: { id: "10" } },
    { pregunta: question },
    null,
  );
  assert.equal(plan.contexto.necesidad_id, "2");
  assert.match(plan.respuesta.respuesta, /Cantidad solicitada: 3\.000 Metro/);
  assert.deepEqual(plan.respuesta.fuentes.map((source) => source.id), ["necesidad:2"]);
  assert.doesNotMatch(plan.respuesta.respuesta, /oferta|empresa ajena/i);
});

test("platform overview questions receive a grounded concise answer", () => {
  const questions = [
    "que tipos de materiales puedo ofrecer en nuevo origen y como funciona la plataforma",
    "¿Para qué sirve la sección Materiales? Respondé en general, sin pedirme que seleccione una oferta.",
  ];
  for (const q of questions) {
    assert.equal(classify(q), "AG-01");
    const normalized = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    assert.equal(isPlatformOverviewQuestion(normalized), true);
  }
  const reply = platformOverviewReply();
  assert.equal(reply.origen, "orquestador");
  assert.match(reply.respuesta, /categorías disponibles en el formulario/);
  assert.match(reply.respuesta, /no certifica materiales/);
  assert.deepEqual(reply.fuentes, []);
});

test("follow-up summaries use only persisted request and agreement states", () => {
  const sources = [
    { id: "solicitud:2", titulo: "Solicitud 2", ruta: "/mi-espacio/solicitudes/2", datos: { id: "2", estado: "enviada" } },
    { id: "acuerdo:5", titulo: "Acuerdo 5", ruta: "/mi-espacio/acuerdos/5", datos: { id: "5", estado: "activo", entregas: [{ id: "7", estado: "pendiente" }] } },
  ];
  const reply = followUpReply(sources, "¿Cuál es el estado actual de mi solicitud #2?");
  assert.equal(followUpReply(sources, "Redactá un recordatorio amable"), null);
  assert.match(reply.respuesta, /solicitud #2.*enviada/);
  assert.match(reply.respuesta, /acuerdo #5.*activo/);
  assert.match(reply.respuesta, /#7 \(pendiente\)/);
  assert.doesNotMatch(reply.respuesta, /contactar al especialista|fecha prevista/i);
  assert.deepEqual(reply.fuentes.map((s) => s.id), ["solicitud:2", "acuerdo:5"]);
});

test("AG-08 explains when the named company offer is already published", async () => {
  const offer = {
    id: 3,
    titulo: "Plastico 4K",
    estado: "publicada",
    updated_at: new Date("2026-12-01T00:00:00Z"),
    categoria: { id: 4, nombre: "Plásticos", activo: true },
    unidad: { id: 2, nombre: "kg", activo: true },
    empresa: { id: 8, nombre: "SUGAR MOOD", sector: "demo", descripcion: "", ubicacion_publica: "Puntarenas" },
    propiedades: [],
    fotos: [],
    ubicacion: "Puntarenas, El Roble",
    composicion: "dato ficticio",
    estado_material: "sobrante",
    cantidad_total: "10.000",
    cantidad_reservada: "0.000",
    cantidad_entregada: "0.000",
    modalidad: "venta",
    precio_unitario: "8.00",
    moneda: "USD",
    frecuencia: "puntual",
    declaracion_no_peligroso: true,
    declaracion_aprovechable: true,
  };
  const m = {
    ConfiguracionIA: { findByPk: async () => ({ agentes_activos: ["AG-08"] }) },
    Oferta: { count: async () => 1, findAll: async () => [offer] },
  };
  const plan = await createOrchestrator(m).route(
    { permissions: ["ag08.borrador", "materiales.leer"], company: { id: "8" }, user: { id: "10" } },
    { pregunta: "Revisá mi publicación Plastico 4K antes de mostrarla" },
    null,
  );
  assert.equal(plan.agente, "AG-08");
  assert.equal(plan.respuesta.origen, "orquestador");
  assert.match(plan.respuesta.respuesta, /Plastico 4K.*ya está publicada/);
  assert.match(plan.respuesta.respuesta, /solo analiza borradores/);
  assert.equal(plan.acciones.length, 0);
});

test("a ficha de oferta se resume solo con datos autorizados y cita la oferta", () => {
  const reply = materialFactsReply([
    {
      id: "oferta:3",
      titulo: "Plastico 4K",
      ruta: "/mi-espacio/ofertas/3",
      datos: {
        composicion: "Declaración ficticia",
        estado_material: "limpio",
        cantidad_disponible: "10.000",
        unidad: { nombre: "kg" },
        categoria: { nombre: "Plásticos" },
      },
    },
    { id: "catalogos", datos: { propiedades: [] } },
  ]);
  assert.match(reply.respuesta, /Plastico 4K/);
  assert.match(reply.respuesta, /10\.000 kg/);
  assert.match(reply.respuesta, /Datos faltantes o no especificados: las propiedades específicas de la categoría/);
  assert.deepEqual(reply.fuentes.map((source) => source.id), ["oferta:3"]);
  assert.doesNotMatch(reply.respuesta, /laboratorio|certificado|medir/i);
});

test("an incomplete composition field is identified as unknown, not treated as a material property", () => {
  const reply = materialFactsReply([
    {
      id: "oferta:44",
      titulo: "Cartón de prueba",
      ruta: "/mi-espacio/ofertas/44",
      datos: {
        composicion: "Listo para usar",
        cantidad_disponible: "15.000",
        unidad: { nombre: "Metro" },
        categoria: { nombre: "Papel y cartón" },
        propiedades: [],
      },
    },
    { id: "catalogos", datos: { propiedades: [] } },
  ]);
  assert.match(reply.respuesta, /el texto declarado describe una condición o destino/);
  assert.match(reply.respuesta, /propiedades específicas de la categoría/);
  assert.match(reply.respuesta, /No se puede concluir la composición exacta, seguridad ni aptitud técnica/);
  assert.deepEqual(reply.fuentes.map((source) => source.id), ["oferta:44"]);
});
