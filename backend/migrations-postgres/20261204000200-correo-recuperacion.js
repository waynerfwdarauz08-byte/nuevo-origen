module.exports = {
  async up(q, S) {
    await q.sequelize.transaction(async (transaction) => {
      await q.createTable(
        "correos_recuperacion",
        {
          id: { type: S.BIGINT, primaryKey: true, autoIncrement: true },
          contenido_cifrado: { type: S.TEXT },
          token_accion_id: {
            type: S.BIGINT,
            references: { model: "tokens_accion", key: "id" },
            onDelete: "RESTRICT",
          },
          estado: { type: S.STRING(20), allowNull: false },
          intentos: { type: S.INTEGER, allowNull: false, defaultValue: 0 },
          creada_en: { type: S.DATE, allowNull: false },
          proximo_intento: { type: S.DATE, allowNull: false },
          bloqueado_hasta: S.DATE,
          enviada_en: S.DATE,
          ultimo_error: S.STRING(30),
        },
        { transaction },
      );
      await q.addIndex("correos_recuperacion", ["estado", "proximo_intento"], {
        transaction,
      });
      await q.sequelize.query(
        "ALTER TABLE correos_recuperacion ADD CONSTRAINT correos_recuperacion_estado CHECK (estado IN ('pendiente','procesando','enviado','descartado','fallido'))",
        { transaction },
      );
      await q.sequelize.query(
        "ALTER TABLE correos_recuperacion ADD CONSTRAINT correos_recuperacion_intentos CHECK (intentos BETWEEN 0 AND 3)",
        { transaction },
      );
    });
  },
  async down() {
    throw new Error(
      "No borrar la cola de correo automáticamente; requiere recuperación planificada.",
    );
  },
};
