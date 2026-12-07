const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readObjectStorage } = require("../src/config/object-storage");
const {
  createObjectStorage,
} = require("../src/services/object-storage.service");
const modern = "sb_secret_" + "a".repeat(40);
const env = {
  NODE_ENV: "production",
  STORAGE_PROVIDER: "supabase",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PRIVATE_BUCKET: "privado",
  SUPABASE_SECRET_KEY: modern,
};
// Tokens ficticios sin firma válida: estos casos comprueban configuración, no autenticación.
const jwt = (payload) =>
  Buffer.from("{}").toString("base64url") +
  "." +
  Buffer.from(JSON.stringify(payload)).toString("base64url") +
  ".firmaficticia";
test("Storage: admite secret y legacy service_role; rechaza claves públicas, destinos incorrectos y configuración ambigua", () => {
  assert.equal(readObjectStorage(env).key, modern);
  const service = jwt({
    role: "service_role",
    ref: "example",
    exp: Math.floor(Date.now() / 1000) + 600,
  });
  assert.equal(
    readObjectStorage({
      ...env,
      SUPABASE_SECRET_KEY: "",
      SUPABASE_SERVICE_ROLE_KEY: service,
    }).key,
    service,
  );
  for (const key of [
    "sb_publishable_" + "x".repeat(40),
    jwt({ role: "anon" }),
    jwt({ role: "service_role", ref: "otro" }),
    jwt({ role: "service_role", exp: 1 }),
    "valor-invalido",
  ]) {
    assert.throws(
      () => readObjectStorage({ ...env, SUPABASE_SECRET_KEY: key }),
      (error) => !error.message.includes(key),
    );
  }
  assert.throws(() =>
    readObjectStorage({ ...env, SUPABASE_SERVICE_ROLE_KEY: service }),
  );
  assert.throws(() =>
    readObjectStorage({
      ...env,
      SUPABASE_URL: "https://example.supabase.co.ejemplo.test",
    }),
  );
  assert.throws(() =>
    readObjectStorage({ ...env, SUPABASE_URL: "http://example.supabase.co" }),
  );
});
test("Storage: secret usa solo apikey; legacy conserva Bearer; redirecciones prohibidas", async () => {
  for (const key of [modern, jwt({ role: "service_role" })]) {
    const requests = [];
    const storage = createObjectStorage(
      {
        provider: "supabase",
        url: "https://example.supabase.co",
        bucket: "privado",
        key,
      },
      async (url, options) => {
        requests.push({ url, options });
        return url.includes("/bucket/")
          ? Response.json({ id: "privado", public: false })
          : new Response("archivo");
      },
    );
    assert.equal(
      (
        await storage.read(
          "documents",
          "12345678-1234-1234-1234-123456789abc.txt",
        )
      ).toString(),
      "archivo",
    );
    await storage.put(
      "documents",
      "12345678-1234-1234-1234-123456789abc.txt",
      Buffer.from("archivo"),
      "text/plain",
    );
    await storage.remove(
      "documents",
      "12345678-1234-1234-1234-123456789abc.txt",
    );
    for (const request of requests) {
      assert.equal(request.options.headers.apikey, key);
      assert.equal(
        request.options.headers.Authorization,
        key === modern ? undefined : "Bearer " + key,
      );
      assert.equal(request.options.redirect, "error");
    }
  }
});
test("Storage: bucket público, respuesta no autorizada y ausencia de credencial bloquean acceso", async () => {
  for (const response of [
    () => Response.json({ id: "privado", public: true }),
    () => new Response(null, { status: 401 }),
  ]) {
    const storage = createObjectStorage(
      {
        provider: "supabase",
        url: "https://example.supabase.co",
        bucket: "privado",
        key: modern,
      },
      response,
    );
    await assert.rejects(
      storage.verify(),
      (error) =>
        error.code === "STORAGE_UNAVAILABLE" && !error.message.includes(modern),
    );
  }
  assert.throws(() =>
    readObjectStorage({
      ...env,
      SUPABASE_SECRET_KEY: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
    }),
  );
});
test("asistente Storage: verifica antes de guardar, conserva otras credenciales y no sobrescribe cambios concurrentes", async () => {
  const fs = require("node:fs/promises"),
    path = require("node:path"),
    os = require("node:os"),
    dotenv = require("dotenv");
  const { configureStorage } = require("../scripts/configure-storage");
  const root = await fs.mkdtemp(
    path.join(os.tmpdir(), "nuevo-origen-storage-"),
  );
  const envFile = path.join(root, ".env.production"),
    reportFile = path.join(root, "report.json");
  const before =
    "NODE_ENV=production\nSTORAGE_PROVIDER=supabase\nSUPABASE_URL=https://example.supabase.co\nSUPABASE_PRIVATE_BUCKET=privado\nDB_HOST=aws-0-us-west-2.pooler.supabase.com\nDB_USER=nuevo_origen_app.example\nDB_PASSWORD=ficticio\nGMAIL_REFRESH_TOKEN=ficticio-conservado\n";
  try {
    await fs.writeFile(envFile, before);
    const fetcher = async (url, options) =>
      options.headers?.apikey
        ? Response.json({ id: "privado", public: false })
        : new Response(null, { status: 401 });
    const report = await configureStorage(modern, {
      envFile,
      reportFile,
      fetcher,
    });
    const after = dotenv.parse(await fs.readFile(envFile, "utf8"));
    assert.equal(after.SUPABASE_SECRET_KEY, modern);
    assert.equal(after.DB_PASSWORD, "ficticio");
    assert.equal(after.GMAIL_REFRESH_TOKEN, "ficticio-conservado");
    assert.equal(report.bucket_privado_verificado, true);
    assert.equal(report.archivos_subidos, 0);
    assert.equal(JSON.stringify(report).includes(modern), false);
    for (const missingAuthorization of [true, false]) {
      await fs.writeFile(envFile, before);
      const attempt = configureStorage(modern, {
        envFile,
        reportFile,
        fetcher: async (url, options) =>
          options.headers?.apikey
            ? Response.json({ id: "privado", public: false })
            : Response.json(
                {
                  code: "InvalidRequest",
                  message: missingAuthorization
                    ? "headers must have required property 'authorization'"
                    : "Invalid bucket parameter",
                },
                { status: 400 },
              ),
      });
      if (missingAuthorization)
        assert.equal((await attempt).metadatos_anonimos_denegados, true);
      else {
        await assert.rejects(attempt, { message: "ANONYMOUS_CHECK_FAILED" });
        assert.equal(await fs.readFile(envFile, "utf8"), before);
      }
    }
    for (const fetcher of [
      async () => new Response(null, { status: 401 }),
      async () => Response.json({ id: "privado", public: true }),
    ]) {
      await fs.writeFile(envFile, before);
      await assert.rejects(
        configureStorage(modern, { envFile, reportFile, fetcher }),
        { message: "BUCKET_CHECK_FAILED" },
      );
      assert.equal(await fs.readFile(envFile, "utf8"), before);
    }
    await fs.writeFile(envFile, before);
    await assert.rejects(
      configureStorage(modern, {
        envFile,
        reportFile,
        fetcher: async (url, options) => {
          if (options.headers?.apikey) {
            await fs.writeFile(envFile, before + "# cambio concurrente\n");
            return Response.json({ id: "privado", public: false });
          }
          return new Response(null, { status: 401 });
        },
      }),
      { message: "ENV_CHANGED" },
    );
    assert.equal(
      await fs.readFile(envFile, "utf8"),
      before + "# cambio concurrente\n",
    );
  } finally {
    if (
      !root.startsWith(
        path.resolve(os.tmpdir()) + path.sep + "nuevo-origen-storage-",
      )
    )
      throw Error("Unexpected temporary path");
    await fs.rm(root, { recursive: true, force: true });
  }
});
