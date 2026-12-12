const models = require("../src/models");

async function run() {
  try {
    await models.sequelize.authenticate();
    const events = await models.EventoAutomatizacion.findAll({
      where: { estado: "pendiente" },
      attributes: ["id", "tipo", "estado", "intentos", "creada_en"],
      order: [["id", "DESC"]],
      limit: 50,
      raw: true,
    });
    process.stdout.write(`${JSON.stringify({ pendientes: events }, null, 2)}\n`);
  } finally {
    await models.sequelize.close();
  }
}

run().catch(() => {
  process.stderr.write("No se pudo consultar la cola de automatización; no se procesaron eventos.\n");
  process.exitCode = 1;
});
