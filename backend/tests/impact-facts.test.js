const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { facts, valid } = require("../src/services/agents/impact-facts");
const data = {
  periodo: { desde: "2026-01-01", hasta: "2026-12-31" },
  entregas_con_uso_confirmado: 2,
  acuerdos_con_uso_confirmado: 1,
  grupos: [
    {
      direccion: "recibido",
      unidad: "pieza",
      cantidad: "10.000",
      masa_medida_kg: "3.000",
      masa_estimada_kg: "7.000",
      lineas_sin_masa: 0,
    },
  ],
};
test("impacto acepta hechos completos conservando métrica, unidad, dirección y precisión", () => {
  assert.ok(valid(facts(data).join("\n"), data));
  assert.ok(
    valid("Revisá las cifras verificadas; sin certificación técnica.", data),
  );
});
test("impacto rechaza valores existentes si intercambian unidades, masas, dirección o fechas", () => {
  for (const text of [
    "Cantidad (recibido, kg): 10.000.",
    "Masa medida (recibido, kg): 7.000.",
    "Masa estimada (recibido, kg): 3.000.",
    "Cantidad (enviado, pieza): 10.000.",
    "El impacto es 3.000 kg.",
    "Periodo: 2026-01-01 a 2026-12-30.",
    "Hubo 2 acuerdos.",
    "Total: 20.000.",
  ])
    assert.equal(valid(text, data), false, text);
});
