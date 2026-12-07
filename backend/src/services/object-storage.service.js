const fs = require("node:fs/promises"),
  path = require("node:path");
const { IdentityError } = require("./identity.service");
function createObjectStorage(
  config = require("../config/object-storage").readObjectStorage(),
  fetcher = fetch,
) {
  const fail = () => {
    throw new IdentityError(
      503,
      "STORAGE_UNAVAILABLE",
      "No pudimos acceder al archivo. Volvé a intentarlo.",
    );
  };
  function validate(area, key) {
    if (
      !["photos", "documents"].includes(area) ||
      !/^[a-f0-9-]{36}\.(webp|pdf|docx|txt)$/.test(key)
    )
      throw new IdentityError(404, "NOT_FOUND", "Archivo no disponible.");
  }
  const local = (area, key) =>
    path.resolve(
      __dirname,
      "../../../.local",
      process.env.NODE_ENV === "test"
        ? area === "photos"
          ? "test-uploads"
          : "test-documents"
        : area === "photos"
          ? "uploads"
          : "documents",
      key,
    );
  async function request(suffix, options = {}) {
    try {
      return await fetcher(config.url + "/storage/v1/" + suffix, {
        ...options,
        redirect: "error",
        signal: AbortSignal.timeout(20000),
        headers: {
          apikey: config.key,
          ...(!config.key.startsWith("sb_secret_")
            ? { Authorization: "Bearer " + config.key }
            : {}),
          ...options.headers,
        },
      });
    } catch {
      fail();
    }
  }
  async function verify() {
    if (config.provider === "local") return;
    const response = await request("bucket/" + config.bucket);
    if (!response.ok) fail();
    let value;
    try {
      value = await response.json();
    } catch {
      fail();
    }
    if (value.id !== config.bucket || value.public !== false) fail();
  }
  return {
    verify,
    async put(area, key, bytes, mime) {
      validate(area, key);
      if (bytes.length > 6 * 1024 * 1024) fail();
      if (config.provider === "local") {
        const target = local(area, key);
        await fs.mkdir(path.dirname(target), { recursive: true });
        await fs.writeFile(target, bytes, { flag: "wx" });
        return;
      }
      await verify();
      const response = await request(
        "object/" + config.bucket + "/" + area + "/" + key,
        {
          method: "POST",
          headers: { "Content-Type": mime, "x-upsert": "false" },
          body: bytes,
        },
      );
      if (!response.ok) fail();
    },
    async read(area, key) {
      validate(area, key);
      if (config.provider === "local")
        return fs.readFile(local(area, key)).catch(() => {
          throw new IdentityError(404, "NOT_FOUND", "Archivo no disponible.");
        });
      await verify();
      const response = await request(
        "object/authenticated/" + config.bucket + "/" + area + "/" + key,
      );
      if (response.status === 404)
        throw new IdentityError(404, "NOT_FOUND", "Archivo no disponible.");
      if (
        !response.ok ||
        Number(response.headers.get("content-length") || 0) > 6 * 1024 * 1024
      )
        fail();
      const chunks = [];
      let total = 0;
      try {
        for await (const chunk of response.body) {
          total += chunk.length;
          if (total > 6 * 1024 * 1024) {
            fail();
          }
          chunks.push(Buffer.from(chunk));
        }
      } catch {
        fail();
      }
      return Buffer.concat(chunks);
    },
    async remove(area, key) {
      validate(area, key);
      if (config.provider === "local")
        return fs.unlink(local(area, key)).catch(() => {});
      await verify();
      const response = await request("object/" + config.bucket, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: [area + "/" + key] }),
      });
      if (!response.ok) fail();
    },
  };
}
module.exports = { createObjectStorage };
