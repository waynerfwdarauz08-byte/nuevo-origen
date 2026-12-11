const TABLES = ["cantones", "eventos_automatizacion", "provincias"];

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const [roles] = await sequelize.query(
      "SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'nuevo_origen_app')",
    );
    const present = new Set(roles.map((role) => role.rolname));
    if (!present.has("nuevo_origen_app")) {
      throw new Error("Required backend role nuevo_origen_app is missing.");
    }

    for (const table of TABLES) {
      const quoted = `public."${table}"`;
      await sequelize.query(`REVOKE ALL ON TABLE ${quoted} FROM PUBLIC`);
      if (present.has("anon"))
        await sequelize.query(`REVOKE ALL ON TABLE ${quoted} FROM anon`);
      if (present.has("authenticated"))
        await sequelize.query(
          `REVOKE ALL ON TABLE ${quoted} FROM authenticated`,
        );
      await sequelize.query(`ALTER TABLE ${quoted} ENABLE ROW LEVEL SECURITY`);
      await sequelize.query(
        `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ${quoted} TO nuevo_origen_app`,
      );
      await sequelize.query(
        `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = '${table}' AND policyname = 'nuevo_origen_backend') THEN CREATE POLICY nuevo_origen_backend ON ${quoted} FOR ALL TO nuevo_origen_app USING (true) WITH CHECK (true); END IF; END $$;`,
      );
      await sequelize.query(
        `DO $$ DECLARE seq text; BEGIN seq := pg_get_serial_sequence('public.${table}', 'id'); IF seq IS NOT NULL THEN EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO nuevo_origen_app', seq); END IF; END $$;`,
      );
    }
  },

  async down() {
    throw new Error(
      "Do not disable production row-level security automatically.",
    );
  },
};
