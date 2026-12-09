module.exports = (sequelize) => {
  const D = require("../config/datatypes").dataTypes(sequelize);
  return {
    EventoAutomatizacion: sequelize.define("EventoAutomatizacion", {
      id: { type: D.BIGINT, primaryKey: true, autoIncrement: true },
      tipo: { type: D.STRING(40), allowNull: false },
      referencia: { type: D.STRING(100), allowNull: false, unique: true },
      usuario_id: { type: D.BIGINT, allowNull: false },
      estado: { type: D.STRING(20), allowNull: false },
      intentos: { type: D.INTEGER, allowNull: false, defaultValue: 0 },
      creada_en: { type: D.DATE, allowNull: false },
      proximo_intento: { type: D.DATE, allowNull: false },
      bloqueado_hasta: D.DATE,
      enviado_en: D.DATE,
      ultimo_error: D.STRING(30),
    }, { tableName: "eventos_automatizacion", timestamps: false }),
  };
};
