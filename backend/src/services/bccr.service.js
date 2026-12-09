const { IdentityError } = require("./identity.service");
const BASE = "https://apim.bccr.fi.cr/SDDE/api/Bccr.Ge.SDDE.Publico.Indicadores.API";
const fail = (code, message) => { throw new IdentityError(503, code, message); };

function createBccrService({ token = process.env.BCCR_API_TOKEN, fetchImpl = fetch, now = () => new Date() } = {}) {
  let cache = null;
  const series = async (code, start, end) => {
    const url = new URL(`${BASE}/indicadoresEconomicos/${code}/series`);
    url.searchParams.set("fechaInicio", start);
    url.searchParams.set("fechaFin", end);
    url.searchParams.set("idioma", "ES");
    let response;
    try {
      response = await fetchImpl(url, {
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(5000),
        redirect: "error",
      });
    } catch {
      fail("BCCR_UNAVAILABLE", "No pudimos consultar el tipo de cambio del BCCR en este momento.");
    }
    if (!response.ok)
      fail("BCCR_UNAVAILABLE", "El BCCR no devolvió una cotización disponible.");
    let payload;
    try { payload = await response.json(); } catch {
      fail("BCCR_INVALID", "El BCCR devolvió datos que no pudimos interpretar.");
    }
    const rows = payload?.datos?.find((row) => String(row.codigoIndicador) === String(code))?.series;
    if (payload?.estado !== true || !Array.isArray(rows))
      fail("BCCR_INVALID", "El BCCR devolvió datos que no pudimos interpretar.");
    const valid = rows
      .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.fecha) && Number.isFinite(row.valorDatoPorPeriodo) && row.valorDatoPorPeriodo > 0)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
    if (!valid.length)
      fail("BCCR_NO_DATA", "No hay una cotización válida para el periodo consultado.");
    return { fecha: valid[0].fecha, crc_por_usd: valid[0].valorDatoPorPeriodo };
  };
  return {
    async usd() {
      if (!token) fail("BCCR_NOT_CONFIGURED", "La consulta oficial del tipo de cambio aún no está configurada.");
      const time = now().getTime();
      if (cache && cache.expires > time) return cache.value;
      const end = new Date(time).toISOString().slice(0, 10).replaceAll("-", "/");
      const start = new Date(time - 10 * 86400000).toISOString().slice(0, 10).replaceAll("-", "/");
      const [compra, venta] = await Promise.all([series(317, start, end), series(318, start, end)]);
      const value = {
        fuente: "Banco Central de Costa Rica",
        moneda: "USD",
        unidad: "CRC por USD",
        compra,
        venta,
        consultado_en: now().toISOString(),
        aviso: "Referencia informativa. Las partes acuerdan el monto y la fecha aplicable; esta consulta no procesa pagos.",
      };
      cache = { value, expires: time + 60 * 60 * 1000 };
      return value;
    },
  };
}
module.exports = { createBccrService };
