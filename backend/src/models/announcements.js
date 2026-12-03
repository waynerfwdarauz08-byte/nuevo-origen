module.exports = (sequelize) => {
  const { DataTypes: D } = require("sequelize");
  const required = (type) => ({ type, allowNull: false });
  return {
    AvisoPlataforma: sequelize.define(
      "AvisoPlataforma",
      {
        id: { type: D.BIGINT, primaryKey: true, autoIncrement: true },
        autor_id: required(D.BIGINT),
        clave_cliente: required(D.UUID),
        titulo: required(D.STRING(160)),
        mensaje: required(D.TEXT),
        estado: required(D.STRING(20)),
        version: required(D.INTEGER),
        creada_en: required(D.DATE),
        actualizada_en: required(D.DATE),
        publicada_en: D.DATE,
        vence_en: D.DATE,
        retirada_en: D.DATE,
      },
      { tableName: "avisos_plataforma", timestamps: false },
    ),
  };
};
