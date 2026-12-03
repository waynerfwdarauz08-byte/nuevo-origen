module.exports = {
  async up(q, S) {
    await q.sequelize.transaction(async (transaction) => {
      const options = { transaction };
      await q.createTable(
        "avisos_plataforma",
        {
          id: { type: S.BIGINT, primaryKey: true, autoIncrement: true },
          autor_id: {
            type: S.BIGINT,
            allowNull: false,
            references: { model: "usuarios", key: "id" },
            onDelete: "RESTRICT",
          },
          clave_cliente: { type: S.UUID, allowNull: false },
          titulo: { type: S.STRING(160), allowNull: false },
          mensaje: { type: S.TEXT, allowNull: false },
          estado: { type: S.STRING(20), allowNull: false },
          version: { type: S.INTEGER, allowNull: false, defaultValue: 1 },
          creada_en: { type: S.DATE, allowNull: false },
          actualizada_en: { type: S.DATE, allowNull: false },
          publicada_en: { type: S.DATE },
          vence_en: { type: S.DATE },
          retirada_en: { type: S.DATE },
        },
        options,
      );
      await q.addIndex("avisos_plataforma", ["autor_id", "clave_cliente"], {
        ...options,
        unique: true,
      });
      await q.addIndex("avisos_plataforma", ["estado", "vence_en"], options);
      await q.addColumn(
        "notificaciones",
        "aviso_id",
        {
          type: S.BIGINT,
          allowNull: true,
          references: { model: "avisos_plataforma", key: "id" },
          onDelete: "RESTRICT",
        },
        options,
      );
      await q.addIndex("notificaciones", ["aviso_id"], options);
      await q.sequelize.query(
        "ALTER TABLE avisos_plataforma ADD CONSTRAINT aviso_estado CHECK (estado IN ('borrador','publicado','retirado')), ADD CONSTRAINT aviso_version CHECK (version > 0), ADD CONSTRAINT aviso_fechas CHECK ((publicada_en IS NULL OR vence_en IS NULL OR vence_en > publicada_en) AND (estado <> 'publicado' OR publicada_en IS NOT NULL) AND (estado <> 'retirado' OR retirada_en IS NOT NULL))",
        options,
      );
    });
  },
  async down() {
    throw new Error(
      "Los avisos contienen historial de publicación. Reversión requiere respaldo y decisión explícita.",
    );
  },
};
