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
  ],
  "AG-02": [
    "Quiero caracterizar un material",
    "Ayudame con mi ficha",
    "Revisemos la composición",
    "Necesito clasificar este sobrante",
    "¿Qué propiedades debo completar?",
  ],
  "AG-03": [
    "Busco ofertas",
    "Encontrar materiales compatibles",
    "Quiero ver coincidencias",
    "¿Qué empresa necesita este material?",
    "¿Quién necesita mis recortes?",
  ],
  "AG-04": [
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
  "AG-07": [
    "Ver impacto",
    "Mis indicadores del periodo",
    "Preparar un reporte",
    "Quiero un informe",
    "Explicá la masa medida y estimada",
  ],
  "AG-08": [
    "Revisar mi publicación",
    "¿Puedo publicar?",
    "Necesito un revisor",
    "Revisá este borrador",
    "Revisar una oferta antes de mostrarla",
  ],
};
for (const [agent, questions] of Object.entries(bank))
  for (const question of questions)
    test(`clasificación local ${agent}: ${question}`, () =>
      assert.equal(
        classify(question),
        question === "Hola" ? "AG-01" : agent === "AG-01" ? null : agent,
      ));
// Este banco comprueba clasificación determinista; no evalúa calidad de respuestas LLM.
