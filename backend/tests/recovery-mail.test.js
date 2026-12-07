const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  request = require("supertest"),
  { randomUUID, randomBytes } = require("node:crypto"),
  { execFileSync } = require("node:child_process"),
  path = require("node:path");
const { readMailConfig } = require("../src/config/mail");
test("correo: desactivado sin configuración y TLS obligatorio sin secretos en errores", () => {
  assert.deepEqual(readMailConfig({}), { enabled: false });
  assert.throws(
    () => readMailConfig({ MAIL_ENABLED: "true" }),
    /configuración segura/,
  );
  assert.throws(
    () =>
      readMailConfig({
        MAIL_ENABLED: "true",
        SMTP_PASSWORD: "credencial-ficticia-no-publicar-en-error",
      }),
    (e) => !e.message.includes("credencial"),
  );
  const env = {
    MAIL_ENABLED: "true",
    SMTP_HOST: "smtp.example.test",
    SMTP_PORT: "587",
    SMTP_USER: "ficticio",
    SMTP_PASSWORD: "valor-ficticio",
    SMTP_FROM: "soporte@example.test",
    MAIL_OUTBOX_KEY: randomBytes(32).toString("base64"),
  };
  assert.equal(readMailConfig(env, "http://127.0.0.1:5173").enabled, true);
  assert.throws(() => readMailConfig({ ...env, SMTP_PORT: "25" }));
});
test(
  "recuperación por correo: cola cifrada y PostgreSQL exclusivo, sin envíos reales",
  { skip: process.env.RUN_SQL_TESTS !== "1" },
  async (t) => {
    process.env.NODE_ENV = "test";
    assert.equal(
      require("../src/config/env").readConfig().database.database,
      "nuevo_origen_test",
    );
    const cli = path.resolve("node_modules/sequelize-cli/lib/sequelize");
    for (const cmd of ["db:migrate", "db:seed:all"])
      execFileSync(process.execPath, [cli, cmd, "--env", "test"], {
        env: process.env,
        stdio: "pipe",
      });
    const m = require("../src/models"),
      config = {
        enabled: true,
        key: randomBytes(32).toString("base64"),
        from: "soporte@example.test",
        origin: "http://127.0.0.1:5173",
      };
    const factory = (transport) =>
      require("../src/services/recovery-mail.service").createRecoveryMailService(
        m,
        config,
        transport,
      );
    const security = {
      ...require("../src/config/security").readSecurity({
        JWT_SECRET: randomBytes(48).toString("hex"),
      }),
      mail: config,
      loginLimit: 100,
      ipLimit: 100,
    };
    const app = require("../src/app").createApp({
      database: m.sequelize,
      models: m,
      security,
    });
    const password = "PruebaCorreo_12345";
    async function user() {
      const email = `correo-${randomUUID()}@example.test`;
      const company = await m.Empresa.create({
        nombre: "Empresa ficticia",
        sector: "Pruebas",
        correo_contacto: email,
        ubicacion_publica: "Cantón ficticio",
        estado: "activa",
      });
      const row = await m.Usuario.create({
        nombre: "Persona ficticia",
        correo: email,
        password_hash: await require("bcryptjs").hash(password, 12),
        empresa_id: company.id,
        estado: "activo",
      });
      return { row, company, email };
    }
    async function change(agent, url, body) {
      const csrf = (await agent.get("/api/auth/csrf").expect(200)).body
        .csrfToken;
      return agent
        .post("/api" + url)
        .set("Origin", "http://127.0.0.1:5173")
        .set("X-CSRF-Token", csrf)
        .send(body);
    }
    async function enqueue(service, email) {
      await service.request(email);
      return m.CorreoRecuperacion.findOne({ order: [["id", "DESC"]] });
    }
    try {
      await t.test(
        "solicitudes conocidas/desconocidas indistinguibles, cifrado y CSRF",
        async () => {
          const u = await user(),
            a = request.agent(app),
            b = request.agent(app);
          const known = await change(a, "/auth/recuperacion", {
              correo: u.email,
            }),
            unknown = await change(b, "/auth/recuperacion", {
              correo: "inexistente@example.test",
            });
          assert.equal(known.status, 202);
          assert.deepEqual(known.body, unknown.body);
          assert.equal(known.body.correo_enviado, false);
          const jobs = await m.CorreoRecuperacion.findAll({
            order: [["id", "DESC"]],
            limit: 2,
          });
          assert.ok(!JSON.stringify(jobs).includes(u.email));
          assert.ok(!JSON.stringify(jobs).includes("inexistente@example.test"));
          await request(app)
            .post("/api/auth/recuperacion")
            .send({ correo: u.email })
            .expect(403);
          assert.equal(
            (await change(a, "/auth/recuperacion", { correo: "no-correo" }))
              .status,
            400,
          );
          const service = factory({
            sendMail: async () => {
              throw Error("No debe enviar para desconocidos");
            },
          });
          await service.processOne(jobs[0].id);
          assert.equal((await jobs[0].reload()).estado, "descartado");
          assert.equal(jobs[0].contenido_cifrado, null);
          // Avoid leaving a pending request encrypted with this test's private key.
          await m.CorreoRecuperacion.update(
            { creada_en: new Date(Date.now() - 7200000) },
            { where: { id: jobs[1].id } },
          );
          await service.processOne(jobs[1].id);
        },
      );
      await t.test(
        "entrega aceptada por transporte ficticio, uso único y cierre de sesiones",
        async () => {
          const u = await user(),
            sent = [];
          const service = factory({
            sendMail: async (message) => {
              sent.push(message);
              return { accepted: [message.to] };
            },
          });
          const agent = request.agent(app);
          assert.equal(
            (await change(agent, "/auth/login", { correo: u.email, password }))
              .status,
            200,
          );
          const job = await enqueue(service, u.email);
          await service.processOne(job.id);
          assert.equal(sent.length, 1);
          assert.ok(
            sent[0].text.includes(config.origin + "/restablecer#token="),
          );
          const token = sent[0].text.match(/#token=([a-f0-9]{64})/)[1];
          assert.equal((await job.reload()).estado, "enviado");
          assert.equal(job.contenido_cifrado, null);
          const record = await m.TokenAccion.unscoped().findByPk(
            job.token_accion_id,
          );
          assert.notEqual(record.token_hash, token);
          const anonymous = request.agent(app),
            next = "NuevaClaveFicticia_123";
          assert.equal(
            (
              await change(anonymous, "/auth/restablecer", {
                token,
                password: next,
              })
            ).status,
            200,
          );
          await agent.get("/api/auth/sesion").expect(401);
          assert.equal(
            (
              await change(anonymous, "/auth/restablecer", {
                token,
                password: next,
              })
            ).status,
            410,
          );
          assert.equal(
            (
              await change(anonymous, "/auth/login", {
                correo: u.email,
                password: next,
              })
            ).status,
            200,
          );
        },
      );
      await t.test(
        "fallos reintentan el mismo enlace y tras tres rechazos revocan el token",
        async () => {
          const u = await user(),
            sent = [];
          const service = factory({
            sendMail: async (message) => {
              sent.push(message);
              throw Error(
                "Fallo SMTP ficticio con datos que nunca se persisten",
              );
            },
          });
          const job = await enqueue(service, u.email);
          for (let attempt = 1; attempt <= 3; attempt++) {
            await m.CorreoRecuperacion.update(
              { proximo_intento: new Date(Date.now() - 1000) },
              { where: { id: job.id } },
            );
            await service.processOne(job.id);
          }
          await job.reload();
          assert.equal(job.estado, "fallido");
          assert.equal(job.intentos, 3);
          assert.equal(job.contenido_cifrado, null);
          assert.equal(job.ultimo_error, "DELIVERY_FAILED");
          assert.equal(new Set(sent.map((v) => v.text)).size, 1);
          assert.equal(new Set(sent.map((v) => v.messageId)).size, 1);
          assert.ok(
            (await m.TokenAccion.findByPk(job.token_accion_id)).revocado_en,
          );
        },
      );
      await t.test(
        "trabajadores concurrentes no procesan simultáneamente el mismo trabajo",
        async () => {
          const u = await user();
          let count = 0;
          const service = factory({
            sendMail: async (message) => {
              count++;
              return { accepted: [message.to] };
            },
          });
          const job = await enqueue(service, u.email);
          await Promise.all([
            service.processOne(job.id),
            service.processOne(job.id),
          ]);
          assert.equal(count, 1);
          assert.equal((await job.reload()).estado, "enviado");
          const duplicate = await enqueue(service, u.email);
          await service.processOne(duplicate.id);
          assert.equal(count, 1);
          assert.equal((await duplicate.reload()).estado, "descartado");
        },
      );
      await t.test(
        "cuentas inactivas, trabajos caducados y reservas agotadas se descartan",
        async () => {
          const u = await user(),
            service = factory({
              sendMail: async () => {
                throw Error("No enviar");
              },
            });
          await u.row.update({ estado: "inactivo" });
          const inactive = await enqueue(service, u.email);
          await service.processOne(inactive.id);
          assert.equal((await inactive.reload()).estado, "descartado");
          const expired = await enqueue(service, u.email);
          await expired.update({ creada_en: new Date(Date.now() - 7200000) });
          await service.processOne(expired.id);
          assert.equal((await expired.reload()).estado, "descartado");
          const crashed = await enqueue(service, u.email);
          await crashed.update({
            estado: "procesando",
            intentos: 3,
            bloqueado_hasta: new Date(Date.now() - 1000),
          });
          await service.processOne(crashed.id);
          assert.equal((await crashed.reload()).estado, "fallido");
        },
      );
    } finally {
      await m.sequelize.close();
    }
  },
);
