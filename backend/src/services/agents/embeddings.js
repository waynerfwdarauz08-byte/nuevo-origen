const path = require("node:path");
const fs = require("node:fs/promises");
const { createReadStream } = require("node:fs");
const { createHash } = require("node:crypto");
const { IdentityError } = require("../identity.service");

const MODEL = "hotchpotch/bekko-static-embedding-v1";
const REVISION = "c18167b8f244c1bc6de21ce9b710bac8a29c4615";
const DIMENSIONS = 512;
const FILES = Object.freeze({
  "tokenizer.json": "308823060352e35bf9fff6b42ef343f31cc68fa800e284568cc44e9cc0f70a73",
  "onnx/model_int8_dim512.onnx": "2b906189a954cc1df2fa8ccc463a7e304dfc088f9aa2e6e0b928b24ae4200f22",
});
const DIRECTORY = process.env.EMBEDDINGS_MODEL_DIR
  ? path.resolve(process.env.EMBEDDINGS_MODEL_DIR)
  : path.resolve(__dirname, "../../../../.local/models");
let loading;
let inferenceQueue = Promise.resolve();
let waiting = 0;

async function verifyFiles() {
  const root = path.join(DIRECTORY, MODEL);
  const manifest = JSON.parse(await fs.readFile(path.join(root, "revision-local.json"), "utf8"));
  if (manifest.modelo !== MODEL || manifest.revision !== REVISION) throw Error("MODEL_REVISION");
  for (const [file, expected] of Object.entries(FILES)) {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(path.join(root, file), { highWaterMark: 1024 * 1024 })) hash.update(chunk);
    if (hash.digest("hex") !== expected || manifest.archivos[file]?.sha256 !== expected)
      throw Error("MODEL_INTEGRITY");
  }
  return root;
}

async function load() {
  if (!loading) {
    loading = (async () => {
      const root = await verifyFiles();
      const ort = require("onnxruntime-node");
      const { Tokenizer } = require("@huggingface/tokenizers");
      const tokenizer = new Tokenizer(
        JSON.parse(await fs.readFile(path.join(root, "tokenizer.json"), "utf8")),
        {},
      );
      const session = await ort.InferenceSession.create(
        path.join(root, "onnx/model_int8_dim512.onnx"),
        {
          intraOpNumThreads: 1,
          interOpNumThreads: 1,
          executionMode: "sequential",
          enableCpuMemArena: false,
          enableMemPattern: false,
        },
      );
      if (session.inputNames.join() !== "input_ids,attention_mask" ||
          session.outputNames.join() !== "sentence_embedding") throw Error("MODEL_SCHEMA");
      return { ort, tokenizer, session };
    })().catch(() => {
      loading = null;
      throw new IdentityError(503, "EMBEDDINGS_UNAVAILABLE", "El índice documental no está disponible temporalmente.");
    });
  }
  return loading;
}

async function embed(text, kind = "query") {
  if (!["query", "passage"].includes(kind) || typeof text !== "string" || !text.trim())
    throw new IdentityError(422, "EMBEDDINGS_INPUT", "El texto para búsqueda no es válido.");
  const { ort, tokenizer, session } = await load();
  const encoding = tokenizer.encode(text);
  if (encoding.ids.length > 512)
    throw new IdentityError(422, "EMBEDDINGS_TOO_LONG", "El fragmento supera el límite del modelo; dividilo antes de indexar.");
  const ids = BigInt64Array.from(encoding.ids, BigInt);
  const mask = BigInt64Array.from(encoding.attention_mask, BigInt);
  if (waiting >= 8)
    throw new IdentityError(503, "EMBEDDINGS_BUSY", "La búsqueda documental está ocupada. Intentá de nuevo.");
  const feeds = {
    input_ids: new ort.Tensor("int64", ids, [1, ids.length]),
    attention_mask: new ort.Tensor("int64", mask, [1, mask.length]),
  };
  waiting++;
  const current = inferenceQueue.then(() => session.run(feeds));
  inferenceQueue = current.then(() => undefined, () => undefined);
  let output;
  try {
    output = await current;
  } finally {
    waiting--;
  }
  const vector = Array.from(output.sentence_embedding.data);
  const norm = Math.hypot(...vector);
  if (vector.length !== DIMENSIONS || !Number.isFinite(norm) || norm <= 0)
    throw new IdentityError(503, "EMBEDDINGS_INVALID", "El modelo local no produjo un vector válido.");
  return vector.map((value) => value / norm);
}

function cosine(a, b) {
  if (a.length !== DIMENSIONS || b.length !== DIMENSIONS)
    throw new Error("Invalid embedding dimensions");
  return a.reduce((sum, n, i) => sum + n * b[i], 0);
}

async function status() {
  const ready = await fs.access(path.join(DIRECTORY, MODEL, "onnx/model_int8_dim512.onnx"))
    .then(() => true, () => false);
  return { modelo: MODEL, revision: REVISION, dimensiones: DIMENSIONS, local: true, disponible: ready };
}

module.exports = { embed, cosine, status, MODEL, REVISION, DIMENSIONS, FILES, DIRECTORY };
