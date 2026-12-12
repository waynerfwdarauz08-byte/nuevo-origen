const { createHmac, timingSafeEqual } = require("node:crypto");
const { Op } = require("sequelize");
const { IdentityError } = require("./identity.service");
const TYPES = new Set(["bienvenida", "inicio_sesion", "invitacion_aceptada"]);
const SUBJECT = {
  bienvenida: "Bienvenida a Nuevo Origen",
  inicio_sesion: "Nuevo acceso a tu cuenta de Nuevo Origen",
  invitacion_aceptada: "Tu invitación a Nuevo Origen fue aceptada",
};
const BODY = {
  bienvenida: "Tu cuenta de Nuevo Origen ya está registrada. Si no reconocés este registro, contactá al soporte de la plataforma.",
  inicio_sesion: "Se inició sesión en tu cuenta de Nuevo Origen. Si no fuiste vos, cambiá tu contraseña y solicitá ayuda a la administración.",
  invitacion_aceptada: "Tu invitación a una empresa de Nuevo Origen fue aceptada. Ya podés consultar las funciones que te asignaron.",
};
const deny = () => { throw new IdentityError(403, "WORKFLOW_DENIED", "Solicitud de automatización no autorizada."); };
function createAutomationService(m, mailConfig, { secret = process.env.WORKFLOW_SHARED_SECRET, fetchImpl = fetch, transport, now = () => new Date() } = {}) {
  const enabled = /^[a-f0-9]{64,128}$/i.test(secret || "");
  const sign = (row) => createHmac("sha256", secret).update(`${row.id}:${row.tipo}:${row.intentos}`).digest("hex");
  let sender = transport;
  function getSender() {
    if (sender) return sender;
    if (mailConfig.transport === "gmail_api") sender = require("./gmail-mail-transport").createGmailMailTransport(mailConfig);
    else sender = require("nodemailer").createTransport({
      host: mailConfig.host, port: mailConfig.port, secure: mailConfig.port === 465,
      requireTLS: true, auth: { user: mailConfig.user, pass: mailConfig.password },
      tls: { rejectUnauthorized: true, minVersion: "TLSv1.2" },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
      dnsTimeout: 5000, logger: false, debug: false, disableFileAccess: true, disableUrlAccess: true,
    });
    return sender;
  }
  async function enqueue({ tipo, referencia, usuarioId, transaction }) {
    if (!TYPES.has(tipo)) throw new Error("Evento de automatización no permitido.");
    return m.EventoAutomatizacion.create({
      tipo, referencia, usuario_id: usuarioId, estado: "pendiente", intentos: 0,
      creada_en: now(), proximo_intento: now(),
    }, { transaction });
  }
  async function deliver(payload) {
    if (!enabled || !mailConfig.enabled) throw new IdentityError(503, "WORKFLOW_UNAVAILABLE", "La automatización por correo no está disponible.");
    const { id, tipo, intento, firma } = payload || {};
    if (!/^[1-9]\d{0,17}$/.test(String(id)) || !TYPES.has(tipo) || !Number.isInteger(intento) || !/^[a-f0-9]{64}$/i.test(firma || "")) deny();
    const expected = createHmac("sha256", secret).update(`${id}:${tipo}:${intento}`).digest();
    if (!timingSafeEqual(expected, Buffer.from(firma, "hex"))) deny();
    return m.sequelize.transaction(async (t) => {
      const row = await m.EventoAutomatizacion.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
      if (!row || row.tipo !== tipo || row.intentos !== intento || row.estado !== "procesando") deny();
      const user = await m.Usuario.findByPk(row.usuario_id, { transaction: t });
      if (!user || user.estado !== "activo") {
        await row.update({ estado: "descartado", ultimo_error: "ACCOUNT_INACTIVE", bloqueado_hasta: null }, { transaction: t });
        return { estado: "descartado" };
      }
      const result = await getSender().sendMail({
        from: { name: "Nuevo Origen", address: mailConfig.from }, to: user.correo,
        subject: SUBJECT[tipo], text: BODY[tipo],
        messageId: `<automatizacion-${row.id}@${mailConfig.from.split("@")[1]}>`,
      });
      if (!result.accepted?.some((value) => String(value).toLowerCase() === user.correo.toLowerCase()))
        throw new IdentityError(503, "WORKFLOW_DELIVERY_FAILED", "El correo no fue aceptado por el transporte.");
      await row.update({ estado: "enviado", enviado_en: now(), bloqueado_hasta: null, ultimo_error: null }, { transaction: t });
      return { estado: "enviado" };
    });
  }
  async function dispatchOne(base, eventId = null, { afterId = null } = {}) {
    if (!enabled || !mailConfig.enabled) return false;
    const row = await m.sequelize.transaction(async (t) => {
      const candidate = await m.EventoAutomatizacion.findOne({
        where: {
          ...(eventId ? { id: eventId } : {}),
          ...(afterId !== null ? { id: { [Op.gt]: afterId } } : {}),
          estado: "pendiente",
          intentos: { [Op.lt]: 3 },
          proximo_intento: { [Op.lte]: now() },
        },
        order: [["id", "ASC"]], transaction: t, lock: t.LOCK.UPDATE, skipLocked: true,
      });
      if (!candidate) return null;
      await candidate.update({ estado: "procesando", intentos: candidate.intentos + 1, bloqueado_hasta: new Date(now().getTime() + 60000) }, { transaction: t });
      return { id: String(candidate.id), tipo: candidate.tipo, intentos: candidate.intentos };
    });
    if (!row) return false;
    try {
      const url = new URL(`nuevo-origen-${row.tipo.replaceAll("_", "-")}`, `${base.replace(/\/$/, "")}/`);
      const response = await fetchImpl(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: row.id, tipo: row.tipo, intento: row.intentos, firma: sign(row) }), signal: AbortSignal.timeout(30000), redirect: "error" });
      if (!response.ok) throw new Error("WEBHOOK_FAILED");
      const current = await m.EventoAutomatizacion.findByPk(row.id);
      if (!current || !["enviado", "descartado"].includes(current.estado)) throw new Error("DELIVERY_NOT_CONFIRMED");
      return true;
    } catch {
      await m.EventoAutomatizacion.update({ estado: row.intentos >= 3 ? "fallido" : "pendiente", proximo_intento: new Date(now().getTime() + row.intentos * 60000), bloqueado_hasta: null, ultimo_error: "WORKFLOW_FAILED" }, { where: { id: row.id, estado: "procesando", intentos: row.intentos } });
      return false;
    }
  }
  return { enqueue, deliver, dispatchOne };
}
module.exports = { createAutomationService };
