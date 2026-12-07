module.exports = (sequelize) => {
  const D = require("../config/datatypes").dataTypes(sequelize);
  return {
    CorreoRecuperacion: sequelize.define(
      "CorreoRecuperacion",
      {
        id: { type: D.BIGINT, primaryKey: true, autoIncrement: true },
        contenido_cifrado: D.TEXT,
        token_accion_id: D.BIGINT,
        estado: { type: D.STRING(20), allowNull: false },
        intentos: { type: D.INTEGER, allowNull: false, defaultValue: 0 },
        creada_en: { type: D.DATE, allowNull: false },
        proximo_intento: { type: D.DATE, allowNull: false },
        bloqueado_hasta: D.DATE,
        enviada_en: D.DATE,
        ultimo_error: D.STRING(30),
      },
      { tableName: "correos_recuperacion", timestamps: false },
    ),
  };
};
