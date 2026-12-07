require("dotenv").config({ quiet: true });
function readConfig(env = process.env, { migration = false } = {}) {
  const mode = env.NODE_ENV || "development";
  if (!["development", "test", "production"].includes(mode))
    throw new Error("Entorno no reconocido.");
  const production = mode === "production";
  if (production && env.PRODUCTION_ENABLED !== "true")
    throw new Error(
      "Producción requiere configuración explícita y verificada.",
    );
  if (production && migration)
    env = {
      ...env,
      DB_USER: env.MIGRATION_DB_USER,
      DB_PASSWORD: env.MIGRATION_DB_PASSWORD,
    };
  const prefix = mode === "test" ? "TEST_DB_" : "DB_";
  const dialect = env[`${prefix}DIALECT`] || "postgres";
  if (dialect !== "postgres")
    throw new Error("La aplicación requiere PostgreSQL.");
  const name = env[`${prefix}NAME`] || `nuevo_origen_${mode}`;
  if (mode === "test" && name !== "nuevo_origen_test")
    throw new Error(
      "Las pruebas requieren la base exclusiva nuevo_origen_test.",
    );
  const dbHost = env[`${prefix}HOST`] || "127.0.0.1";
  if (!production && !["127.0.0.1", "localhost", "::1"].includes(dbHost))
    throw new Error("Solo se permiten bases locales en esta etapa.");
  let ssl;
  if (production) {
    if (
      !/^[a-zA-Z0-9.-]+\.supabase\.(co|com)$/.test(dbHost) ||
      !env.DB_NAME ||
      /test|local|development/i.test(env.DB_NAME) ||
      !env.DB_USER ||
      !env.DB_PASSWORD ||
      (!migration && /^postgres(?:\.|$)/i.test(env.DB_USER)) ||
      env.DB_SSL_REQUIRED !== "true"
    )
      throw new Error(
        "Configurar PostgreSQL productivo exclusivo y TLS obligatorio.",
      );
    try {
      const ca = Buffer.from(env.DB_SSL_CA_BASE64 || "", "base64").toString(
        "utf8",
      );
      if (!new (require("node:crypto").X509Certificate)(ca).ca) throw Error();
      ssl = {
        ca,
        rejectUnauthorized: true,
        servername: dbHost,
        minVersion: "TLSv1.2",
      };
    } catch {
      throw new Error(
        "Configurar el certificado CA válido de PostgreSQL; no se permite desactivar su verificación.",
      );
    }
  }
  const port = Number(env.PORT || 3001);
  const dbPort = Number(env[`${prefix}PORT`] || 5433);
  if (production && dbPort !== 5432)
    throw new Error(
      "Usar conexión directa o pooler de sesión en puerto 5432 para PostgreSQL productivo.",
    );
  if (![port, dbPort].every((x) => Number.isInteger(x) && x > 0 && x <= 65535))
    throw new Error("Puerto inválido.");
  return {
    mode,
    host: production ? "0.0.0.0" : "127.0.0.1",
    port,
    database: {
      database: name,
      username:
        env[`${prefix}USER`] ||
        (mode === "test" ? "nuevo_origen_test" : "nuevo_origen_dev"),
      password: env[`${prefix}PASSWORD`] || "",
      host: dbHost,
      port: dbPort,
      dialect,
      logging: false,
      dialectOptions: {
        connectionTimeoutMillis: production ? 10000 : 2000,
        ...(ssl ? { ssl } : {}),
      },
      pool: { max: 5, min: 0, acquire: 3000, idle: 1000 },
    },
  };
}
module.exports = { readConfig };
