module.exports = {
  async up(q, S) {
    await q.createTable('drive_conexiones', {
      id: { type: S.INTEGER, primaryKey: true },
      refresh_cifrado: { type: S.TEXT, allowNull: false },
      conectada_en: { type: S.DATE, allowNull: false },
    });
    await q.createTable('drive_desafios', {
      state_hash: { type: S.CHAR(64), primaryKey: true },
      usuario_id: { type: S.BIGINT, allowNull: false, references: { model: 'usuarios', key: 'id' } },
      vence_en: { type: S.DATE, allowNull: false },
      usado_en: S.DATE,
    });
    await q.createTable('drive_carpetas', {
      id: { type: S.BIGINT, primaryKey: true, autoIncrement: true },
      empresa_id: { type: S.BIGINT, unique: true, references: { model: 'empresas', key: 'id' } },
      carpeta_id: { type: S.STRING(100), allowNull: false, unique: true },
      configurada_por: { type: S.BIGINT, allowNull: false, references: { model: 'usuarios', key: 'id' } },
    });
  },
  async down(q) { await q.dropTable('drive_carpetas'); await q.dropTable('drive_desafios'); await q.dropTable('drive_conexiones'); },
};
