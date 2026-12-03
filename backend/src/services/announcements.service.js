const { Op, Transaction } = require("sequelize");
const { IdentityError } = require("./identity.service");
const fail = (status, message) => {
  throw new IdentityError(status, "ANNOUNCEMENT_OPERATION", message);
};
function createAnnouncementsService(m) {
  const now = () => new Date();
  const admin = (a) => {
    if (
      a.company ||
      !a.roles.includes("administrador_plataforma") ||
      !a.permissions.includes("plataforma.configurar")
    )
      fail(
        403,
        "Solo la administración de plataforma puede gestionar estos avisos.",
      );
  };
  const dto = (r) => ({
    id: String(r.id),
    titulo: r.titulo,
    mensaje: r.mensaje,
    estado:
      r.estado === "publicado" && r.vence_en && r.vence_en <= now()
        ? "vencido"
        : r.estado,
    version: r.version,
    creada_en: r.creada_en,
    publicada_en: r.publicada_en,
    vence_en: r.vence_en,
    retirada_en: r.retirada_en,
  });
  async function fresh(a, t) {
    admin(a);
    await m.Rol.findOne({
      where: { codigo: "administrador_plataforma", alcance: "plataforma" },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    const user = await m.Usuario.findOne({
      where: { id: a.user.id, empresa_id: null, estado: "activo" },
      transaction: t,
    });
    if (!user) fail(403, "Tu autorización cambió.");
    const actor = await m.Usuario.findByPk(user.id, {
      include: [{ model: m.Rol, as: "roles", include: [m.Permiso] }],
      transaction: t,
    });
    if (
      !actor.roles.some(
        (r) =>
          r.codigo === "administrador_plataforma" &&
          r.alcance === "plataforma" &&
          r.Permisos.some((p) => p.codigo === "plataforma.configurar"),
      )
    )
      fail(403, "Tu autorización cambió.");
    if (
      !(await m.Sesion.findOne({
        where: {
          id: a.session.id,
          usuario_id: user.id,
          revocada_en: null,
          vence_en: { [Op.gt]: now() },
        },
        transaction: t,
      }))
    )
      fail(401, "La sesión venció o fue cerrada.");
  }
  const manage = (a, work) => {
    admin(a);
    return m.sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED },
      async (t) => {
        await fresh(a, t);
        return work(t);
      },
    );
  };
  async function audit(a, row, action, t, rid, extra = {}) {
    await m.Auditoria.create(
      {
        actor_id: a.user.id,
        empresa_id: null,
        accion: "aviso." + action,
        recurso_tipo: "aviso_plataforma",
        recurso_id: row.id,
        request_id: rid,
        fecha: now(),
        motivo: "Gestión de aviso general confirmada por administración",
        detalle: { estado: row.estado, version: row.version, ...extra },
      },
      { transaction: t },
    );
  }
  async function locked(id, t) {
    const row = await m.AvisoPlataforma.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!row) fail(404, "No encontramos este aviso.");
    return row;
  }
  function expiry(value) {
    if (value && new Date(value) <= now())
      fail(400, "El vencimiento debe ser posterior a este momento.");
  }
  const include = {
    model: m.AvisoPlataforma,
    as: "aviso_plataforma",
    required: false,
    attributes: ["id", "titulo", "mensaje", "publicada_en", "vence_en"],
  };
  function feedWhere(a) {
    return {
      usuario_id: a.user.id,
      [Op.or]: [
        { aviso_id: null },
        {
          "$aviso_plataforma.estado$": "publicado",
          "$aviso_plataforma.publicada_en$": { [Op.lte]: now() },
          [Op.or]: [
            { "$aviso_plataforma.vence_en$": null },
            { "$aviso_plataforma.vence_en$": { [Op.gt]: now() } },
          ],
        },
      ],
    };
  }
  return {
    admin,
    include,
    feedWhere,
    // In-app delivery on feed read also covers later registrations/reactivations.
    // Unique user/channel/event makes simultaneous tabs safe without storing recipients in memory.
    async deliver(a) {
      await m.sequelize.query(
        "INSERT INTO notificaciones (usuario_id,tipo,canal,evento_clave,estado,ruta,creada_en,aviso_id) SELECT :usuario, 'aviso_plataforma','interfaz','aviso:' || a.id::text,'pendiente','/mi-espacio?notificaciones=1',a.publicada_en,a.id FROM avisos_plataforma a WHERE a.estado='publicado' AND a.publicada_en<=:ahora AND (a.vence_en IS NULL OR a.vence_en>:ahora) ON CONFLICT (usuario_id,canal,evento_clave) DO NOTHING",
        { replacements: { usuario: a.user.id, ahora: now() } },
      );
    },
    async list(a, page) {
      admin(a);
      const { count, rows } = await m.AvisoPlataforma.findAndCountAll({
        order: [["id", "DESC"]],
        limit: 20,
        offset: (page - 1) * 20,
      });
      return {
        avisos: rows.map(dto),
        total: count,
        pagina: page,
        paginas: Math.max(1, Math.ceil(count / 20)),
      };
    },
    async create(a, data, rid) {
      return manage(a, async (t) => {
        const prior = await m.AvisoPlataforma.findOne({
          where: { autor_id: a.user.id, clave_cliente: data.clave_cliente },
          transaction: t,
        });
        if (prior) {
          if (
            prior.titulo !== data.titulo ||
            prior.mensaje !== data.mensaje ||
            (prior.vence_en?.toISOString() || null) !==
              (data.vence_en ? new Date(data.vence_en).toISOString() : null)
          )
            fail(409, "La clave corresponde a otro borrador.");
          return dto(prior);
        }
        expiry(data.vence_en);
        const row = await m.AvisoPlataforma.create(
          {
            ...data,
            autor_id: a.user.id,
            estado: "borrador",
            version: 1,
            creada_en: now(),
            actualizada_en: now(),
          },
          { transaction: t },
        );
        await audit(a, row, "creado", t, rid);
        return dto(row);
      });
    },
    async edit(a, id, data, rid) {
      return manage(a, async (t) => {
        const row = await locked(id, t);
        if (row.estado !== "borrador" || row.version !== data.version)
          fail(409, "El aviso cambió. Recargá antes de continuar.");
        expiry(data.vence_en);
        await row.update(
          {
            titulo: data.titulo,
            mensaje: data.mensaje,
            vence_en: data.vence_en,
            version: row.version + 1,
            actualizada_en: now(),
          },
          { transaction: t },
        );
        await audit(a, row, "editado", t, rid);
        return dto(row);
      });
    },
    async publish(a, id, data, rid) {
      return manage(a, async (t) => {
        const row = await locked(id, t);
        if (row.estado === "publicado" && row.version === data.version + 1)
          return dto(row);
        if (row.estado !== "borrador" || row.version !== data.version)
          fail(409, "El aviso cambió. Revisá su vista previa.");
        expiry(row.vence_en);
        await row.update(
          {
            estado: "publicado",
            publicada_en: now(),
            version: row.version + 1,
            actualizada_en: now(),
          },
          { transaction: t },
        );
        await audit(a, row, "publicado", t, rid);
        return dto(row);
      });
    },
    async withdraw(a, id, data, rid) {
      return manage(a, async (t) => {
        const row = await locked(id, t);
        if (row.estado === "retirado" && row.version === data.version + 1)
          return dto(row);
        if (row.estado !== "publicado" || row.version !== data.version)
          fail(
            409,
            "Solo se pueden retirar avisos publicados sin cambios pendientes.",
          );
        await row.update(
          {
            estado: "retirado",
            retirada_en: now(),
            version: row.version + 1,
            actualizada_en: now(),
          },
          { transaction: t },
        );
        await audit(a, row, "retirado", t, rid, { motivo: data.motivo });
        return dto(row);
      });
    },
  };
}
module.exports = { createAnnouncementsService };
