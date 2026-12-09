"use strict";
module.exports = {
  async up(q, S) {
    await q.sequelize.transaction(async (transaction) => {
      await q.addColumn("empresas", "latitud_privada", { type: S.DECIMAL(9, 6), allowNull: true }, { transaction });
      await q.addColumn("empresas", "longitud_privada", { type: S.DECIMAL(9, 6), allowNull: true }, { transaction });
      await q.sequelize.query(`ALTER TABLE empresas ADD CONSTRAINT empresas_punto_privado_completo CHECK (
        (latitud_privada IS NULL AND longitud_privada IS NULL) OR
        (latitud_privada BETWEEN 8 AND 11.5 AND longitud_privada BETWEEN -86 AND -82)
      )`, { transaction });
    });
  },
  async down() { throw new Error("La ubicación privada requiere respaldo antes de retirar columnas."); },
};
