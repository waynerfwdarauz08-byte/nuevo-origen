module.exports = {
  async up(q, S) {
    await q.addColumn("turnos_ia", "ruta_json", {
      type: S.JSON,
      allowNull: true,
    });
  },
  async down() {
    throw new Error("No eliminar historial de orquestación automáticamente.");
  },
};
