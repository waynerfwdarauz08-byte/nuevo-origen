const path = require("node:path");
const fs = require("node:fs/promises");
const { createReadStream } = require("node:fs");
const { createHash } = require("node:crypto");
const { IdentityError } = require("../identity.service");
const MODEL = "Xenova/multilingual-e5-small";
const REVISION = "761b726dd34fb83930e26aab4e9ac3899aa1fa78";
const DIRECTORY = process.env.EMBEDDINGS_MODEL_DIR
  ? path.resolve(process.env.EMBEDDINGS_MODEL_DIR)
  : path.resolve(__dirname, "../../../../.local/models");
let loading;

// Runtime is strictly offline. Only the explicit setup command downloads weights.
async function load() {
  if (!loading)
    loading = (async () => {
      const manifest = JSON.parse(
        await fs.readFile(
          path.join(DIRECTORY, MODEL, "revision-local.json"),
          "utf8",
        ),
      );
      if (manifest.revision !== REVISION || manifest.modelo !== MODEL)
        throw new Error("MODEL_REVISION");
      for (const file of [
        "config.json",
        "tokenizer.json",
        "tokenizer_config.json",
        "special_tokens_map.json",
        "onnx/model_quantized.onnx",
      ]) {
        const hash = createHash("sha256");
        for await (const chunk of createReadStream(path.join(DIRECTORY, MODEL, file), { highWaterMark: 1024 * 1024 })) hash.update(chunk);
        if (
          hash.digest("hex") !==
          manifest.archivos[file]?.sha256
        )
          throw new Error("MODEL_INTEGRITY");
      }
      const { pipeline, env } = require("@huggingface/transformers");
      env.allowRemoteModels = false;
      env.allowLocalModels = true;
      env.localModelPath = DIRECTORY + path.sep;
      env.useFSCache = false;
      env.logLevel = 50;
      const profile = process.env.EMBEDDINGS_MEMORY_PROFILE || "standard";
      if (!["standard", "compact"].includes(profile)) throw Error("MODEL_MEMORY_PROFILE");
      return pipeline("feature-extraction", MODEL, {
        dtype: "q8",
        device: "cpu",
        local_files_only: true,
        ...(profile === "compact" ? { session_options: { intraOpNumThreads: 1, interOpNumThreads: 1, executionMode: "sequential", enableCpuMemArena: false, enableMemPattern: false } } : {}),
      });
    })().catch(() => {
      loading = null;
      throw new IdentityError(
        503,
        "EMBEDDINGS_UNAVAILABLE",
        "Prepará el modelo local con npm run rag:setup.",
      );
    });
  return loading;
}
async function embed(text, kind = "query") {
  if (
    !["query", "passage"].includes(kind) ||
    typeof text !== "string" ||
    !text.trim()
  )
    throw new IdentityError(
      422,
      "EMBEDDINGS_INPUT",
      "El texto para búsqueda no es válido.",
    );
  const extractor = await load();
  const input = `${kind}: ${text}`;
  const tokens = await extractor.tokenizer(input, { truncation: false });
  if (tokens.input_ids.dims.at(-1) > 512)
    throw new IdentityError(
      422,
      "EMBEDDINGS_TOO_LONG",
      "El fragmento supera el límite del modelo; dividilo antes de indexar.",
    );
  const output = await extractor(input, { pooling: "mean", normalize: true });
  const vector = Array.from(output.data);
  if (vector.length !== 384 || vector.some((n) => !Number.isFinite(n)))
    throw new IdentityError(
      503,
      "EMBEDDINGS_INVALID",
      "El modelo local no produjo un vector válido.",
    );
  return vector;
}
function cosine(a, b) {
  if (a.length !== 384 || b.length !== 384)
    throw new Error("Invalid embedding dimensions");
  return a.reduce((sum, n, i) => sum + n * b[i], 0);
}
async function status() {
  const ready = await fs
    .access(path.join(DIRECTORY, MODEL, "onnx/model_quantized.onnx"))
    .then(
      () => true,
      () => false,
    );
  return {
    modelo: "intfloat/multilingual-e5-small",
    conversion: MODEL,
    revision: REVISION,
    dimensiones: 384,
    local: true,
    disponible: ready,
  };
}
module.exports = { embed, cosine, status, MODEL, REVISION, DIRECTORY };
