const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createBccrService } = require("../src/services/bccr.service");

test("BCCR: compra y venta con fecha oficial, cache y sin filtrar token", async () => {
  const calls = [];
  const service = createBccrService({
    token: "token-ficticio",
    now: () => new Date("2026-12-08T18:00:00Z"),
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), authorization: options.headers.Authorization });
      const code = String(url).includes("/317/") ? "317" : "318";
      return { ok: true, json: async () => ({ estado: true, datos: [{
        codigoIndicador: code,
        series: [
          { fecha: "2026-12-07", valorDatoPorPeriodo: null },
          { fecha: "2026-12-06", valorDatoPorPeriodo: code === "317" ? 500.5 : 510.5 },
        ],
      }] }) };
    },
  });
  const first = await service.usd();
  assert.equal(first.compra.crc_por_usd, 500.5);
  assert.equal(first.venta.crc_por_usd, 510.5);
  assert.equal(first.venta.fecha, "2026-12-06");
  assert.equal(calls.length, 2);
  assert.equal((await service.usd()).venta.crc_por_usd, 510.5);
  assert.equal(calls.length, 2);
  assert.ok(!JSON.stringify(first).includes("token-ficticio"));
  assert.ok(calls.every((call) => call.url.startsWith("https://apim.bccr.fi.cr/")));
});

test("BCCR: falta de token, fallo remoto y respuesta sin dato fallan cerrados", async () => {
  await assert.rejects(createBccrService({ token: "" }).usd(), { code: "BCCR_NOT_CONFIGURED" });
  await assert.rejects(createBccrService({ token: "x", fetchImpl: async () => { throw new Error("secreto remoto"); } }).usd(), { code: "BCCR_UNAVAILABLE" });
  await assert.rejects(createBccrService({ token: "x", fetchImpl: async (url) => ({ ok: true, json: async () => ({ estado: true, datos: [{ codigoIndicador: String(url).includes("/317/") ? "317" : "318", series: [{ fecha: "2026-12-08", valorDatoPorPeriodo: null }] }] }) }) }).usd(), { code: "BCCR_NO_DATA" });
});
