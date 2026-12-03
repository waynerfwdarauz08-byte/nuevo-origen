module.exports = (sequelize) => {
  const { DataTypes: D } = require("sequelize");
  const id = { type: D.BIGINT, primaryKey: true, autoIncrement: true };
  const required = (type) => ({ type, allowNull: false });
  const CasoSoporte = sequelize.define(
    "CasoSoporte",
    {
      id,
      empresa_id: required(D.BIGINT),
      autor_id: required(D.BIGINT),
      asunto: required(D.STRING(160)),
      categoria: required(D.STRING(30)),
      descripcion: required(D.TEXT),
      estado: required(D.STRING(30)),
      creada_en: required(D.DATE),
      actualizada_en: required(D.DATE),
    },
    { tableName: "soporte_casos", timestamps: false },
  );
  const RespuestaSoporte = sequelize.define(
    "RespuestaSoporte",
    {
      id,
      caso_id: required(D.BIGINT),
      autor_id: required(D.BIGINT),
      origen: required(D.STRING(20)),
      texto: required(D.TEXT),
      creada_en: required(D.DATE),
    },
    { tableName: "soporte_respuestas", timestamps: false },
  );
  return { CasoSoporte, RespuestaSoporte };
};
