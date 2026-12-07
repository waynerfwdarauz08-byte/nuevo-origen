async function run() {
  const start = performance.now();
  const vector = await require("../src/services/agents/embeddings").embed(
    "Consulta pública ficticia sobre materiales aprovechables",
  );
  const memory = process.memoryUsage();
  console.log(
    JSON.stringify(
      {
        alcance: "inferencia_local_sin_documentos_privados_ni_llamadas_remotas",
        dimensiones: vector.length,
        perfil_memoria: process.env.EMBEDDINGS_MEMORY_PROFILE || "standard",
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
