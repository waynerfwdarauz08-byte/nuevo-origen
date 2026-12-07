const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { readConfig } = require("../src/config/env");
const { readSecurity } = require("../src/config/security");
const {
  createObjectStorage,
} = require("../src/services/object-storage.service");
const {
  createGmailMailTransport,
} = require("../src/services/gmail-mail-transport");
const {
  productionSecurity,
  uploadPath,
} = require("../src/middlewares/production-security");
const request = require("supertest");
const express = require("express");
const production = () => ({
  NODE_ENV: "production",
  PRODUCTION_ENABLED: "true",
  DB_HOST: "db.example.supabase.co",
  DB_PORT: "5432",
  DB_NAME: "postgres",
  DB_USER: "nuevo_origen_app",
  DB_PASSWORD: randomBytes(32).toString("hex"),
  DB_SSL_REQUIRED: "true",
  DB_SSL_CA_BASE64: Buffer.from(
    require("node:tls").rootCertificates[0],
  ).toString("base64"),
  JWT_SECRET: randomBytes(48).toString("hex"),
  PROXY_SHARED_SECRET: randomBytes(32).toString("hex"),
  APP_ORIGINS: "https://nuevo-origen.vercel.app",
});
test("producción: TLS verificado, rol separado y cookies seguras; configuraciones inseguras rechazadas", () => {
  const env = production(),
    db = readConfig(env),
    security = readSecurity(env);
  assert.equal(db.database.dialectOptions.ssl.rejectUnauthorized, true);
  assert.equal(db.host, "0.0.0.0");
  assert.equal(security.cookieName, "__Host-no_session");
  assert.equal(security.secure, true);
  for (const change of [
    { DB_SSL_CA_BASE64: "" },
    { DB_USER: "postgres" },
    { DB_PORT: "6543" },
    { DB_HOST: "localhost" },
    { DB_NAME: "nuevo_origen_test" },
  ])
    assert.throws(() => readConfig({ ...env, ...change }));
  for (const change of [
    { APP_ORIGINS: "http://example.com" },
    { APP_ORIGINS: "https://localhost" },
    { APP_ORIGINS: "https://127.0.0.1" },
    { PROXY_SHARED_SECRET: "" },
  ])
    assert.throws(() => readSecurity({ ...env, ...change }));
});
test("Render: arranque inicial usa solo su origen HTTPS asignado; Vercel explícito prevalece", () => {
  const { APP_ORIGINS, ...base } = production();
  const render = { ...base, RENDER: "true", RENDER_EXTERNAL_URL: "https://nuevo-origen-api.onrender.com" };
  assert.deepEqual(readSecurity(render).origins, [render.RENDER_EXTERNAL_URL]);
  assert.deepEqual(readSecurity({ ...render, APP_ORIGINS }).origins, [APP_ORIGINS]);
  assert.throws(() => readSecurity(base));
  assert.throws(() => readSecurity({ ...render, RENDER: "false" }));
  for (const bad of [
    "http://nuevo-origen-api.onrender.com",
    "https://otro.ejemplo.com",
    "https://nuevo-origen-api.onrender.com/ruta",
    "https://usuario@nuevo-origen-api.onrender.com",
    "https://nuevo-origen-api.onrender.com:443",
  ]) assert.throws(() => readSecurity({ ...render, RENDER_EXTERNAL_URL: bad }));
});
test("gateway: rechaza acceso directo y cabeceras falsificadas; IP solo del proxy autenticado", async () => {
  const secret = randomBytes(32).toString("hex"),
    app = express();
  app.use(productionSecurity({ production: true, proxySecret: secret }));
  app.get("/api/prueba", (req, res) => res.json({ ip: req.verifiedClientIp }));
  await request(app)
    .get("/api/prueba")
    .set("X-NO-Client-IP", "1.2.3.4")
    .expect(403);
  await request(app)
    .get("/api/prueba")
    .set("X-NO-Proxy-Key", secret)
    .set("X-NO-Client-IP", "inválida")
    .expect(403);
  const response = await request(app)
    .get("/api/prueba")
    .set("X-NO-Proxy-Key", secret)
    .set("X-NO-Client-IP", "1.2.3.4")
    .expect(200);
  assert.equal(response.body.ip, "1.2.3.4");
  assert.match(response.headers["cache-control"], /no-store/);
  assert.equal(uploadPath.test("/api/ofertas/1/fotos"), true);
  assert.equal(uploadPath.test("/api/ofertas/1/fotos/2"), false);
});
test("almacenamiento: bucket privado obligatorio, límites y rutas seguras, sin fallback local", async () => {
  const config = {
      provider: "supabase",
      url: "https://example.supabase.co",
      bucket: "privado",
      key: "ficticio",
    },
    key = "12345678-1234-1234-1234-123456789abc.txt";
  const calls = [],
    storage = createObjectStorage(config, async (url, options) => {
      calls.push({ url, options });
      return url.includes("/bucket/")
        ? Response.json({ id: "privado", public: false })
        : new Response("contenido");
    });
  assert.equal((await storage.read("documents", key)).toString(), "contenido");
  assert.match(calls[1].url, /object\/authenticated\/privado\/documents\//);
  await assert.rejects(storage.read("documents", "../secreto.txt"), {
    status: 404,
  });
  await assert.rejects(
    storage.put(
      "documents",
      key,
      Buffer.alloc(6 * 1024 * 1024 + 1),
      "text/plain",
    ),
  );
  const publicStorage = createObjectStorage(config, async () =>
    Response.json({ id: "privado", public: true }),
  );
  await assert.rejects(publicStorage.read("documents", key));
  const offline = createObjectStorage(config, async () => {
    throw Error("valor privado del proveedor");
  });
  await assert.rejects(
    offline.read("documents", key),
    (error) => !error.message.includes("valor privado"),
  );
});
test("Gmail API: MIME UTF-8, HTTPS y aceptación real del proveedor requerida, sin llamadas externas", async () => {
  const config = { from: "remitente@example.test" },
    client = { getAccessToken: async () => ({ token: "token-ficticio" }) };
  let sent;
  const transport = createGmailMailTransport(config, {
    client,
    fetcher: async (url, options) => {
      sent = { url, options };
      return Response.json({ id: "ficticio" });
    },
  });
  const result = await transport.sendMail({
    to: "destino@example.test",
    subject: "Recuperación",
    text: "Texto seguro",
  });
  assert.deepEqual(result.accepted, ["destino@example.test"]);
  assert.equal(
    sent.url,
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
  );
  assert.equal(sent.options.redirect, "error");
  const mime = Buffer.from(
    JSON.parse(sent.options.body).raw,
    "base64url",
  ).toString();
  assert.match(mime, /From: Nuevo Origen <remitente@example.test>/);
  assert.match(mime, /Texto seguro/);
  const denied = createGmailMailTransport(config, {
    client,
    fetcher: async () => new Response("secreto", { status: 403 }),
  });
  await assert.rejects(
    denied.sendMail({ to: "destino@example.test", text: "Hola" }),
    { message: "GMAIL_DELIVERY_FAILED" },
  );
});
test("SQL productivo: inventario completo sin credenciales ni ejecución remota", async () => {
  const {
    inventory,
    securitySql,
  } = require("../scripts/generate-production-sql");
  const tables = await inventory();
  assert.ok(tables.length >= 50);
  const sql = securitySql(tables);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /FROM PUBLIC, anon, authenticated/);
  assert.throws(() => securitySql([{ name: "tabla; DROP TABLE usuarios" }]));
});
test(
  "límites PostgreSQL: dos instancias comparten contador atómico y vencimiento",
  { skip: process.env.RUN_SQL_TESTS !== "1" },
  async () => {
    assert.equal(readConfig().database.database, "nuevo_origen_test");
    const db = require("../src/models").sequelize;
    const {
      PostgresRateStore,
    } = require("../src/services/postgres-rate-store");
    const stores = [new PostgresRateStore(db), new PostgresRateStore(db)];
    stores.forEach((store) => store.init({ windowMs: 60000 }));
    const key = randomBytes(32).toString("hex");
    try {
      const results = await Promise.all(
        Array.from({ length: 20 }, (_, i) => stores[i % 2].increment(key)),
      );
      assert.deepEqual(
        results.map((r) => r.totalHits).sort((a, b) => a - b),
        Array.from({ length: 20 }, (_, i) => i + 1),
      );
      await db.query(
        "UPDATE limites_solicitudes SET vence_en = NOW() - interval '1 second' WHERE clave = :key",
        { replacements: { key } },
      );
      assert.equal((await stores[1].increment(key)).totalHits, 1);
      await stores[0].decrement(key);
      assert.equal((await stores[1].increment(key)).totalHits, 1);
    } finally {
      await stores[0].resetKey(key);
      await db.close();
    }
  },
);
