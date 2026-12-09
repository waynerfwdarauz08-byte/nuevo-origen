const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  { classify } = require("../src/services/agents/orchestrator");
const bank = {
  "AG-01": [
    "Hola",
    "¿Cómo te llamás?",
    "Ayudame por favor",
    "¿Qué podés hacer?",
    "No sé por dónde empezar",
    "Ver impacto",
    "Mis indicadores del periodo",
    "Preparar un reporte",
    "Quiero un informe",
    "Explicá la masa medida y estimada",
  ],
  "AG-02": [
    "Quiero caracterizar un material",
    "Ayudame con mi ficha",
    "Revisemos la composición",
    "Necesito clasificar este sobrante",
    "¿Qué propiedades debo completar?",
    "Busco ofertas",
    "Encontrar materiales compatibles",
    "Quiero ver coincidencias",
    "¿Qué empresa necesita este material?",
    "¿Quién necesita mis recortes?",
    "Ideas de uso para este material",
    "¿Para qué sirve este sobrante?",
    "¿Qué puedo hacer con madera?",
    "Quiero aprovechar este material",
    "Busco alternativas de uso",
  ],
  "AG-05": [
    "Consultar documento",
    "Tengo un PDF",
    "Necesito consultar una guía",
    "Quiero leer un manual",
    "Consulta sobre archivo DOCX",
  ],
  "AG-06": [
    "Dar seguimiento a una solicitud",
    "¿Cómo va mi acuerdo?",
    "Revisar una entrega",
    "Necesito un recordatorio",
    "¿Qué está pendiente en la negociación?",
  ],
  "AG-08": [
    "Revisar mi publicación",
    "¿Puedo publicar?",
    "Necesito un revisor",
    "Revisá este borrador",
    "Revisar una oferta antes de mostrarla",
  ],
  "AG-09": ["Estado de la plataforma", "Usuarios activos de la plataforma"],
  "AG-10": ["Comparar materiales", "¿Cuál material me conviene más?"],
  "AG-11": ["Necesito soporte", "Tengo un problema con la página"],
};
for (const [question, agent] of [
  ["¿Qué hablamos antes?", "AG-01"],
  ["¿Mis ofertas de cartón podrían servir para alguna necesidad publicada? Explicá por qué", "AG-02"],
  ["Busco cartón para embalaje. Compará las opciones disponibles", "AG-10"],
  ["Según mis documentos aprobados, ¿qué usos podría tener este material?", "AG-05"],
  ["¿En qué estado está mi solicitud o acuerdo?", "AG-06"],
  ["Tengo un problema al publicar una oferta. ¿Cómo puedo pedir ayuda?", "AG-11"],
]) test(`consulta reportada por usuario: ${agent}`, () => assert.equal(classify(question), agent));
for (const [agent, questions] of Object.entries(bank))
  for (const question of questions)
    test(`clasificación local ${agent}: ${question}`, () =>
      assert.equal(
        classify(question),
        ["Hola", "¿Qué podés hacer?", "Ver impacto", "Mis indicadores del periodo", "Preparar un reporte", "Quiero un informe", "Explicá la masa medida y estimada"].includes(question)
          ? "AG-01"
          : agent === "AG-01" ? null : agent,
      ));
// Este banco comprueba clasificación determinista; no evalúa calidad de respuestas LLM.
