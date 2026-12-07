const fs = require("node:fs/promises");
const path = require("node:path");
const readline = require("node:readline");
const { Writable } = require("node:stream");
const dotenv = require("dotenv");
const { updateEnv } = require("./configure-groq");
const { readObjectStorage } = require("../src/config/object-storage");
const {
  createObjectStorage,
} = require("../src/services/object-storage.service");
async function configureStorage(
  key,
  {
    envFile = path.resolve(__dirname, "../.env.production"),
    reportFile = path.resolve(
      __dirname,
      "../../.local/supabase-storage-check.json",
    ),
    fetcher = fetch,
  } = {},
) {
  if (typeof key !== "string" || !/^sb_secret_[A-Za-z0-9_-]{20,}$/.test(key))
    throw Error("KEY_FORMAT");
  const before = await fs.readFile(envFile, "utf8");
  const current = dotenv.parse(before);
  const values = { SUPABASE_SECRET_KEY: key, SUPABASE_SERVICE_ROLE_KEY: "" };
  const config = readObjectStorage({ ...current, ...values });
  if (config.provider !== "supabase") throw Error("TARGET_CHANGED");
  const target = config.url,
    bucket = config.bucket;
  const project = new URL(target).hostname.split(".")[0];
  if (
    !current.DB_USER?.endsWith("." + project) &&
    current.DB_HOST !== "db." + project + ".supabase.co"
  )
    throw Error("TARGET_CHANGED");
  try {
    await createObjectStorage(config, fetcher).verify();
  } catch {
    throw Error("BUCKET_CHECK_FAILED");
  }
  let denied;
  try {
    const response = await fetcher(target + "/storage/v1/bucket/" + bucket, {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    denied = [401, 403, 404].includes(response.status);
    if (response.status === 400) {
      const body = await response.json();
      denied =
        body.code === "InvalidRequest" &&
        typeof body.message === "string" &&
        /^headers must have required property ['"]authorization['"]$/.test(
          body.message,
        );
    }
  } catch {
    throw Error("ANONYMOUS_CHECK_FAILED");
  }
  if (!denied) throw Error("ANONYMOUS_CHECK_FAILED");
  if ((await fs.readFile(envFile, "utf8")) !== before)
    throw Error("ENV_CHANGED");
  await fs.writeFile(envFile, updateEnv(before, values), { mode: 0o600 });
  const report = {
    fecha: new Date().toISOString(),
    proveedor: "supabase",
    bucket,
    tipo_clave: "secret",
    bucket_privado_verificado: true,
    metadatos_anonimos_denegados: true,
    configuracion_guardada: true,
    archivos_subidos: 0,
    archivos_locales_modificados: false,
    escritura_descarga_archivos_verificada: false,
    alcance: "consulta_autenticada_de_bucket_y_denegacion_anonima_de_metadatos",
  };
  await fs.writeFile(reportFile, JSON.stringify(report, null, 2), {
    mode: 0o600,
  });
  return report;
}
async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error("TTY");
  console.log(
    "Configuracion privada de Supabase Storage. No se subiran ni eliminaran archivos.",
  );
  console.log(
    "Copia Secret key (sb_secret_...) del proyecto nuevo-origen; no uses contrasena de base ni Publishable key.",
  );
  const output = new Writable({
    write(chunk, encoding, done) {
      done();
    },
  });
  const rl = readline.createInterface({
    input: process.stdin,
    output,
    terminal: true,
    historySize: 0,
  });
  let key;
  try {
    process.stdout.write("Secret key de Supabase (oculta): ");
    key = await new Promise((resolve, reject) => {
      rl.once("SIGINT", () => reject(Error("CANCELLED")));
      rl.question("", (answer) => resolve(answer.trim()));
    });
    process.stdout.write("\n");
  } finally {
    rl.close();
  }
  await configureStorage(key);
  key = undefined;
  console.log(
    "Storage configurado: bucket privado verificado y acceso anonimo a metadatos denegado.",
  );
  console.log(
    "Clave guardada en backend/.env.production sin mostrarla. La pagina local y sus archivos se conservan.",
  );
  console.log(
    "Todavia falta verificar carga/descarga autorizada real y el despliegue; no se enviaron archivos.",
  );
}
if (require.main === module)
  main().catch((error) => {
    const messages = {
      KEY_FORMAT:
        "La clave debe ser Secret key y empezar con sb_secret_. No se guardo una clave nueva.",
      TARGET_CHANGED:
        "El destino no coincide con el proyecto previsto. No se modifico la configuracion.",
      BUCKET_CHECK_FAILED:
        "No se verifico el bucket privado. Revisa que la clave sea de nuevo-origen y que exista nuevo-origen-privado. No compartas la clave.",
      ANONYMOUS_CHECK_FAILED:
        "No se completo la comprobacion de acceso anonimo. No se guardo la clave nueva.",
      ENV_CHANGED:
        "El archivo cambio durante la configuracion. No se sobrescribieron los cambios.",
      TTY: "Ejecuta este asistente directamente en tu terminal PowerShell.",
      CANCELLED: "Configuracion cancelada; no se guardo la clave nueva.",
    };
    console.error(
      messages[error.message] ||
        "Configuracion no completada. No compartas claves ni archivos .env.",
    );
    process.exitCode = 1;
  });
module.exports = { configureStorage };
