async function run() {
  const config = require("../src/config/security").readSecurity().mail;
  if (!config.enabled) {
    console.log(
      "Correo desactivado. Falta elegir/configurar el servicio; no se enviaron mensajes.",
    );
    return;
  }
  if (config.transport === "gmail_api") {
    await require("../src/services/gmail-mail-transport").createGmailMailTransport(config).verify();
    console.log("Autorización Gmail API verificada. No se envió correo; falta comprobar entrega real y estado productivo del consentimiento Google.");
    return;
  }
  const transport = require("nodemailer").createTransport({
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
  });
  try {
    await transport.verify();
    console.log(
      "Conexión TLS y autenticación SMTP verificadas. No se envió correo; falta comprobar remitente y entrega real.",
    );
  } finally {
    transport.close();
  }
}
run().catch(() => {
  console.error(
    "No se verificó el servicio de correo. Revisá los datos y la autorización del proveedor; no compartas claves ni logs SMTP.",
  );
  process.exitCode = 1;
});
