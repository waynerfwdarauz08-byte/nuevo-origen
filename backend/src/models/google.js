module.exports = (sequelize) => {
  const D = require("../config/datatypes").dataTypes(sequelize);
  return {
    IdentidadGoogle: sequelize.define(
      "IdentidadGoogle",
      {
        sujeto: { type: D.STRING(255), primaryKey: true },
        usuario_id: { type: D.BIGINT, allowNull: false, unique: true },
        vinculada_en: { type: D.DATE, allowNull: false },
      },
      { tableName: "identidades_google", timestamps: false },
    ),
    DesafioGoogle: sequelize.define(
      "DesafioGoogle",
      {
        hash: { type: D.CHAR(64), primaryKey: true },
        finalidad: { type: D.STRING(15), allowNull: false },
        usuario_id: D.BIGINT,
        vence_en: { type: D.DATE, allowNull: false },
        usada_en: D.DATE,
      },
      { tableName: "desafios_google", timestamps: false },
    ),
  };
};
