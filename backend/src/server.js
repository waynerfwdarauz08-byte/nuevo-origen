const { readConfig } = require("./config/env");
const database = require("./config/database");
const { createApp } = require("./app");
const config = readConfig();
const security = require("./config/security").readSecurity();
const models = require("./models");
let stopMail = async () => {};
let stopAutomation = async () => {};
let server;
async function start() {
  if (config.mode === "production") {
    await database.authenticate();
    await require("./services/object-storage.service")
      .createObjectStorage()
      .verify();
  }
  stopMail = security.mail.enabled
    ? require("./services/mail-worker").startMailWorker(
        require("./services/recovery-mail.service").createRecoveryMailService(
          models,
          security.mail,
        ),
      )
    : async () => {};
  stopAutomation = await require("./services/automation-worker")
    .startAutomationWorker(models, security.mail);
  server = createApp({ database, security, models }).listen(
    config.port,
    config.host,
    () =>
      console.log(
        config.mode === "production"
          ? "API iniciada en entorno productivo."
          : `API local: http://${config.host}:${config.port}`,
      ),
  );
}
start().catch(async () => {
  console.error(
    "BOOT_FAILED: revisar configuración, PostgreSQL y almacenamiento privado. No compartir secretos o errores del proveedor.",
  );
  await database.close();
  process.exitCode = 1;
});
async function close() {
  if (!server) return;
  server.close(async () => {
    await stopAutomation();
    await stopMail();
    await database.close();
    process.exit(0);
  });
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
