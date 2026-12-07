const fs = require("node:fs/promises"),
  path = require("node:path"),
  readline = require("node:readline"),
  { Writable } = require("node:stream"),
  { randomBytes } = require("node:crypto"),
  dotenv = require("dotenv");
const { updateEnv } = require("./configure-groq");
async function run() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error("TTY");
  const file = path.resolve(__dirname, "../.env"),
    before = await fs.readFile(file, "utf8"),
    current = dotenv.parse(before);
  let hidden = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const terminal = readline.createInterface({
    input: process.stdin,
    output,
    terminal: true,
    historySize: 0,
  });
  const ask = (label, secret = false) =>
    new Promise((resolve) => {
      if (secret) {
        process.stdout.write(label);
        hidden = true;
      }
      terminal.question(secret ? "" : label, (value) => {
        hidden = false;
        if (secret) process.stdout.write("\n");
        resolve(secret ? value : value.trim());
      });
    });
  try {
    console.log(
      "Configurar correo SMTP local. No se enviarán mensajes en este paso. Usá credenciales del servicio de correo, no el ID de Google.",
    );
    const enabled =
      (
        await ask(
          "¿Activar recuperación por correo? Escribí SI (cualquier otra respuesta la desactiva): ",
        )
      ).toUpperCase() === "SI";
    const values = { MAIL_ENABLED: String(enabled) };
    if (enabled) {
      values.SMTP_HOST = await ask("Servidor SMTP: ");
      values.SMTP_PORT = await ask("Puerto TLS (465 o 587): ");
      values.SMTP_USER = await ask("Usuario SMTP: ");
      values.SMTP_PASSWORD = await ask(
        "Contraseña o clave SMTP (oculta): ",
        true,
      );
      values.SMTP_FROM = await ask(
        "Correo remitente autorizado por el proveedor: ",
      );
      values.MAIL_OUTBOX_KEY =
        current.MAIL_OUTBOX_KEY || randomBytes(32).toString("base64");
      require("../src/config/mail").readMailConfig(
        values,
        (current.APP_ORIGINS || "http://127.0.0.1:5173").split(",")[0],
      );
    }
    if ((await fs.readFile(file, "utf8")) !== before) throw Error("CHANGED");
    await fs.writeFile(file, updateEnv(before, values), { mode: 0o600 });
    console.log(
      enabled
        ? "Configuración guardada sin mostrar secretos. Reiniciá el backend; comprobá conexión con npm run mail:check antes de solicitar recuperación."
        : "Correo desactivado. Reiniciá el backend. Se conservan las claves para no perder acceso a trabajos pendientes.",
    );
  } finally {
    hidden = false;
    terminal.close();
  }
}
if (require.main === module)
  run().catch(() => {
    console.error(
      "No se completó la configuración. Revisá los datos SMTP y backend/.env sin compartir su contenido.",
    );
    process.exitCode = 1;
  });
