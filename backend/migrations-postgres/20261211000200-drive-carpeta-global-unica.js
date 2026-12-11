module.exports = {
  async up(queryInterface) {
    await queryInterface.addIndex('drive_carpetas', ['empresa_id'], {
      name: 'drive_carpetas_global_unica',
      unique: true,
      where: { empresa_id: null },
    });
  },
  async down(queryInterface) {
    await queryInterface.removeIndex('drive_carpetas', 'drive_carpetas_global_unica');
  },
};
