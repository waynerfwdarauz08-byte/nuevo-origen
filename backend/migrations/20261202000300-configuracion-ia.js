module.exports = {
  async up(q, S) {
    await q.createTable("configuracion_ia", {
      id: { type: S.INTEGER, primaryKey: true, allowNull: false },
      usuario_dia: { type: S.INTEGER, allowNull: false },
      empresa_dia: { type: S.INTEGER, allowNull: false },
      agentes_activos: { type: S.JSON, allowNull: false },
      actualizada_en: { type: S.DATE, allowNull: false },
    });
    await q.bulkInsert("configuracion_ia", [
      {
        id: 1,
        usuario_dia: 20,
        empresa_dia: 100,
        agentes_activos: JSON.stringify(
          Array.from({ length: 8 }, (_, i) => "AG-0" + (i + 1)),
        ),
        actualizada_en: new Date(),
      },
    ]);
  },
  async down() {
    throw new Error("No borrar configuración ni auditoría automáticamente.");
  },
};
