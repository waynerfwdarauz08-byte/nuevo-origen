const { IdentityError } = require("./identity.service");

function createStatisticsService(m) {
  async function query(sql, replacements) {
    const [rows] = await m.sequelize.query(sql, { replacements });
    return rows;
  }
  async function states(table, companyId) {
    if (!["ofertas", "necesidades"].includes(table)) throw Error("Tabla no admitida");
    const rows = await query(
      `SELECT estado, COUNT(*)::int AS total FROM ${table} ${companyId ? "WHERE empresa_id=:empresa" : ""} GROUP BY estado ORDER BY estado`,
      companyId ? { empresa: companyId } : {},
    );
    return rows.map((row) => ({ estado: row.estado, total: Number(row.total) }));
  }
  async function trend(table, companyId) {
    if (!["ofertas", "necesidades", "empresas"].includes(table)) throw Error("Tabla no admitida");
    const rows = await query(
      `SELECT to_char(created_at AT TIME ZONE 'America/Costa_Rica', 'YYYY-MM') AS mes, COUNT(*)::int AS total FROM ${table} WHERE created_at >= (date_trunc('month', NOW() AT TIME ZONE 'America/Costa_Rica') - INTERVAL '5 months') AT TIME ZONE 'America/Costa_Rica' ${companyId ? "AND empresa_id=:empresa" : table === "empresas" ? "AND estado='activa'" : ""} GROUP BY 1 ORDER BY 1`,
      companyId ? { empresa: companyId } : {},
    );
    return rows.map((row) => ({ mes: row.mes, total: Number(row.total) }));
  }
  async function operations(companyId) {
    const [row] = await query(
      `SELECT
        COUNT(DISTINCT CASE WHEN a.estado <> 'cancelado' THEN a.id END)::int AS acuerdos,
        COUNT(DISTINCT CASE WHEN e.estado IN ('entregada','aprovechamiento_confirmado') THEN e.id END)::int AS entregas,
        COUNT(DISTINCT CASE WHEN e.estado = 'aprovechamiento_confirmado' THEN e.id END)::int AS aprovechamientos,
        COUNT(DISTINCT CASE WHEN a.modalidad = 'venta' AND e.estado IN ('entregada','aprovechamiento_confirmado') ${companyId ? "AND al.empresa_oferente_id=:empresa" : ""} THEN al.oferta_id END)::int AS ofertas_venta_con_entrega
       FROM acuerdo_lineas al JOIN acuerdos a ON a.id=al.acuerdo_id
       LEFT JOIN entrega_lineas el ON el.acuerdo_linea_id=al.id
       LEFT JOIN entregas e ON e.id=el.entrega_id
       ${companyId ? "WHERE al.empresa_oferente_id=:empresa OR al.empresa_receptora_id=:empresa" : ""}`,
      companyId ? { empresa: companyId } : {},
    );
    return Object.fromEntries(Object.entries(row || {}).map(([key, value]) => [key, Number(value || 0)]));
  }
  async function summary(auth) {
    const companyId = auth.company?.id;
    if (companyId) {
      if (!auth.permissions.some((permission) => ["indicadores.operativos", "reportes.exportar"].includes(permission)))
        throw new IdentityError(403, "FORBIDDEN", "Tu función no permite consultar estadísticas.");
    } else if (!auth.roles.includes("administrador_plataforma") || !auth.permissions.includes("plataforma.configurar")) {
      throw new IdentityError(403, "FORBIDDEN", "Tu función no permite consultar estadísticas globales.");
    }
    const [offers, needs, monthlyOffers, monthlySecond, operation, companies, users] = await Promise.all([
      states("ofertas", companyId),
      states("necesidades", companyId),
      trend("ofertas", companyId),
      trend(companyId ? "necesidades" : "empresas", companyId),
      operations(companyId),
      companyId ? Promise.resolve(null) : m.Empresa.count({ where: { estado: "activa" } }),
      m.Usuario.count({ where: companyId ? { empresa_id: companyId, estado: "activo" } : { estado: "activo" } }),
    ]);
    const total = (items) => items.reduce((sum, item) => sum + item.total, 0);
    return {
      alcance: companyId ? "empresa" : "plataforma",
      criterio: companyId
        ? "Solo registros de tu empresa y operaciones donde participa. Venta con entrega cuenta ofertas distintas en acuerdos de venta con una entrega registrada; no acredita pago."
        : "Agregados de la plataforma sin nombres ni direcciones privadas. Venta con entrega no acredita pago.",
      empresas_activas: companies,
      integrantes_activos: users,
      ofertas: { total: total(offers), estados: offers },
      necesidades: { total: total(needs), estados: needs },
      operaciones: operation,
      tendencia: { ofertas: monthlyOffers, segundo: monthlySecond, segundo_tipo: companyId ? "necesidades" : "empresas" },
    };
  }
  return { summary };
}
module.exports = { createStatisticsService };
