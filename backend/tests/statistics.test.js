const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createStatisticsService } = require("../src/services/statistics.service");

const mockModels = () => {
  const calls = [];
  const m = {
    sequelize: { query: async (sql, options) => {
      calls.push({ sql, replacements: options.replacements });
      if (sql.includes("GROUP BY estado")) return [[{ estado: "publicada", total: 2 }]];
      if (sql.includes("AS mes")) return [[{ mes: "2026-12", total: 1 }]];
      return [[{ acuerdos: 1, entregas: 1, aprovechamientos: 0, ofertas_venta_con_entrega: 1 }]];
    } },
    Empresa: { count: async () => 4 },
    Usuario: { count: async () => 3 },
  };
  return { m, calls };
};

test("estadísticas empresariales usan exclusivamente el ID de la sesión y no presentan pagos", async () => {
  const { m, calls } = mockModels();
  const data = await createStatisticsService(m).summary({ company: { id: "7" }, permissions: ["indicadores.operativos"], roles: ["administrador_empresa"] });
  assert.equal(data.alcance, "empresa");
  assert.equal(data.ofertas.total, 2);
  assert.equal(data.operaciones.ofertas_venta_con_entrega, 1);
  assert.match(data.criterio, /no acredita pago/i);
  assert.ok(calls.every((call) => call.replacements.empresa === "7"));
  assert.ok(calls.every((call) => !call.sql.includes("empresa_id=7")));
});

test("administración consulta solo agregados; moderación y funciones sin permiso no acceden", async () => {
  const { m, calls } = mockModels();
  const service = createStatisticsService(m);
  await assert.rejects(service.summary({ company: { id: "8" }, permissions: [], roles: ["gestor_acuerdos"] }), { status: 403 });
  await assert.rejects(service.summary({ company: null, permissions: ["plataforma.configurar"], roles: ["moderador"] }), { status: 403 });
  const data = await service.summary({ company: null, permissions: ["plataforma.configurar"], roles: ["administrador_plataforma"] });
  assert.equal(data.alcance, "plataforma");
  assert.equal(data.empresas_activas, 4);
  assert.equal(data.tendencia.segundo_tipo, "empresas");
  assert.ok(calls.every((call) => !("empresa" in call.replacements)));
  assert.ok(!JSON.stringify(data).includes("correo"));
});
