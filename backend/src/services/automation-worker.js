const { Op } = require("sequelize");
const { createAutomationService } = require("./automation.service");

function readWebhookBase(env = process.env) {
  let url;
  try {
    url = new URL(env.N8N_WEBHOOK_BASE || "");
  } catch {
    return null;
  }
  const allowedHost = env.NODE_ENV === "production"
    ? url.protocol === "https:"
    : ["127.0.0.1", "localhost"].includes(url.hostname);
  if (
    !allowedHost || url.username || url.password || url.search || url.hash ||
    !url.pathname.replace(/\/$/, "").endsWith("/webhook")
  ) return null;
  return url.toString().replace(/\/$/, "");
}

async function startAutomationWorker(models, mailConfig, {
  env = process.env,
  intervalMs = 5000,
  createService = createAutomationService,
  logger = console,
} = {}) {
  const base = readWebhookBase(env);
  const secret = env.WORKFLOW_SHARED_SECRET || "";
  if (!mailConfig?.enabled || !base || !/^[a-f0-9]{64,128}$/i.test(secret)) {
    logger.warn("Automatizaciones n8n locales no iniciadas: falta configuración.");
    return async () => {};
  }

  const service = createService(models, mailConfig, { secret });
  let stopped = false;
  let running = null;
  let timer;

  async function tick() {
    if (stopped || running) return;
    running = service.dispatchOne(base, null, { afterId: highWaterMark })
      .catch(() => {
        logger.error("Automatizaciones n8n: no se completó un evento nuevo; se reintentará.");
      })
      .finally(() => { running = null; });
    await running;
  }

  let highWaterMark;
  try {
    const latest = await models.EventoAutomatizacion.max("id");
    highWaterMark = latest === null ? 0 : Number(latest);
  } catch {
    stopped = true;
    logger.error("Automatizaciones n8n locales no pudieron iniciar; revisar PostgreSQL.");
    return async () => {};
  }
  timer = setInterval(() => { void tick(); }, intervalMs);
  timer.unref();
  logger.info("Automatizaciones n8n locales activas para eventos nuevos.");

  return async () => {
    stopped = true;
    clearInterval(timer);
    if (running) await running;
  };
}

module.exports = { readWebhookBase, startAutomationWorker };
