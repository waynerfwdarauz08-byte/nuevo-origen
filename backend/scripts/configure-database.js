const fs = require("node:fs"),
  path = require("node:path");
const local = path.resolve(__dirname, "../../.local/postgres-local.json"),
  envFile = path.resolve(__dirname, "../.env");
try {
  const cfg = JSON.parse(fs.readFileSync(local));
  if (
    cfg.host !== "127.0.0.1" ||
    cfg.port !== 5433 ||
    cfg.test.database !== "nuevo_origen_test"
  )
    throw Error("Entorno no permitido");
  let content = fs.existsSync(envFile)
    ? fs.readFileSync(envFile, "utf8")
    : fs.readFileSync(path.resolve(__dirname, "../.env.example"), "utf8");
  const values = {};
  for (const [section, prefix] of [
    ["development", "DB_"],
    ["test", "TEST_DB_"],
  ])
    Object.assign(values, {
      [prefix + "DIALECT"]: "postgres",
      [prefix + "HOST"]: cfg.host,
      [prefix + "PORT"]: String(cfg.port),
      [prefix + "NAME"]: cfg[section].database,
      [prefix + "USER"]: cfg[section].user,
      [prefix + "PASSWORD"]: cfg[section].password,
    });
  for (const [key, value] of Object.entries(values)) {
    const lines = content
      .split(/\r?\n/)
      .filter((l) => !l.startsWith(key + "="));
    lines.push(key + "=" + value);
    content = lines.join("\n");
  }
  fs.writeFileSync(envFile, content, { mode: 0o600 });
  console.log(
    "PostgreSQL configurado en backend/.env. Credenciales ocultas; reiniciá el backend. No se modificaron datos.",
  );
} catch {
  console.error("No se configuró la base. Prepará PostgreSQL aislado primero.");
  process.exitCode = 1;
}
