const test = require("node:test");
const assert = require("node:assert/strict");
const { createHaciendaService } = require("../src/services/hacienda.service");

const payload = { compra: { valor: 500, fecha: "2026-12-10" }, venta: { valor: 510, fecha: "2026-12-10" } };
function fakeFetch({ status = 200, body = payload, fail = false } = {}) {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; if (fail) throw new Error("timeout"); return { ok: status >= 200 && status < 300, status, json: async () => body }; };
  return { fetchImpl, calls: () => calls };
}
test("Hacienda: devuelve compra y venta y conserva la fuente", async () => {
  const f = fakeFetch();
  const result = await createHaciendaService({ fetchImpl: f.fetchImpl, now: () => new Date("2026-12-10T12:00:00Z") }).usd();
  assert.equal(result.fuente, "Ministerio de Hacienda de Costa Rica");
  assert.equal(result.venta.crc_por_usd, 510);
});
test("Hacienda: usa caché dentro del periodo", async () => {
  const f = fakeFetch();
  const service = createHaciendaService({ fetchImpl: f.fetchImpl });
  await service.usd(); await service.usd();
  assert.equal(f.calls(), 1);
});
test("Hacienda: falla cerrado ante HTTP, timeout y respuesta inválida", async (t) => {
  for (const options of [{ status: 503 }, { fail: true }, { body: { compra: {} } }]) {
    await t.test(options.fail ? "timeout" : options.status ? "HTTP" : "payload", async () => {
      await assert.rejects(() => createHaciendaService(fakeFetch(options)).usd(), (error) => error.code === "HACIENDA_UNAVAILABLE" || error.code === "HACIENDA_INVALID");
    });
  }
});
