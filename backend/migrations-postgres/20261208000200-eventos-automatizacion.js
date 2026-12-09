module.exports = {
  async up(q, S) {
    await q.sequelize.transaction(async (transaction) => {
      await q.createTable("eventos_automatizacion", {
        id: { type: S.BIGINT, primaryKey: true, autoIncrement: true },
        tipo: { type: S.STRING(40), allowNull: false },
        referencia: { type: S.STRING(100), allowNull: false, unique: true },
        usuario_id: { type: S.BIGINT, allowNull: false, references: { model: "usuarios", key: "id" }, onDelete: "RESTRICT" },
        estado: { type: S.STRING(20), allowNull: false },
        intentos: { type: S.INTEGER, allowNull: false, defaultValue: 0 },
        creada_en: { type: S.DATE, allowNull: false },
        proximo_intento: { type: S.DATE, allowNull: false },
        bloqueado_hasta: S.DATE,
        enviado_en: S.DATE,
        ultimo_error: S.STRING(30),
      }, { transaction });
      await q.addIndex("eventos_automatizacion", ["estado", "proximo_intento"], { transaction });
      await q.sequelize.query("ALTER TABLE eventos_automatizacion ADD CONSTRAINT eventos_automatizacion_tipo CHECK (tipo IN ('bienvenida','inicio_sesion','invitacion_aceptada'))", { transaction });
      await q.sequelize.query("ALTER TABLE eventos_automatizacion ADD CONSTRAINT eventos_automatizacion_estado CHECK (estado IN ('pendiente','procesando','enviado','fallido','descartado'))", { transaction });
      await q.sequelize.query("ALTER TABLE eventos_automatizacion ADD CONSTRAINT eventos_automatizacion_intentos CHECK (intentos BETWEEN 0 AND 3)", { transaction });
    });
  },
  async down() { throw new Error("La cola de automatizaciones requiere respaldo y plan de recuperación antes de retirarse."); },
};
