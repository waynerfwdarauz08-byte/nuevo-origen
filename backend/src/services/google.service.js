const { createHash, randomBytes } = require("node:crypto");
const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");
const { IdentityError } = require("./identity.service");
const hash = (v) => createHash("sha256").update(v).digest("hex");
const fail = () => {
  throw new IdentityError(
    401,
    "GOOGLE_INVALID",
    "No pudimos verificar el acceso con Google. Volvé a intentarlo.",
  );
};
function createGoogleService(m, config, identity, verify) {
  function enabled() {
    if (!config.googleClientId)
      throw new IdentityError(
        503,
        "GOOGLE_DISABLED",
        "El acceso con Google todavía no está habilitado.",
      );
  }
  async function claims(credential, nonce) {
    enabled();
    if (!/^[a-f0-9]{64}$/.test(nonce || "")) fail();
    const value = await verify(credential);
    if (value.nonce !== nonce) fail();
    return value;
  }
  async function challenge(
    nonce,
    purpose,
    userId,
    transaction,
    consume = true,
  ) {
    const row = await m.DesafioGoogle.findByPk(hash(nonce), {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (
      !row ||
      row.finalidad !== purpose ||
      String(row.usuario_id || "") !== String(userId || "") ||
      row.usada_en ||
      row.vence_en <= new Date()
    )
      fail();
    if (consume) await row.update({ usada_en: new Date() }, { transaction });
  }
  async function audit(user, action, transaction, requestId) {
    await m.Auditoria.create(
      {
        actor_id: user.id,
        empresa_id: user.empresa_id,
        accion: action,
        recurso_tipo: "usuario",
        recurso_id: user.id,
        request_id: requestId,
        fecha: new Date(),
        motivo: "Confirmación de acceso propio",
        detalle: { proveedor: "google" },
      },
      { transaction },
    );
  }
  return {
    async start(purpose, auth) {
      enabled();
      const nonce = randomBytes(32).toString("hex");
      await m.DesafioGoogle.create({
        hash: hash(nonce),
        finalidad: purpose,
        usuario_id: auth?.user.id || null,
        vence_en: new Date(Date.now() + 600000),
      });
      return { nonce, client_id: config.googleClientId };
    },
    async login(credential, nonce) {
      const p = await claims(credential, nonce);
      const link = await m.IdentidadGoogle.findByPk(p.subject);
      if (!link) {
        await m.sequelize.transaction((t) =>
          challenge(nonce, "acceso", null, t, false),
        );
        return {
          registro_requerido: true,
          perfil: { nombre: p.name, correo: p.email },
        };
      }
      return m.sequelize.transaction(async (t) => {
        const initial = await m.Usuario.findByPk(link.usuario_id, {
          transaction: t,
        });
        if (!initial) fail();
        if (initial.empresa_id) {
          const company = await m.Empresa.findOne({
            where: { id: initial.empresa_id, estado: "activa" },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });
          if (!company) fail();
        }
        const user = await m.Usuario.findByPk(link.usuario_id, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        const current = await m.IdentidadGoogle.findByPk(p.subject, {
          transaction: t,
        });
        if (
          user?.estado !== "activo" ||
          !current ||
          String(current.usuario_id) !== String(user.id)
        )
          fail();
        await challenge(nonce, "acceso", null, t);
        return identity.issue(user, t);
      });
    },
    async register(credential, nonce, data, requestId) {
      const p = await claims(credential, nonce);
      if (data.usuario.correo !== p.email)
        throw new IdentityError(
          400,
          "GOOGLE_EMAIL",
          "Usá el correo que confirmaste con Google.",
        );
      return m.sequelize.transaction(async (t) => {
        await challenge(nonce, "acceso", null, t);
        return identity.register(data, {
          transaction: t,
          beforeIssue: async (user, transaction) => {
            await m.IdentidadGoogle.create(
              {
                sujeto: p.subject,
                usuario_id: user.id,
                vinculada_en: new Date(),
              },
              { transaction },
            );
            await audit(user, "google.vinculado", transaction, requestId);
          },
        });
      });
    },
    async status(auth) {
      return {
        vinculada: !!(await m.IdentidadGoogle.findOne({
          where: { usuario_id: auth.user.id },
        })),
      };
    },
    async link(auth, credential, nonce, password, requestId) {
      try {
        const p = await claims(credential, nonce);
        return await identity.editProfile(
          auth,
          null,
          async (user, company, t) => {
            const secret = await m.Usuario.unscoped().findByPk(user.id, {
              transaction: t,
            });
            if (
              !(await bcrypt.compare(password, secret.password_hash)) ||
              p.email !== user.correo
            )
              fail();
            await challenge(nonce, "vincular", user.id, t);
            await m.IdentidadGoogle.create(
              {
                sujeto: p.subject,
                usuario_id: user.id,
                vinculada_en: new Date(),
              },
              { transaction: t },
            );
            await audit(user, "google.vinculado", t, requestId);
            return { vinculada: true };
          },
        );
      } catch (e) {
        if (e instanceof IdentityError && e.code === "GOOGLE_INVALID")
          e.status = 400;
        if (e.name === "SequelizeUniqueConstraintError")
          throw new IdentityError(
            409,
            "GOOGLE_LINK_EXISTS",
            "No pudimos vincular esta cuenta. Revisá tus accesos vinculados.",
          );
        throw e;
      }
    },
    async unlink(auth, password, requestId) {
      return identity.editProfile(auth, null, async (user, company, t) => {
        const secret = await m.Usuario.unscoped().findByPk(user.id, {
          transaction: t,
        });
        if (!(await bcrypt.compare(password, secret.password_hash)))
          throw new IdentityError(
            400,
            "ACCOUNT_OPERATION",
            "No pudimos confirmar la operación. Revisá la contraseña.",
          );
        await m.IdentidadGoogle.destroy({
          where: { usuario_id: user.id },
          transaction: t,
        });
        await m.Sesion.update(
          { revocada_en: new Date() },
          {
            where: {
              usuario_id: user.id,
              id: { [Op.ne]: auth.session.id },
              revocada_en: null,
            },
            transaction: t,
          },
        );
        await audit(user, "google.desvinculado", t, requestId);
        return { vinculada: false };
      });
    },
  };
}
module.exports = { createGoogleService };
