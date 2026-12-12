const models = require("../src/models");
const { readSecurity } = require("../src/config/security");
const { createAutomationService } = require("../src/services/automation.service");
const eventArg = process.argv.slice(2).find((arg) => arg.startsWith("--event-id="));
const eventId = eventArg ? eventArg.slice("--event-id=".length) : null;
if (eventId && !/^[1-9]\d{0,17}$/.test(eventId))
  throw new Error("--event-id debe ser un identificador positivo válido.");
const base = process.env.N8N_WEBHOOK_BASE || "";
let url;
try { url = new URL(base); } catch { throw new Error("Configurar N8N_WEBHOOK_BASE."); }
if (url.username || url.password || url.search || url.hash || !url.pathname.endsWith("/webhook") ||
    (process.env.NODE_ENV === "production" ? url.protocol !== "https:" : !["127.0.0.1", "localhost"].includes(url.hostname)))
  throw new Error("N8N_WEBHOOK_BASE debe apuntar a un webhook autorizado.");
if (!/^[a-f0-9]{64,128}$/i.test(process.env.WORKFLOW_SHARED_SECRET || ""))
  throw new Error("Configurar WORKFLOW_SHARED_SECRET fuera de Git.");
const security = readSecurity();
if (!security.mail.enabled) throw new Error("El correo debe estar configurado y habilitado.");
const service = createAutomationService(models, security.mail);
async function run() {
  await models.sequelize.authenticate();
  if (eventId) {
    const processed = await service.dispatchOne(base, eventId);
    if (!processed) {
      process.stderr.write("El evento indicado no estaba listo para procesar.\n");
      process.exitCode = 2;
    } else {
      process.stdout.write("El evento indicado se procesó; revisar su estado en la cola.\n");
    }
    return;
  }
  do {
    await service.dispatchOne(base);
    if (process.argv.includes("--once")) break;
    await new Promise((resolve) => setTimeout(resolve, 5000));
  } while (true);
}
run().catch(() => { process.stderr.write("El trabajador de automatizaciones se detuvo; revisar configuración y conectividad.\n"); process.exitCode = 1; })
  .finally(() => models.sequelize.close());
