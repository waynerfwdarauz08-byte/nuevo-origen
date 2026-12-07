const {
  randomBytes,
  createHash,
  createCipheriv,
  createDecipheriv,
} = require("node:crypto");
const { Op } = require("sequelize");
const digest = (v) => createHash("sha256").update(v).digest("hex");
function createRecoveryMailService(m, config = { enabled: false }, transport) {
  function encrypt(value) {
    const iv = randomBytes(12),
      cipher = createCipheriv(
        "aes-256-gcm",
        Buffer.from(config.key, "base64"),
        iv,
      );
    cipher.setAAD(Buffer.from("nuevo-origen:recuperacion:v1"));
    const bytes = Buffer.concat([
      cipher.update(JSON.stringify(value), "utf8"),
      cipher.final(),
    ]);
    return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString("base64");
  }
  function decrypt(value) {
    const bytes = Buffer.from(value, "base64"),
      cipher = createDecipheriv(
        "aes-256-gcm",
        Buffer.from(config.key, "base64"),
        bytes.subarray(0, 12),
      );
    cipher.setAAD(Buffer.from("nuevo-origen:recuperacion:v1"));
    cipher.setAuthTag(bytes.subarray(12, 28));
    return JSON.parse(
      Buffer.concat([
        cipher.update(bytes.subarray(28)),
        cipher.final(),
      ]).toString("utf8"),
    );
  }
  let sender = transport;
  const tx = (work) => m.sequelize.transaction(work);
  async function discard(row, t, state = "descartado") {
    await row.update(
      { estado: state, contenido_cifrado: null, bloqueado_hasta: null },
      { transaction: t },
    );
    return null;
  }
  return {
    async request(email) {
      if (!config.enabled)
        return {
          correo_disponible: false,
          correo_enviado: false,
          aviso:
            "La recuperación por correo todavía no está disponible. Podés usar Google si ya lo vinculaste o solicitar ayuda a la administración.",
        };
      await m.CorreoRecuperacion.create({
        contenido_cifrado: encrypt({ correo: email }),
        estado: "pendiente",
        intentos: 0,
        creada_en: new Date(),
        proximo_intento: new Date(),
      });
      return {
        correo_disponible: true,
        correo_enviado: false,
        aviso:
          "Recibimos tu solicitud. Si el correo corresponde a una cuenta activa, recibirás un enlace para elegir una nueva contraseña. Revisá también la carpeta de spam.",
      };
    },
    async processOne(jobId) {
      if (!config.enabled) return false;
      const row = await tx(async (t) => {
        const job = await m.CorreoRecuperacion.findOne({
          where: {
            ...(jobId ? { id: jobId } : {}),
            [Op.or]: [
              {
                estado: "pendiente",
                intentos: { [Op.lt]: 3 },
                proximo_intento: { [Op.lte]: new Date() },
              },
              {
                estado: "procesando",
                bloqueado_hasta: { [Op.lte]: new Date() },
              },
            ],
          },
          order: [["id", "ASC"]],
          transaction: t,
          lock: t.LOCK.UPDATE,
          skipLocked: true,
        });
        if (!job) return null;
        if (job.intentos >= 3) {
          if (job.token_accion_id)
            await m.TokenAccion.update(
              { revocado_en: new Date() },
              {
                where: { id: job.token_accion_id, usado_en: null },
                transaction: t,
              },
            );
          return discard(job, t, "fallido");
        }
        await job.update(
          {
            estado: "procesando",
            intentos: job.intentos + 1,
            bloqueado_hasta: new Date(Date.now() + 300000),
          },
          { transaction: t },
        );
        return job;
      });
      if (!row) return false;
      try {
        const payload = await tx(async (t) => {
          const job = await m.CorreoRecuperacion.findByPk(row.id, {
            transaction: t,
            lock: t.LOCK.UPDATE,
          });
          if (Date.now() - new Date(job.creada_en).getTime() > 3600000)
            return discard(job, t);
          const data = decrypt(job.contenido_cifrado);
          const initial = await m.Usuario.findOne({
            where: { correo: data.correo, estado: "activo" },
            transaction: t,
          });
          if (!initial) return discard(job, t);
          if (
            initial.empresa_id &&
            !(await m.Empresa.findOne({
              where: { id: initial.empresa_id, estado: "activa" },
              transaction: t,
              lock: t.LOCK.UPDATE,
            }))
          )
            return discard(job, t);
          const user = await m.Usuario.findByPk(initial.id, {
            transaction: t,
            lock: t.LOCK.UPDATE,
          });
          if (user.estado !== "activo" || user.correo !== data.correo)
            return discard(job, t);
          if (job.token_accion_id) {
            const token = await m.TokenAccion.findByPk(job.token_accion_id, {
              transaction: t,
            });
            if (
              !token ||
              token.usado_en ||
              token.revocado_en ||
              token.vence_en <= new Date()
            )
              return discard(job, t);
            return data;
          }
          const recent = await m.TokenAccion.findOne({
            where: { usuario_id: user.id, tipo: "recuperacion" },
            order: [["id", "DESC"]],
            transaction: t,
          });
          if (
            recent &&
            !recent.usado_en &&
            !recent.revocado_en &&
            new Date(recent.created_at).getTime() > Date.now() - 300000
          )
            return discard(job, t);
          await m.TokenAccion.update(
            { revocado_en: new Date() },
            {
              where: {
                usuario_id: user.id,
                tipo: "recuperacion",
                usado_en: null,
                revocado_en: null,
              },
              transaction: t,
            },
          );
          const token = randomBytes(32).toString("hex");
          const record = await m.TokenAccion.create(
            {
              usuario_id: user.id,
              tipo: "recuperacion",
              token_hash: digest(token),
              vence_en: new Date(Date.now() + 3600000),
            },
            { transaction: t },
          );
          const result = { correo: data.correo, token };
          await job.update(
            { token_accion_id: record.id, contenido_cifrado: encrypt(result) },
            { transaction: t },
          );
          return result;
        });
        if (!payload) return true;
        if (!sender && config.transport === "gmail_api") sender = require("./gmail-mail-transport").createGmailMailTransport(config);
        if (!sender)
          sender = require("nodemailer").createTransport({
            host: config.host,
            port: config.port,
            secure: config.port === 465,
            requireTLS: true,
            auth: { user: config.user, pass: config.password },
            tls: { rejectUnauthorized: true, minVersion: "TLSv1.2" },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 20000,
            dnsTimeout: 5000,
            logger: false,
            debug: false,
            disableFileAccess: true,
            disableUrlAccess: true,
          });
        const result = await sender.sendMail({
          from: { name: "Nuevo Origen", address: config.from },
          to: payload.correo,
          subject: "Elegí una nueva contraseña — Nuevo Origen",
          messageId: `<recuperacion-${row.id}@${config.from.split("@")[1]}>`,
          text: `Recibimos una solicitud para recuperar tu acceso a Nuevo Origen.\n\nElegí una nueva contraseña desde este enlace, válido durante una hora y de uso único:\n${config.origin}/restablecer#token=${payload.token}\n\nSi no lo solicitaste, ignorá este mensaje. Nunca compartas el enlace ni tu contraseña.`,
        });
        if (
          !result.accepted?.some(
            (v) => String(v).toLowerCase() === payload.correo,
          )
        )
          throw Error("NOT_ACCEPTED");
        await m.CorreoRecuperacion.update(
          {
            estado: "enviado",
            contenido_cifrado: null,
            bloqueado_hasta: null,
            enviada_en: new Date(),
            ultimo_error: null,
          },
          {
            where: { id: row.id, estado: "procesando", intentos: row.intentos },
          },
        );
      } catch {
        await tx(async (t) => {
          const job = await m.CorreoRecuperacion.findByPk(row.id, {
            transaction: t,
            lock: t.LOCK.UPDATE,
          });
          if (job.intentos !== row.intentos || job.estado !== "procesando")
            return;
          const final = job.intentos >= 3;
          await job.update(
            {
              estado: final ? "fallido" : "pendiente",
              contenido_cifrado: final ? null : job.contenido_cifrado,
              bloqueado_hasta: null,
              proximo_intento: new Date(Date.now() + job.intentos * 60000),
              ultimo_error: "DELIVERY_FAILED",
            },
            { transaction: t },
          );
          if (final && job.token_accion_id)
            await m.TokenAccion.update(
              { revocado_en: new Date() },
              {
                where: { id: job.token_accion_id, usado_en: null },
                transaction: t,
              },
            );
        });
      }
      return true;
    },
  };
}
module.exports = { createRecoveryMailService };
