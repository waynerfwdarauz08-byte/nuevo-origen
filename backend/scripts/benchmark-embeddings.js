async function run() {
  const start = performance.now();
  require("../src/app").createApp();
  const embeddings = require("../src/services/agents/embeddings");
  const vectors = await Promise.all([
    "Consulta pública ficticia sobre materiales aprovechables",
    "Pregunta ficticia sobre recepción de materiales",
    "Texto ficticio sobre invitaciones empresariales",
  ].map((value) => embeddings.embed(value)));
  const memory = process.memoryUsage();
  console.log(
    JSON.stringify(
      {
        alcance: "inferencia_local_sin_documentos_privados_ni_llamadas_remotas",
        dimensiones: vectors[0].length,
        consultas_paralelas: vectors.length,
        entorno: "backend_Express_mas_inferencia",
        duracion_ms: Math.round(performance.now() - start),
        rss_mib: Math.ceil(memory.rss / 1024 / 1024),
        pico_rss_mib: Math.ceil(process.resourceUsage().maxRSS / 1024),
        no_acredita:
          "Capacidad conjunta de Express, parsers y concurrencia en Render; repetir en el servidor antes de habilitar RAG",
      },
      null,
      2,
    ),
  );
}
run().catch(() => {
  console.error(
    "No se completó la medición offline. Revisar preparación del modelo sin compartir documentos.",
  );
  process.exitCode = 1;
});
