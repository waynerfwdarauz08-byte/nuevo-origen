const { IdentityError } = require("./identity.service");
const fail = (status, message) => {
  throw new IdentityError(status, "SUPPORT_OPERATION", message);
};
function createSupportService(m) {
  const staff = (a) =>
    !a.company && a.permissions.includes("plataforma.configurar");
  function access(a) {
    if (!a.company && !staff(a))
      fail(403, "Tu función no permite gestionar soporte.");
  }
  const scope = (a) => {
    access(a);
    return a.company ? { empresa_id: a.company.id } : {};
  };
  const summary = (row) => ({
    id: String(row.id),
    empresa_id: String(row.empresa_id),
    asunto: row.asunto,
    categoria: row.categoria,
    estado: row.estado,
    creada_en: row.creada_en,
    actualizada_en: row.actualizada_en,
  });
  async function current(a, t) {
    access(a);
    if (
      a.company &&
      !(await m.Empresa.findOne({
        where: { id: a.company.id, estado: "activa" },
        transaction: t,
        lock: t.LOCK.UPDATE,
      }))
    )
      fail(403, "La empresa no está activa.");
    const u = await m.Usuario.findOne({
      where: {
        id: a.user.id,
        estado: "activo",
        empresa_id: a.company?.id || null,
      },
      transaction: t,
    });
    if (!u) fail(403, "Tu acceso cambió. Volvé a iniciar sesión.");
    if (!a.company) {
      await m.Rol.findOne({
        where: { codigo: "administrador_plataforma", alcance: "plataforma" },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      const fresh = await m.Usuario.findByPk(a.user.id, {
        include: [{ model: m.Rol, as: "roles", include: [m.Permiso] }],
        transaction: t,
      });
      if (
        !fresh ||
        fresh.estado !== "activo" ||
        fresh.empresa_id !== null ||
        !fresh.roles.some(
          (r) =>
            r.alcance === "plataforma" &&
            r.Permisos.some((p) => p.codigo === "plataforma.configurar"),
        )
      )
        fail(403, "Tu autorización cambió.");
    }
  }
  async function find(a, id, t, lock = false) {
    const r = await m.CasoSoporte.findOne({
      where: { ...scope(a), id },
      transaction: t,
      ...(lock ? { lock: t.LOCK.UPDATE } : {}),
    });
    if (!r) fail(404, "No encontramos este caso de soporte.");
    return r;
  }
  async function audit(a, r, action, t, rid, detail = {}) {
    await m.Auditoria.create(
      {
        actor_id: a.user.id,
        empresa_id: r.empresa_id,
        accion: action,
        recurso_tipo: "soporte",
        recurso_id: r.id,
        request_id: rid,
        fecha: new Date(),
        motivo: "Gestión de soporte confirmada por usuario",
        detalle: detail,
      },
      { transaction: t },
    );
  }
  async function notify(a, r, type, key, t) {
    const recipients = await m.Usuario.findAll({
      where: a.company
        ? { estado: "activo", empresa_id: null }
        : { estado: "activo", empresa_id: r.empresa_id },
      ...(a.company
        ? { include: [{ model: m.Rol, as: "roles", include: [m.Permiso] }] }
        : {}),
      transaction: t,
    });
    for (const u of recipients) {
      if (String(u.id) === String(a.user.id)) continue;
      if (
        a.company &&
        !u.roles.some(
          (role) =>
            role.alcance === "plataforma" &&
            role.Permisos.some((p) => p.codigo === "plataforma.configurar"),
        )
      )
        continue;
      await m.Notificacion.create(
        {
          usuario_id: u.id,
          tipo: type,
          canal: "interfaz",
          evento_clave: key,
          estado: "pendiente",
          ruta: "/mi-espacio/soporte?caso=" + r.id,
          creada_en: new Date(),
        },
        { transaction: t },
      );
    }
  }
  return {
    async list(a, page) {
      const { count, rows } = await m.CasoSoporte.findAndCountAll({
        where: scope(a),
        order: [
          ["actualizada_en", "DESC"],
          ["id", "DESC"],
        ],
        limit: 20,
        offset: (page - 1) * 20,
      });
      return {
        casos: rows.map(summary),
        total: count,
        pagina: page,
        paginas: Math.max(1, Math.ceil(count / 20)),
      };
    },
    async detail(a, id, before) {
      const row = await find(a, id);
      const { Op } = require("sequelize");
      const messages = await m.RespuestaSoporte.findAll({
        where: {
          caso_id: row.id,
          ...(before ? { id: { [Op.lt]: before } } : {}),
        },
        order: [["id", "DESC"]],
        limit: 51,
      });
      const more = messages.length > 50;
      const visible = messages.slice(0, 50);
      return {
        ...summary(row),
        descripcion: row.descripcion,
        respuestas: visible.reverse().map((v) => ({
          id: String(v.id),
          origen: v.origen,
          texto: v.texto,
          creada_en: v.creada_en,
        })),
        anterior: more ? String(visible[0].id) : null,
      };
    },
    async create(a, input, rid) {
      if (!a.company) fail(403, "Los casos los crea una empresa.");
      return m.sequelize.transaction(async (t) => {
        await current(a, t);
        const r = await m.CasoSoporte.create(
          {
            ...input,
            empresa_id: a.company.id,
            autor_id: a.user.id,
            estado: "abierto",
            creada_en: new Date(),
            actualizada_en: new Date(),
          },
          { transaction: t },
        );
        await audit(a, r, "soporte.crear", t, rid);
        await notify(a, r, "soporte_nuevo", "soporte:crear:" + r.id, t);
        return summary(r);
      });
    },
    async reply(a, id, input, rid) {
      return m.sequelize.transaction(async (t) => {
        await current(a, t);
        const r = await find(a, id, t, true);
        if (r.estado === "cerrado")
          fail(409, "Reabrí el caso antes de responder.");
        const msg = await m.RespuestaSoporte.create(
          {
            caso_id: r.id,
            autor_id: a.user.id,
            origen: a.company ? "empresa" : "plataforma",
            texto: input.texto,
            creada_en: new Date(),
          },
          { transaction: t },
        );
        await r.update(
          {
            actualizada_en: new Date(),
            estado: r.estado === "resuelto" ? "abierto" : r.estado,
          },
          { transaction: t },
        );
        await audit(a, r, "soporte.responder", t, rid, {
          respuesta_id: String(msg.id),
        });
        await notify(
          a,
          r,
          "soporte_respuesta",
          "soporte:respuesta:" + msg.id,
          t,
        );
        return { id: String(msg.id) };
      });
    },
    async state(a, id, input, rid) {
      return m.sequelize.transaction(async (t) => {
        await current(a, t);
        const r = await find(a, id, t, true);
        if (a.company && !["abierto", "cerrado"].includes(input.estado))
          fail(403, "Solo soporte puede indicar atención o resolución.");
        const allowed = {
          abierto: ["en_atencion", "cerrado"],
          en_atencion: ["resuelto", "cerrado", "abierto"],
          resuelto: ["cerrado", "abierto"],
          cerrado: ["abierto"],
        };
        if (r.estado === input.estado) return summary(r);
        if (!allowed[r.estado].includes(input.estado))
          fail(409, "El estado del caso cambió. Revisalo antes de continuar.");
        const before = r.estado;
        await r.update(
          { estado: input.estado, actualizada_en: new Date() },
          { transaction: t },
        );
        await audit(a, r, "soporte.estado", t, rid, {
          anterior: before,
          nuevo: input.estado,
        });
        await notify(
          a,
          r,
          "soporte_estado",
          "soporte:estado:" + r.id + ":" + require("node:crypto").randomUUID(),
          t,
        );
        return summary(r);
      });
    },
  };
}
module.exports = { createSupportService };
