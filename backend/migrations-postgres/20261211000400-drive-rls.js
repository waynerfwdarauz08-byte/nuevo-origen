const TABLES = [
  "drive_conexiones",
  "drive_desafios",
  "drive_carpetas",
  "drive_archivos",
];

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;
    const [roles] = await sequelize.query(
      "SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'nuevo_origen_app')",
    );
    const present = new Set(roles.map((role) => role.rolname));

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

      if (present.has("nuevo_origen_app")) {
        await sequelize.query(
          `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ${quoted} TO nuevo_origen_app`,
        );
        await sequelize.query(
          `CREATE POLICY nuevo_origen_backend ON ${quoted} FOR ALL TO nuevo_origen_app USING (true) WITH CHECK (true)`,
        );
      }
    }

    if (present.has("nuevo_origen_app")) {
      for (const sequence of [
        "drive_carpetas_id_seq",
        "drive_archivos_id_seq",
      ]) {
        await sequelize.query(
          `GRANT USAGE, SELECT ON SEQUENCE public."${sequence}" TO nuevo_origen_app`,
        );
      }
    }
  },

  async down() {
    throw new Error(
      "No deshabilitar RLS ni retirar permisos productivos automáticamente.",
    );
  },
};
