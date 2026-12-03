const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const {
  MODEL,
  REVISION,
  DIRECTORY,
  embed,
  cosine,
} = require("../src/services/agents/embeddings");
const files = [
  "config.json",
  "tokenizer.json",
  "tokenizer_config.json",
  "special_tokens_map.json",
  "onnx/model_quantized.onnx",
];
async function main() {
  const manifest = { modelo: MODEL, revision: REVISION, archivos: {} };
  for (const file of files) {
    const target = path.join(DIRECTORY, MODEL, file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    let content = await fs.readFile(target).catch(() => null);
    if (!content) {
      const response = await fetch(
        `https://huggingface.co/${MODEL}/resolve/${REVISION}/${file}`,
        { signal: AbortSignal.timeout(180000) },
      );
      if (!response.ok) throw new Error("MODEL_DOWNLOAD_FAILED");
      content = Buffer.from(await response.arrayBuffer());
      if (content.length > 160 * 1024 * 1024)
        throw new Error("MODEL_DOWNLOAD_TOO_LARGE");
      await fs.writeFile(target, content, { flag: "wx" });
    }
    manifest.archivos[file] = {
      bytes: content.length,
      sha256: crypto.createHash("sha256").update(content).digest("hex"),
    };
    console.log(`Recurso preparado: ${file}`);
  }
  await fs.writeFile(
    path.join(DIRECTORY, MODEL, "revision-local.json"),
    JSON.stringify(manifest, null, 2),
  );
  const query = await embed("¿Cómo registrar la entrega de un material?");
  const relevant = await embed(
    "La recepción de materiales se registra en la entrega del acuerdo.",
    "passage",
  );
  const unrelated = await embed(
    "La tipografía de la marca utiliza letras serif.",
    "passage",
  );
  if (cosine(query, relevant) <= cosine(query, unrelated))
    throw new Error("MODEL_SMOKE_FAILED");
  console.log(
    JSON.stringify({
      resultado: "embeddings_locales_verificados",
      dimensiones: query.length,
      revision: REVISION,
      documentos_privados_enviados: false,
    }),
  );
}
main().catch(() => {
  console.error(
    "No se pudo preparar/verificar el modelo local. Revisá conectividad y recursos; no se enviaron documentos.",
  );
  process.exitCode = 1;
});
