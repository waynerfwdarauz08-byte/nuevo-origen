const { test } = require("node:test");
const assert = require("node:assert/strict");
const { classify, materialFactsReply } = require("../src/services/agents/orchestrator");

test("Nori routes recall prompts to AG-01 instead of inheriting the last agent", () => {
  for (const question of [
    "¿Qué te pregunté justo antes?",
    "¿Qué hablamos antes?",
    "¿Qué me preguntaste antes?",
  ]) {
    assert.equal(classify(question), "AG-01", question);
  }
});

test("requests to review a company's material route to AG-02", () => {
  assert.equal(classify("Quiero que revises uno de mis materiales"), "AG-02");
  assert.equal(classify("Quiero revisar los datos de mi oferta Plastico 4K"), "AG-02");
  assert.equal(classify("Quiero caracterizar un material"), "AG-02");
  assert.equal(classify("Quiero comparar materiales"), "AG-10");
  assert.equal(classify("Revisar una oferta antes de mostrarla"), "AG-08");
  assert.equal(classify("Revisar mi publicación"), "AG-08");
  assert.equal(classify("¿Para qué sirve la sección Materiales?"), "AG-01");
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
  assert.deepEqual(reply.fuentes.map((source) => source.id), ["oferta:3"]);
  assert.doesNotMatch(reply.respuesta, /laboratorio|certificado|medir/i);
});
