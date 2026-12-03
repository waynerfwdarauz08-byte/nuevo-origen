const { IdentityError } = require("./identity.service");
async function withDeadline(work, ms = 30000) {
  const controller = new AbortController(),
    end = Date.now() + ms;
  const error = () =>
    new IdentityError(
      503,
      "AI_TIMEOUT",
      "La consulta alcanzó su tiempo máximo. No se aplicaron cambios de negocio.",
    );
  const budget = {
    signal: controller.signal,
    check() {
      if (controller.signal.aborted || Date.now() >= end) throw error();
    },
  };
  let timer;
  try {
    return await Promise.race([
      Promise.resolve().then(() => work(budget)),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(error());
        }, ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
module.exports = { withDeadline, STALE_AFTER_MS: 45000 };
