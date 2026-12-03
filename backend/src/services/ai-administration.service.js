const { Op, Transaction } = require("sequelize");
const { IdentityError } = require("./identity.service");
const fail = (status, code, message) => {
  throw new IdentityError(status, code, message);
};
async function settings(m, transaction) {
  const row = await m.ConfiguracionIA.findByPk(1, { transaction });
  if (!row || !Array.isArray(row.agentes_activos))
    fail(
      503,
      "AI_CONFIG_PENDING",
      "La configuración local de IA no está disponible.",
    );
  return row;
}
async function enabled(m, agent) {
  if (!(await settings(m)).agentes_activos.includes(agent))
    fail(
      503,
      "AI_AGENT_DISABLED",
      "Este especialista está desactivado por administración.",
    );
}
function createAIAdministration(m) {
  const platform = (auth) =>
    !auth.company && auth.permissions.includes("plataforma.configurar");
  return {
    async read(auth) {
      if (!platform(auth))
        fail(
          403,
          "AI_ADMIN_FORBIDDEN",
          "Solo administración de plataforma configura la IA.",
        );
      const row = await settings(m);
      return {
        usuario_dia: row.usuario_dia,
        empresa_dia: row.empresa_dia,
        agentes_activos: row.agentes_activos,
        actualizada_en: row.actualizada_en,
        secretos_editables: false,
      };
    },
    async update(auth, data, requestId) {
      if (!platform(auth))
        fail(
          403,
          "AI_ADMIN_FORBIDDEN",
          "Solo administración de plataforma configura la IA.",
        );
      return m.sequelize.transaction(
        { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED },
        async (transaction) => {
          await m.Usuario.findByPk(auth.user.id, {
            transaction,
            lock: transaction.LOCK.UPDATE,
          });
          const user = await m.Usuario.findOne({
            where: { id: auth.user.id, empresa_id: null, estado: "activo" },
            include: [{ model: m.Rol, as: "roles", include: [m.Permiso] }],
            transaction,
          });
          if (
            !user?.roles.some(
              (r) =>
                r.alcance === "plataforma" &&
                r.Permisos.some((p) => p.codigo === "plataforma.configurar"),
            )
          )
            fail(403, "AI_ADMIN_FORBIDDEN", "Tu autorización cambió.");
          const row = await m.ConfiguracionIA.findByPk(1, {
            transaction,
            lock: transaction.LOCK.UPDATE,
          });
          await row.update(
            {
              usuario_dia: data.usuario_dia,
              empresa_dia: data.empresa_dia,
              agentes_activos: data.agentes_activos,
              actualizada_en: new Date(),
            },
            { transaction },
          );
          await m.Auditoria.create(
            {
              actor_id: auth.user.id,
              empresa_id: null,
              accion: "ia.configurada",
              recurso_tipo: "configuracion_ia",
              recurso_id: 1,
              request_id: requestId,
              fecha: new Date(),
              motivo: data.motivo,
              detalle: {
                usuario_dia: data.usuario_dia,
                empresa_dia: data.empresa_dia,
                agentes_activos: data.agentes_activos,
              },
            },
            { transaction },
          );
          return {
            usuario_dia: row.usuario_dia,
            empresa_dia: row.empresa_dia,
            agentes_activos: row.agentes_activos,
            actualizada_en: row.actualizada_en,
            secretos_editables: false,
          };
        },
      );
    },
    async supervision(auth, before) {
      const companyAdmin =
        auth.company && auth.permissions.includes("equipo.gestionar");
      if (!companyAdmin && !platform(auth))
        fail(
          403,
          "AI_ADMIN_FORBIDDEN",
          "Tu función no permite supervisar ejecuciones.",
        );
      const rows = await m.EjecucionIA.findAll({
        where: {
          ...(companyAdmin ? { empresa_id: auth.company.id } : {}),
          ...(before ? { id: { [Op.lt]: before } } : {}),
        },
        order: [["id", "DESC"]],
        limit: 31,
      });
      const agents = await m.Agente.findAll();
      return {
        alcance: companyAdmin ? "empresa" : "plataforma",
        contenido_privado: false,
        anterior: rows.length > 30 ? String(rows[29].id) : null,
        ejecuciones: rows
          .slice(0, 30)
          .map((row) => ({
            id: String(row.id),
            usuario_id: String(row.usuario_id),
            empresa_id: row.empresa_id ? String(row.empresa_id) : null,
            agente: agents.find((a) => String(a.id) === String(row.agente_id))
              ?.codigo,
            modelo: row.modelo,
            version_prompt: row.version_prompt,
            estado: row.estado,
            fecha: row.fecha,
            duracion_ms: row.duracion_ms,
            tokens_entrada: row.tokens_entrada,
            tokens_salida: row.tokens_salida,
            error_codigo: row.error_codigo,
            costo_estimado: row.costo_estimado,
            fuentes: row.fuentes_json.map((s) => ({ id: s.id })),
          })),
      };
    },
  };
}
module.exports = { settings, enabled, createAIAdministration };
