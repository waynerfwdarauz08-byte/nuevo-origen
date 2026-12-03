module.exports = {
  async up(q, S) {
    await q.sequelize.transaction(async (transaction) => {
      const options = { transaction };
      const fk = (table) => ({
        type: S.BIGINT,
        allowNull: false,
        references: { model: table, key: "id" },
        onDelete: "RESTRICT",
      });
      await q.createTable(
        "soporte_casos",
        {
          id: { type: S.BIGINT, primaryKey: true, autoIncrement: true },
          empresa_id: fk("empresas"),
          autor_id: fk("usuarios"),
          asunto: { type: S.STRING(160), allowNull: false },
          categoria: { type: S.STRING(30), allowNull: false },
          descripcion: { type: S.TEXT, allowNull: false },
          estado: {
            type: S.STRING(30),
            allowNull: false,
            defaultValue: "abierto",
          },
          creada_en: { type: S.DATE, allowNull: false },
          actualizada_en: { type: S.DATE, allowNull: false },
        },
        options,
      );
      await q.createTable(
        "soporte_respuestas",
        {
          id: { type: S.BIGINT, primaryKey: true, autoIncrement: true },
          caso_id: fk("soporte_casos"),
          autor_id: fk("usuarios"),
          origen: { type: S.STRING(20), allowNull: false },
          texto: { type: S.TEXT, allowNull: false },
          creada_en: { type: S.DATE, allowNull: false },
        },
        options,
      );
      await q.addIndex(
        "soporte_casos",
        ["empresa_id", "actualizada_en"],
        options,
      );
      await q.addIndex("soporte_respuestas", ["caso_id", "id"], options);
      await q.sequelize.query(
        "ALTER TABLE soporte_casos ADD CONSTRAINT soporte_estado CHECK (estado IN ('abierto','en_atencion','resuelto','cerrado')), ADD CONSTRAINT soporte_categoria CHECK (categoria IN ('acceso','publicaciones','acuerdos','nori','otro'))",
        options,
      );
      await q.sequelize.query(
        "ALTER TABLE soporte_respuestas ADD CONSTRAINT soporte_origen CHECK (origen IN ('empresa','plataforma'))",
        options,
      );
    });
  },
  async down() {
    throw new Error(
      "Soporte contiene historial privado. No se elimina automáticamente.",
    );
  },
};
