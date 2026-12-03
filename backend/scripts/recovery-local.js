require("dotenv").config({ quiet: true });
const fs = require("node:fs/promises"),
  path = require("node:path"),
  { randomBytes } = require("node:crypto"),
  { spawnSync } = require("node:child_process"),
  { Sequelize } = require("sequelize");
const root = path.resolve(__dirname, "../.."),
  local = path.join(root, ".local"),
  service = require("../src/services/recovery.service");
async function run() {
  const [action, archive] = process.argv.slice(2),
    opened = [];
  try {
    const config = require("../src/config/env").readConfig();
    if (
      config.mode !== "development" ||
      config.database.dialect !== "postgres" ||
      config.database.port !== 5433
    )
      throw Error("Entorno no autorizado");
    if (action === "backup") {
      const db = new Sequelize(config.database);
      opened.push(db);
      const snapshot = await service.capture(db),
        file = await service.save(snapshot);
      console.log(
        JSON.stringify({
          respaldo: path.relative(root, file),
          cifrado: "AES-256-GCM",
          tablas: Object.keys(snapshot.tablas).length,
          filas: Object.values(snapshot.tablas).reduce(
            (n, t) => n + t.count,
            0,
          ),
          archivos: snapshot.archivos.length,
        }),
      );
      return;
    }
    if (action !== "restore-postgres" || !archive)
      throw Error("Usar backup o restore-postgres");
    const snapshot = await service.load(path.resolve(root, archive)),
      cfg = JSON.parse(
        await fs.readFile(path.join(local, "postgres-local.json")),
      );
    const name = "nuevo_origen_restore_" + randomBytes(6).toString("hex");
    const manager = new Sequelize({
      dialect: "postgres",
      host: cfg.host,
      port: cfg.port,
      database: cfg.admin.database,
      username: cfg.admin.user,
      password: cfg.admin.password,
      logging: false,
    });
    opened.push(manager);
    await manager.query(
      'CREATE DATABASE "' + name + '" OWNER "' + cfg.development.user + '"',
    );
    await manager.query('REVOKE ALL ON DATABASE "' + name + '" FROM PUBLIC');
    const env = {
      ...process.env,
      NODE_ENV: "development",
      DB_DIALECT: "postgres",
      DB_HOST: cfg.host,
      DB_PORT: String(cfg.port),
      DB_NAME: name,
      DB_USER: cfg.development.user,
      DB_PASSWORD: cfg.development.password,
    };
    const result = spawnSync(
      process.execPath,
      [
        path.resolve(__dirname, "../node_modules/sequelize-cli/lib/sequelize"),
        "db:migrate",
      ],
      {
        cwd: path.resolve(__dirname, ".."),
        env,
        windowsHide: true,
        stdio: "pipe",
      },
    );
    if (result.status !== 0) throw Error("Migración falló");
    const db = new Sequelize({
      ...config.database,
      database: name,
      username: cfg.development.user,
      password: cfg.development.password,
    });
    opened.push(db);
    await service.insert(db, snapshot, { bootstrapConfiguration: true });
    const compared = await service.compare(db, snapshot);
    if (!compared.coinciden) throw Error("Comparación falló");
    const files = await service.restoreFiles(
      snapshot,
      path.join(local, "restored-files", name),
    );
    await db.transaction(async (transaction) => {
      await db.query(
        "UPDATE sesiones SET revocada_en=CURRENT_TIMESTAMP WHERE revocada_en IS NULL",
        { transaction },
      );
      await db.query(
        "UPDATE tokens_accion SET revocado_en=CURRENT_TIMESTAMP WHERE revocado_en IS NULL AND usado_en IS NULL",
        { transaction },
      );
      await db.query(
        "UPDATE invitaciones SET estado='revocada' WHERE estado='pendiente'",
        { transaction },
      );
    });
    const report = {
      destino: name,
      ...compared,
      archivos_verificados: files,
      origen_conservado: true,
      accesos_revocados_en_copia: true,
      backend_activo: "postgres",
    };
    await fs.mkdir(path.join(local, "recovery-reports"), { recursive: true });
    await fs.writeFile(
      path.join(local, "recovery-reports", name + ".json"),
      JSON.stringify(report, null, 2),
    );
    console.log(JSON.stringify(report));
  } finally {
    for (const db of opened.reverse()) await db.close();
  }
}
run().catch(() => {
  console.error(
    "No se completó la recuperación. La base original se conserva; revisar configuración sin compartir credenciales.",
  );
  process.exitCode = 1;
});
