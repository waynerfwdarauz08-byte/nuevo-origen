"use strict";

const fs = require("node:fs");
const path = require("node:path");

module.exports = {
  async up(q) {
    const base = path.resolve(__dirname, "../../docs/politicas");
    const rows = [
      ["terminos", "terminos-demo-20261210.md"],
      ["privacidad", "privacidad-demo-20261210.md"],
    ].map(([tipo, file]) => ({
      tipo,
      version: "demo-20261210",
      contenido: fs.readFileSync(path.join(base, file), "utf8"),
      publicada_en: new Date(),
      vigente: true,
      estado: "publicada",
    }));

    await q.sequelize.transaction(async (transaction) => {
      await q.sequelize.query(
        "UPDATE politicas SET vigente = false WHERE tipo IN (:tipos) AND vigente = true",
        { replacements: { tipos: rows.map((row) => row.tipo) }, transaction },
      );
      await q.bulkInsert("politicas", rows, { transaction });
    });
  },

  async down() {
    throw new Error(
      "Las políticas publicadas conservan aceptaciones; crear una nueva versión en lugar de revertir.",
    );
  },
};
