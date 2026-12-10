"use strict";
module.exports = {
  async up(q, S) {
    await q.createTable("provincias", {
      id: { type: S.INTEGER, primaryKey: true },
      nombre: { type: S.STRING(80), allowNull: false, unique: true },
    });
    await q.createTable("cantones", {
      id: { type: S.INTEGER, primaryKey: true },
      provincia_id: { type: S.INTEGER, allowNull: false, references: { model: "provincias", key: "id" }, onDelete: "RESTRICT", onUpdate: "CASCADE" },
      nombre: { type: S.STRING(100), allowNull: false },
    });
    await q.addConstraint("cantones", { fields: ["provincia_id", "nombre"], type: "unique", name: "cantones_provincia_nombre_unique" });
    await q.addColumn("empresas", "provincia_id", { type: S.INTEGER, allowNull: true, references: { model: "provincias", key: "id" }, onDelete: "RESTRICT", onUpdate: "CASCADE" });
    await q.addColumn("empresas", "canton_id", { type: S.INTEGER, allowNull: true, references: { model: "cantones", key: "id" }, onDelete: "RESTRICT", onUpdate: "CASCADE" });
  },
  async down(q) {
    await q.removeColumn("empresas", "canton_id");
    await q.removeColumn("empresas", "provincia_id");
    await q.dropTable("cantones");
    await q.dropTable("provincias");
  },
};
