const { test } = require("node:test"),
  assert = require("node:assert/strict");
test(
  "Modelo estático real: inferencia sin red, normalización y rechazo de truncamiento",
  { skip: process.env.RUN_SQL_TESTS !== "1" },
  async () => {
    const embeddings = require("../src/services/agents/embeddings");
    const original = globalThis.fetch;
    let network = 0;
    globalThis.fetch = async () => {
      network++;
      throw Error("NETWORK_DISABLED_FOR_TEST");
    };
    try {
      const vector = await embeddings.embed(
        "¿Cómo confirmar la recepción de materiales?",
      );
      assert.equal(vector.length, embeddings.DIMENSIONS);
      assert.ok(
        Math.abs(vector.reduce((sum, n) => sum + n * n, 0) - 1) < 0.001,
      );
      await assert.rejects(embeddings.embed("材料".repeat(600), "passage"), {
        code: "EMBEDDINGS_TOO_LONG",
      });
      assert.equal(network, 0);
    } finally {
      globalThis.fetch = original;
    }
  },
);
