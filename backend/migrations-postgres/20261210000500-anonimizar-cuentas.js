"use strict";
module.exports = {
  async up(q, S) {
    await q.addColumn("usuarios", "anonimizado_en", { type: S.DATE, allowNull: true });
  },
  async down(q) { await q.removeColumn("usuarios", "anonimizado_en"); },
};
