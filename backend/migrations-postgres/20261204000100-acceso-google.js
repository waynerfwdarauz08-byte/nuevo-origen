module.exports = {
  async up(q, S) {
    await q.sequelize.transaction(async (transaction) => {
      const options = { transaction };
      const user = {
        type: S.BIGINT,
        references: { model: "usuarios", key: "id" },
        onDelete: "RESTRICT",
      };
      await q.createTable(
        "identidades_google",
        {
          sujeto: { type: S.STRING(255), primaryKey: true, allowNull: false },
          usuario_id: { ...user, allowNull: false, unique: true },
          vinculada_en: { type: S.DATE, allowNull: false },
        },
        options,
      );
      await q.createTable(
        "desafios_google",
        {
          hash: { type: S.CHAR(64), primaryKey: true, allowNull: false },
          finalidad: { type: S.STRING(15), allowNull: false },
          usuario_id: { ...user, allowNull: true },
          vence_en: { type: S.DATE, allowNull: false },
          usada_en: { type: S.DATE, allowNull: true },
        },
        options,
      );
      await q.addIndex("desafios_google", ["vence_en"], options);
      await q.sequelize.query(
        "ALTER TABLE desafios_google ADD CONSTRAINT desafios_google_finalidad CHECK ((finalidad = 'acceso' AND usuario_id IS NULL) OR (finalidad = 'vincular' AND usuario_id IS NOT NULL))",
        options,
      );
    });
  },
  async down() {
    throw new Error(
      "No retirar identidades ni desafíos automáticamente. Requiere plan de recuperación.",
    );
  },
};
