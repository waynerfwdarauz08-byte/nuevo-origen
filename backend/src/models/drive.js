module.exports = (sequelize) => {
  const D = require('../config/datatypes').dataTypes(sequelize);
  const DriveConexion = sequelize.define('DriveConexion', {
    id: { type: D.INTEGER, primaryKey: true },
    refresh_cifrado: { type: D.TEXT, allowNull: false },
    conectada_en: { type: D.DATE, allowNull: false },
  }, { tableName: 'drive_conexiones', timestamps: false });
  const DriveDesafio = sequelize.define('DriveDesafio', {
    state_hash: { type: D.CHAR(64), primaryKey: true },
    usuario_id: { type: D.BIGINT, allowNull: false },
    vence_en: { type: D.DATE, allowNull: false },
    usado_en: D.DATE,
  }, { tableName: 'drive_desafios', timestamps: false });
  const DriveCarpeta = sequelize.define('DriveCarpeta', {
    id: { type: D.BIGINT, primaryKey: true, autoIncrement: true },
    empresa_id: { type: D.BIGINT, unique: true },
    carpeta_id: { type: D.STRING(100), allowNull: false, unique: true },
    configurada_por: { type: D.BIGINT, allowNull: false },
    ultima_sincronizacion: D.DATE,
  }, { tableName: 'drive_carpetas', timestamps: false });
  const DriveArchivo = sequelize.define('DriveArchivo', {
    id: { type: D.BIGINT, primaryKey: true, autoIncrement: true },
    drive_carpeta_id: { type: D.BIGINT, allowNull: false },
    drive_file_id: { type: D.STRING(255), allowNull: false },
    nombre: { type: D.STRING(255), allowNull: false },
    mime: { type: D.STRING(160), allowNull: false },
    modificado_drive_en: D.DATE,
    drive_version: D.STRING(80),
    drive_md5: D.STRING(32),
    estado: { type: D.STRING(24), allowNull: false },
    documento_id: D.BIGINT,
    sincronizado_en: { type: D.DATE, allowNull: false },
  }, { tableName: 'drive_archivos', timestamps: false });
  return { DriveConexion, DriveDesafio, DriveCarpeta, DriveArchivo };
};
