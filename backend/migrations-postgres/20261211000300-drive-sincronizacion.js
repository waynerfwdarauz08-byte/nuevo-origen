module.exports = {
  async up(queryInterface, S) {
    await queryInterface.addColumn('drive_carpetas', 'ultima_sincronizacion', { type: S.DATE, allowNull: true });
    await queryInterface.createTable('drive_archivos', {
      id: { type: S.BIGINT, primaryKey: true, autoIncrement: true, allowNull: false },
      drive_carpeta_id: { type: S.BIGINT, allowNull: false, references: { model: 'drive_carpetas', key: 'id' }, onDelete: 'CASCADE' },
      drive_file_id: { type: S.STRING(255), allowNull: false },
      nombre: { type: S.STRING(255), allowNull: false },
      mime: { type: S.STRING(160), allowNull: false },
      modificado_drive_en: { type: S.DATE, allowNull: true },
      drive_version: { type: S.STRING(80), allowNull: true },
      drive_md5: { type: S.STRING(32), allowNull: true },
      estado: { type: S.STRING(24), allowNull: false },
      documento_id: { type: S.BIGINT, allowNull: true, references: { model: 'documentos', key: 'id' }, onDelete: 'SET NULL' },
      sincronizado_en: { type: S.DATE, allowNull: false },
    });
    await queryInterface.addIndex('drive_archivos', ['drive_carpeta_id', 'drive_file_id'], {
      name: 'drive_archivos_carpeta_archivo_uq', unique: true,
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('drive_archivos');
    await queryInterface.removeColumn('drive_carpetas', 'ultima_sincronizacion');
  },
};
