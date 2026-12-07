const { Sequelize, QueryTypes } = require("sequelize");
async function run() {
  const env = { ...process.env, NODE_ENV: "production" },
    checks = [],
    connected = process.argv.includes("--connect");
  let config, security, storage;
  for (const [name, read] of [
    [
      "PostgreSQL productivo y CA TLS",
      () => {
        config = require("../src/config/env").readConfig(env);
      },
    ],
    [
      "Cookies, origen HTTPS y secretos",
      () => {
        security = require("../src/config/security").readSecurity(env);
      },
    ],
    [
      "Almacenamiento persistente privado",
      () => {
        storage = require("../src/config/object-storage").readObjectStorage(
          env,
        );
      },
    ],
  ]) {
    try {
      read();
      checks.push({ control: name, resultado: "configurado" });
    } catch {
      checks.push({ control: name, resultado: "pendiente" });
    }
  }
  checks.push({
    control: "Correo productivo Gmail API",
    resultado:
      security?.mail?.enabled && security.mail.transport === "gmail_api"
        ? "configurado"
        : "pendiente",
  });
  if (connected && config && security && storage?.provider === "supabase") {
    const db = new Sequelize(config.database);
    try {
      const rows = await db.query(
        "SELECT r.rolsuper, r.rolbypassrls, r.rolcreatedb, r.rolcreaterole, s.ssl FROM pg_roles r JOIN pg_stat_ssl s ON s.pid = pg_backend_pid() WHERE r.rolname = current_user",
        { type: QueryTypes.SELECT },
      );
      checks.push({
        control: "TLS real y rol SQL sin privilegios administrativos",
        resultado:
          rows[0]?.ssl &&
          !rows[0].rolsuper &&
          !rows[0].rolbypassrls &&
          !rows[0].rolcreatedb &&
          !rows[0].rolcreaterole
            ? "verificado"
            : "pendiente",
      });
      const tables = await require("./generate-production-sql").inventory();
      const unsafe = await db.query(
        "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN (:tables) AND (tableowner = current_user OR NOT rowsecurity OR has_table_privilege('anon', quote_ident(schemaname)||'.'||quote_ident(tablename), 'SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege('authenticated', quote_ident(schemaname)||'.'||quote_ident(tablename), 'SELECT,INSERT,UPDATE,DELETE'))",
        {
          replacements: { tables: tables.map((t) => t.name) },
          type: QueryTypes.SELECT,
        },
      );
      const present = await db.query(
        "SELECT count(*)::int AS total FROM pg_tables WHERE schemaname = 'public' AND tablename IN (:tables)",
        {
          replacements: { tables: tables.map((t) => t.name) },
          type: QueryTypes.SELECT,
        },
      );
      checks.push({
        control: "Esquema completo, RLS y acceso directo público denegado",
        resultado:
          !unsafe.length && present[0].total === tables.length
            ? "verificado"
            : "pendiente",
      });
      await require("../src/services/object-storage.service")
        .createObjectStorage(storage)
        .verify();
      checks.push({ control: "Bucket privado real", resultado: "verificado" });
    } catch {
      checks.push({
        control: "Conexiones remotas",
        resultado: "no_verificadas",
      });
    } finally {
      await db.close();
    }
  }
  console.log(
    JSON.stringify(
      {
        alcance: connected
          ? "configuracion_y_consultas_remotas_de_lectura"
          : "solo_configuracion_sin_conexiones",
        controles: checks,
        no_acredita: [
          "Despliegue y recorrido público completo",
          "Entrega real de correo",
          "Recuperación de respaldos productivos",
          "Capacidad del RAG y calidad de agentes",
          "Aprobación de políticas",
          "Workflows n8n",
        ],
      },
      null,
      2,
    ),
  );
  if (checks.some((c) => ["pendiente", "no_verificadas"].includes(c.resultado)))
    process.exitCode = 1;
}
run().catch(() => {
  console.error(
    "No se completó la verificación productiva. No se imprimen valores de configuración.",
  );
  process.exitCode = 1;
});
