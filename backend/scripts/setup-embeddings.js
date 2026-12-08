const fs = require("node:fs/promises");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { Readable, Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { MODEL, REVISION, FILES, DIRECTORY, embed, cosine } = require("../src/services/agents/embeddings");

async function hashFile(file) {
  const hash = createHash("sha256");
  const handle = await fs.open(file, "r");
  try {
    for await (const chunk of handle.createReadStream()) hash.update(chunk);
  } finally {
    await handle.close();
  }
  return hash.digest("hex");
}

async function prepare(file, expected) {
  const target = path.join(DIRECTORY, MODEL, file);
  await fs.mkdir(path.dirname(target), { recursive: true });
  try {
    if ((await hashFile(target)) === expected) return target;
    throw Error("MODEL_INTEGRITY");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const response = await fetch(`https://huggingface.co/${MODEL}/resolve/${REVISION}/${file}`, {
    signal: AbortSignal.timeout(180000),
  });
  if (!response.ok || !response.body) throw Error("MODEL_DOWNLOAD_FAILED");
  const temporary = target + ".download";
  const hash = createHash("sha256");
  let size = 0;
  try {
    await pipeline(
      Readable.fromWeb(response.body),
      new Transform({
        transform(chunk, encoding, done) {
          size += chunk.length;
          if (size > 110 * 1024 * 1024) return done(Error("MODEL_DOWNLOAD_TOO_LARGE"));
          hash.update(chunk);
          done(null, chunk);
        },
      }),
      require("node:fs").createWriteStream(temporary, { flags: "wx" }),
    );
    if (hash.digest("hex") !== expected) throw Error("MODEL_INTEGRITY");
    await fs.rename(temporary, target);
  } catch (error) {
    await fs.rm(temporary, { force: true });
    throw error;
  }
  return target;
}

async function main() {
  const manifest = { modelo: MODEL, revision: REVISION, archivos: {} };
  for (const [file, expected] of Object.entries(FILES)) {
    const target = await prepare(file, expected);
    manifest.archivos[file] = { bytes: (await fs.stat(target)).size, sha256: expected };
    console.log(`Recurso preparado: ${file}`);
  }
  await fs.writeFile(path.join(DIRECTORY, MODEL, "revision-local.json"), JSON.stringify(manifest, null, 2));
  const query = await embed("¿Cómo registrar la entrega de un material?");
  const relevant = await embed("La recepción de materiales se registra en la entrega del acuerdo.", "passage");
  const unrelated = await embed("La tipografía de la marca utiliza letras serif.", "passage");
  if (cosine(query, relevant) <= cosine(query, unrelated)) throw Error("MODEL_SMOKE_FAILED");
  console.log(JSON.stringify({ resultado: "embeddings_locales_verificados", dimensiones: query.length, revision: REVISION, documentos_privados_enviados: false }));
}

main().catch(() => {
  console.error("No se pudo preparar/verificar el modelo local. Revisá conectividad y recursos; no se enviaron documentos.");
  process.exitCode = 1;
});
