module.exports = {
  async up(q, S) {
    await q.createTable("limites_solicitudes", {
      clave: { type: S.CHAR(64), primaryKey: true, allowNull: false },
      contador: { type: S.INTEGER, allowNull: false },
      vence_en: { type: S.DATE, allowNull: false },
    });
    await q.addIndex("limites_solicitudes", ["vence_en"]);
  },
  async down() { throw new Error("No retirar el control de intentos de producción automáticamente."); },
};
