const { test } = require("node:test");
const assert = require("node:assert/strict");
const { classify } = require("../src/services/agents/orchestrator");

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
});
