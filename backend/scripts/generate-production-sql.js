const fs = require("node:fs/promises"),
  path = require("node:path"),
  { Sequelize } = require("sequelize");
function securitySql(tables) {
  if (!tables.length || tables.some((t) => !/^[a-z][a-z0-9_]*$/.test(t.name)))
    throw Error("Invalid table inventory");
  const parts = [
    "BEGIN;",
    "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'nuevo_origen_app') THEN CREATE ROLE nuevo_origen_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS; END IF; END $$;",
    "GRANT USAGE ON SCHEMA public TO nuevo_origen_app;",
    "DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'nuevo_origen_app' AND (rolsuper OR rolbypassrls OR rolcreatedb OR rolcreaterole)) THEN RAISE EXCEPTION 'Runtime role has administrative privileges'; END IF; END $$;",
  ];
  for (const table of tables) {
    const id = 'public."' + table.name + '"';
    parts.push(
      `REVOKE ALL ON TABLE ${id} FROM PUBLIC, anon, authenticated;`,
      `ALTER TABLE ${id} ENABLE ROW LEVEL SECURITY;`,
      `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ${id} TO nuevo_origen_app;`,
      `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = '${table.name}' AND policyname = 'nuevo_origen_backend') THEN CREATE POLICY nuevo_origen_backend ON ${id} FOR ALL TO nuevo_origen_app USING (true) WITH CHECK (true); END IF; END $$;`,
    );
    if (table.autoId)
      parts.push(
        `DO $$ DECLARE seq text; BEGIN seq := pg_get_serial_sequence('public.${table.name}', 'id'); IF seq IS NOT NULL THEN EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO nuevo_origen_app', seq); END IF; END $$;`,
      );
  }
  parts.push(
    "DO $$ DECLARE t text; BEGIN FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('SequelizeMeta', 'SequelizeData') LOOP EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', t); EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t); END LOOP; END $$;",
    "COMMIT;",
    "-- Configurar LOGIN y contraseña del rol desde un canal privado del operador.",
    "-- No guardar credenciales en este SQL. Verificar privilegios y RLS antes de publicar.",
  );
  return parts.join("\n") + "\n";
}
async function inventory() {
  const db = new Sequelize({ dialect: "postgres", logging: false });
  try {
    const models = require("../src/models/define")(db);
    return [
      ...Object.values(models)
        .filter((m) => typeof m?.getTableName === "function")
        .map((m) => ({
          name: m.getTableName(),
          autoId: m.getAttributes().id?.autoIncrement === true,
        })),
      { name: "limites_solicitudes", autoId: false },
    ].sort((a, b) => a.name.localeCompare(b.name));
  } finally {
    await db.close();
  }
}
if (require.main === module)
  (async () => {
    const file = path.resolve(
      __dirname,
      "../../.local/production-security.sql",
    );
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tables = await inventory();
    await fs.writeFile(file, securitySql(tables));
    console.log(
      "SQL de seguridad preparado para " +
        tables.length +
        " tablas en .local/production-security.sql. No se conectó ni modificó ninguna base.",
    );
  })().catch(() => {
    console.error(
      "No se generó el SQL de seguridad. Revisar inventario sin compartir secretos.",
    );
    process.exitCode = 1;
  });
module.exports = { securitySql, inventory };
