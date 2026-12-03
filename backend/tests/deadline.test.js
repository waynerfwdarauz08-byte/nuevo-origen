const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { withDeadline } = require("../src/services/deadline");
test("plazo IA incluye herramientas previas y evita seguir al agotar tiempo", async () => {
  let invoked = false;
  await assert.rejects(
    withDeadline(async (budget) => {
      await new Promise((r) => setTimeout(r, 25));
      budget.check();
      invoked = true;
    }, 10),
    { code: "AI_TIMEOUT" },
  );
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(invoked, false);
});
test("plazo compartido aborta la señal y deja completar una operación rápida", async () => {
  assert.equal(
    await withDeadline(async (budget) => {
      budget.check();
      return 7;
    }, 100),
    7,
  );
  let aborted = false;
  await assert.rejects(
    withDeadline(
      (budget) =>
        new Promise((resolve, reject) => {
          budget.signal.addEventListener(
            "abort",
            () => {
              aborted = true;
              reject(Error("cancelado"));
            },
            { once: true },
          );
        }),
      10,
    ),
    { code: "AI_TIMEOUT" },
  );
  assert.equal(aborted, true);
});
