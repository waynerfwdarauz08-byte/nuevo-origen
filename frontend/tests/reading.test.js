import { test } from "node:test";
import assert from "node:assert/strict";
import { speechChunks } from "../src/services/reading.js";
import { statusAppearance } from "../src/services/statusAppearance.js";
test("la lectura por fragmentos conserva texto y orden sin truncar", () => {
  const text = Array.from({ length: 180 }, (_, i) => `fragmento-${i}`).join(
    " ",
  );
  const chunks = speechChunks(text);
  assert.ok(chunks.length > 1);
  assert.equal(chunks.join(" "), text);
  assert.ok(chunks.every((c) => c.length <= 220));
  const longWord = "a".repeat(300);
  assert.equal(speechChunks(longWord).join(" "), longWord);
  assert.deepEqual(speechChunks(""), []);
});
test("entregar no se presenta como aprovechamiento confirmado y los estados se distinguen sin color", () => {
  assert.equal(statusAppearance("entregado").tone, "neutral");
  assert.equal(statusAppearance("aprovechamiento_confirmado").tone, "positive");
  const symbols = ["confirmado", "pendiente", "rechazada", "borrador"].map(
    (s) => statusAppearance(s).symbol,
  );
  assert.equal(new Set(symbols).size, 4);
  assert.equal(statusAppearance("estado_no_conocido").tone, "neutral");
});
