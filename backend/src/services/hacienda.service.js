const { IdentityError } = require("./identity.service");

const URL = "https://api.hacienda.go.cr/indicadores/tc/dolar";
const fail = (code, message) => { throw new IdentityError(503, code, message); };

function createHaciendaService({ fetchImpl = fetch, now = () => new Date() } = {}) {
  let cache = null;
  return {
    async usd() {
      const time = now().getTime();
      if (cache && cache.expires > time) return cache.value;
      let response;
      try {
        response = await fetchImpl(URL, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000), redirect: "error" });
      } catch { fail("HACIENDA_UNAVAILABLE", "No pudimos consultar el tipo de cambio de Hacienda en este momento."); }
      if (!response.ok) fail("HACIENDA_UNAVAILABLE", "Hacienda no devolvió una cotización disponible.");
      let payload;
      try { payload = await response.json(); } catch { fail("HACIENDA_INVALID", "Hacienda devolvió datos que no pudimos interpretar."); }
      const compra = payload?.compra;
      const venta = payload?.venta;
      if (!Number.isFinite(Number(compra?.valor)) || !Number.isFinite(Number(venta?.valor)))
        fail("HACIENDA_INVALID", "Hacienda devolvió una cotización incompleta.");
      const value = {
        fuente: "Ministerio de Hacienda de Costa Rica",
        moneda: "USD",
        unidad: "CRC por USD",
        compra: { fecha: compra.fecha, crc_por_usd: Number(compra.valor) },
        venta: { fecha: venta.fecha, crc_por_usd: Number(venta.valor) },
        consultado_en: now().toISOString(),
        aviso: "Referencia informativa. La aplicación no procesa pagos; para una venta en dólares debe acordarse la fecha y el tipo aplicable.",
      };
      cache = { value, expires: time + 4 * 60 * 60 * 1000 };
      return value;
    },
  };
}

module.exports = { createHaciendaService };
