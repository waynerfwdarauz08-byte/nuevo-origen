const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { valid } = require("../src/services/agents/technical-claims");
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
