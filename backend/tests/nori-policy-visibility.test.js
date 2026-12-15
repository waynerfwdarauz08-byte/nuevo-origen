const { test } = require("node:test");
const assert = require("node:assert/strict");
const { currentPolicySourceAccess } = require("../src/services/nori.service");

test("Nori history can show a cited current global privacy policy", async () => {
  let query;
  const m = {
    Politica: {
      findOne: async (options) => {
        query = options;
        return { id: 15 };
      },
    },
  };

  assert.equal(
    await currentPolicySourceAccess(m, "politica:15", "/politicas/privacidad"),
    true,
  );
  assert.deepEqual(query.where, {
    id: "15",
    tipo: "privacidad",
    vigente: true,
    estado: "publicada",
  });
});

test("Nori history hides a withdrawn or non-privacy policy source", async () => {
  const m = { Politica: { findOne: async () => null } };

  assert.equal(
    await currentPolicySourceAccess(m, "politica:15", "/politicas/privacidad"),
    false,
  );
  assert.equal(
    await currentPolicySourceAccess(m, "politica:15", "/politicas/terminos"),
    false,
  );
  assert.equal(
    await currentPolicySourceAccess(m, "politica:15/../16", "/politicas/privacidad"),
    false,
  );
});
