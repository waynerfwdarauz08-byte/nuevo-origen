const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createPublicMapService, regionFor } = require("../src/services/public-map.service");

test("mapa: solo convierte provincias públicas reconocidas en puntos provinciales", async () => {
  assert.equal(regionFor("Cantón ficticio"), null);
  assert.equal(regionFor("Puntarenas, Costa Rica").provincia, "Puntarenas");
  const calls = [];
  const service = createPublicMapService({ sequelize: { query: async (sql, options) => {
    calls.push({ sql, options });
    return [[
      { id: 1, nombre: "Empresa ficticia A", ubicacion_publica: "Puntarenas", tiene_oferta_publicada: true },
      { id: 2, nombre: "Empresa ficticia B", ubicacion_publica: "Cantón ficticio" },
    ]];
  } } });
  const data = await service.list();
  assert.equal(data.empresas.length, 1);
  assert.equal(data.empresas[0].ruta, "/empresas/1");
  assert.equal(data.sin_provincia_publica, 1);
  assert.ok(!JSON.stringify(data).includes("Cantón ficticio"));
  assert.ok(calls[0].sql.includes("o.estado = :published"));
});

test("mapa administrativo incluye empresas activas sin oferta y no les inventa perfil público", async () => {
  let sql;
  const service = createPublicMapService({ sequelize: { query: async (query) => {
    sql = query;
    return [[
      { id: 1, nombre: "Empresa ficticia A", ubicacion_publica: "San José", tiene_oferta_publicada: true },
      { id: 2, nombre: "Empresa ficticia B", ubicacion_publica: "Cartago", tiene_oferta_publicada: false },
    ]];
  } } });
  const data = await service.list({ includeAllActive: true });
  assert.equal(data.empresas.length, 2);
  assert.equal(data.empresas[0].ruta, "/empresas/1");
  assert.equal(data.empresas[1].ruta, null);
  assert.match(sql, /WHERE e.estado = :active/);
  assert.doesNotMatch(sql, /JOIN ofertas o/);
  assert.ok(!JSON.stringify(data).includes("direccion_privada"));
});

test("mapa administrativo cuenta empresas sin provincia y no devuelve dirección ni coordenadas privadas", async () => {
  const service = createPublicMapService({ sequelize: { query: async () => [[
    { id: 7, nombre: "Empresa de prueba", ubicacion_publica: "No indicada", direccion_privada: "Dato reservado", latitud_privada: 9.1, longitud_privada: -84.1 },
  ]] } });
  const data = await service.list({ includeAllActive: true });
  assert.equal(data.sin_provincia_publica, 1);
  assert.deepEqual(data.empresas_sin_provincia, [{ id: "7", nombre: "Empresa de prueba" }]);
  assert.ok(!JSON.stringify(data).includes("Dato reservado"));
  assert.ok(!JSON.stringify(data).includes("9.1"));
});
