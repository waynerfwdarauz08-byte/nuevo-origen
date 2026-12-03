module.exports = (sequelize) => {
  const D = require("../config/datatypes").dataTypes(sequelize);
  const req = (type) => ({ type, allowNull: false });
  const id = () => ({
    ...req(D.BIGINT.UNSIGNED),
    primaryKey: true,
    autoIncrement: true,
  });
  const Documento = sequelize.define(
    "Documento",
    {
      id: id(),
      empresa_id: D.BIGINT.UNSIGNED,
      usuario_id: req(D.BIGINT.UNSIGNED),
      titulo: req(D.STRING(180)),
      version: req(D.STRING(40)),
      categoria: req(D.STRING(30)),
      estado: req(D.STRING(20)),
      roles_json: req(D.JSON),
      clave_objeto: req(D.STRING(80)),
      nombre: req(D.STRING(180)),
      mime: req(D.STRING(100)),
      bytes: req(D.INTEGER),
      hash: req(D.CHAR(64)),
      paginas_json: req(D.JSON),
      creada_en: req(D.DATE),
      aprobada_en: D.DATE,
      aprobada_por: D.BIGINT.UNSIGNED,
    },
    { tableName: "documentos", timestamps: false },
  );
  const FragmentoDocumento = sequelize.define(
    "FragmentoDocumento",
    {
      id: id(),
      documento_id: req(D.BIGINT.UNSIGNED),
      ordinal: req(D.INTEGER),
      pagina: D.INTEGER,
      seccion: req(D.STRING(180)),
      texto: req(D.TEXT),
      vector_json: req(D.JSON),
      modelo: req(D.STRING(150)),
    },
    { tableName: "fragmentos_documento", timestamps: false },
  );
  return { Documento, FragmentoDocumento };
};
