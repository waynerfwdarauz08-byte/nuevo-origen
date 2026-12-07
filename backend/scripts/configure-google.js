const fs = require("node:fs/promises"),
  path = require("node:path"),
  readline = require("node:readline/promises");
const { updateEnv } = require("./configure-groq");
async function configure() {
  if (!process.stdin.isTTY) throw Error("Usar una terminal interactiva.");
  const file = path.resolve(__dirname, "../.env"),
    before = await fs.readFile(file, "utf8");
  const terminal = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    console.log(
      "Configuración local de Google. No ingresés contraseñas ni secretos de cliente.",
    );
    const value = (
      await terminal.question(
        "ID de cliente web (termina en .apps.googleusercontent.com; vacío para desactivar): ",
      )
    ).trim();
    if (value && !/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(value))
      throw Error("ID no válido.");
    if ((await fs.readFile(file, "utf8")) !== before)
      throw Error("El archivo cambió; repetí la configuración.");
    await fs.writeFile(file, updateEnv(before, { GOOGLE_CLIENT_ID: value }), {
      mode: 0o600,
    });
    console.log(
      value
        ? "Google configurado localmente. Reiniciá el backend y realizá la prueba real."
        : "Google desactivado. Reiniciá el backend.",
    );
  } finally {
    terminal.close();
  }
}
if (require.main === module)
  configure().catch(() => {
    console.error(
      "No se guardó la configuración. Revisá el ID de cliente web y que backend/.env exista; no compartas su contenido.",
    );
    process.exitCode = 1;
  });
