const { test } = require("node:test");
const assert = require("node:assert/strict");
const { classify, createOrchestrator, isExactRecall, materialFactsReply, isMaterialFactsQuestion, platformOverviewReply, isPlatformOverviewQuestion, followUpReply } = require("../src/services/agents/orchestrator");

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

test("platform overview questions receive a grounded concise answer", () => {
  const q = "que tipos de materiales puedo ofrecer en nuevo origen y como funciona la plataforma";
  assert.equal(classify(q), "AG-01");
  assert.equal(isPlatformOverviewQuestion(q), true);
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
  assert.match(reply.respuesta, /Datos que faltan: no hay propiedades adicionales registradas/);
  assert.deepEqual(reply.fuentes.map((source) => source.id), ["oferta:3"]);
  assert.doesNotMatch(reply.respuesta, /laboratorio|certificado|medir/i);
});
