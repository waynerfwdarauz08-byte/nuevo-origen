const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  request = require("supertest"),
  { randomUUID, randomBytes } = require("node:crypto"),
  { execFileSync } = require("node:child_process"),
  path = require("node:path");
test(
  "Google: acceso, registro, vinculación y aislamiento en PostgreSQL exclusivo",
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
      security = {
        ...require("../src/config/security").readSecurity({
          JWT_SECRET: randomBytes(48).toString("hex"),
          GOOGLE_CLIENT_ID: "123-fixture.apps.googleusercontent.com",
        }),
        loginLimit: 100,
        registerLimit: 100,
        ipLimit: 300,
      };
    const claims = new Map(),
      password = "GoogleFicticio_12345",
      tag = randomUUID();
    const app = require("../src/app").createApp({
      database: m.sequelize,
      models: m,
      security,
      googleVerifier: async (credential) => {
        if (!claims.has(credential))
          throw new (require("../src/services/identity.service").IdentityError)(
            401,
            "GOOGLE_INVALID",
            "Acceso no válido.",
          );
        return claims.get(credential);
      },
    });
    const policies = (
      await request(app).get("/api/politicas")
    ).body.politicas.map((p) => ({
      tipo: p.tipo,
      version: p.version,
      aceptada: true,
    }));
    async function change(agent, url, body, method = "post") {
      const csrf = (await agent.get("/api/auth/csrf").expect(200)).body
        .csrfToken;
      return agent[method]("/api" + url)
        .set("Origin", "http://127.0.0.1:5173")
        .set("X-CSRF-Token", csrf)
        .send(body);
    }
    const data = (email) => ({
      empresa: {
        nombre: "Empresa ficticia " + tag,
        sector: "Pruebas",
        correo_contacto: email,
        ubicacion_publica: "Cantón ficticio",
      },
      usuario: { nombre: "Persona ficticia", correo: email, password },
      aceptaciones: policies,
      comunicaciones_opcionales: false,
    });
    async function credential(
      agent,
      email,
      subject = randomUUID(),
      purpose = "acceso",
    ) {
      const endpoint =
        purpose === "acceso"
          ? "/auth/google/desafio"
          : "/mi-cuenta/google/desafio";
      const start = await change(agent, endpoint, {});
      assert.equal(start.status, 200);
      const value = randomBytes(32).toString("hex");
      claims.set(value, {
        subject,
        email,
        name: "Persona ficticia",
        nonce: start.body.nonce,
      });
      return value;
    }
    try {
      let email = `google-${tag}@gmail.com`,
        subject = randomUUID(),
        a = request.agent(app),
        userId;
      await t.test(
        "sin configuración no simula conexión; CSRF y campos prohibidos",
        async () => {
          const disabled = require("../src/app").createApp({
            database: m.sequelize,
            models: m,
            security: { ...security, googleClientId: "" },
          });
          assert.equal(
            (await request(disabled).get("/api/auth/google/config")).body
              .habilitado,
            false,
          );
          const anonymous = request.agent(disabled);
          assert.equal(
            (await change(anonymous, "/auth/google/desafio", {})).status,
            503,
          );
          await request(app)
            .post("/api/auth/google/desafio")
            .send({})
            .expect(403);
          assert.equal(
            (
              await change(a, "/auth/google/login", {
                credential: "a".repeat(32),
                empresa_id: "1",
              })
            ).status,
            400,
          );
        },
      );
      await t.test(
        "registro real transaccional, contraseña propia, políticas y rol empresarial",
        async () => {
          const value = await credential(a, email, subject);
          const preview = await change(a, "/auth/google/login", {
            credential: value,
          });
          assert.equal(preview.status, 200);
          assert.equal(preview.body.registro_requerido, true);
          const forbidden = await change(a, "/auth/google/registro", {
            ...data(email),
            credential: value,
            roles: ["administrador_plataforma"],
          });
          assert.equal(forbidden.status, 400);
          const result = await change(a, "/auth/google/registro", {
            ...data(email),
            credential: value,
          });
          assert.equal(result.status, 201);
          userId = result.body.usuario.id;
          assert.deepEqual(result.body.roles, ["administrador_empresa"]);
          assert.ok(
            result.headers["set-cookie"].some((c) => c.includes("HttpOnly")),
          );
          assert.equal(
            await m.Aceptacion.count({ where: { usuario_id: userId } }),
            2,
          );
          assert.equal(
            (await m.Consentimiento.findOne({ where: { usuario_id: userId } }))
              .otorgado,
            false,
          );
          assert.equal(
            (await a.get("/api/auth/sesion").expect(200)).body.usuario.id,
            userId,
          );
          assert.equal(
            await m.IdentidadGoogle.count({ where: { usuario_id: userId } }),
            1,
          );
        },
      );
      await t.test(
        "sesión de Google usa permisos actuales y nonce de uso único",
        async () => {
          const b = request.agent(app),
            value = await credential(b, email, subject);
          assert.equal(
            (await change(b, "/auth/google/login", { credential: value }))
              .status,
            200,
          );
          assert.equal(
            (await change(b, "/auth/google/login", { credential: value }))
              .status,
            401,
          );
          const fresh = await credential(b, email, subject);
          const outsider = request.agent(app);
          assert.equal(
            (
              await change(outsider, "/auth/google/login", {
                credential: fresh,
              })
            ).status,
            401,
          );
          const nonce = claims.get(fresh).nonce;
          await m.DesafioGoogle.update(
            { vence_en: new Date(Date.now() - 1000) },
            {
              where: {
                hash: require("node:crypto")
                  .createHash("sha256")
                  .update(nonce)
                  .digest("hex"),
              },
            },
          );
          assert.equal(
            (await change(b, "/auth/google/login", { credential: fresh }))
              .status,
            401,
          );
          const invalid = await credential(b, email, subject);
          claims.get(invalid).nonce = "b".repeat(64);
          assert.equal(
            (await change(b, "/auth/google/login", { credential: invalid }))
              .status,
            401,
          );
          const roles = await m.UsuarioRol.findAll({
            where: { usuario_id: userId },
            raw: true,
          });
          try {
            await m.UsuarioRol.destroy({ where: { usuario_id: userId } });
            assert.deepEqual(
              (await a.get("/api/auth/sesion").expect(200)).body.permisos,
              [],
            );
          } finally {
            await m.UsuarioRol.bulkCreate(roles);
          }
        },
      );
      await t.test(
        "dos accesos concurrentes consumen el mismo desafío una sola vez",
        async () => {
          const visitor = request.agent(app),
            value = await credential(visitor, email, subject);
          const identity =
            require("../src/services/identity.service").createIdentityService(
              m,
              security,
            );
          const service =
            require("../src/services/google.service").createGoogleService(
              m,
              security,
              identity,
              async (v) => claims.get(v),
            );
          const before = await m.Sesion.count({
            where: { usuario_id: userId },
          });
          const results = await Promise.allSettled([
            service.login(value, claims.get(value).nonce),
            service.login(value, claims.get(value).nonce),
          ]);
          assert.equal(
            results.filter((r) => r.status === "fulfilled").length,
            1,
          );
          assert.equal(
            results.filter(
              (r) =>
                r.status === "rejected" && r.reason.code === "GOOGLE_INVALID",
            ).length,
            1,
          );
          assert.equal(
            await m.Sesion.count({ where: { usuario_id: userId } }),
            before + 1,
          );
        },
      );
      await t.test(
        "cuenta existente exige vinculación explícita; nunca se fusiona por correo",
        async () => {
          const existing = request.agent(app),
            otherEmail = `existing-${tag}@gmail.com`;
          const registered = await change(
            existing,
            "/auth/registro",
            data(otherEmail),
          );
          assert.equal(registered.status, 201);
          const otherSubject = randomUUID(),
            visitor = request.agent(app),
            value = await credential(visitor, otherEmail, otherSubject);
          assert.equal(
            (await change(visitor, "/auth/google/login", { credential: value }))
              .body.registro_requerido,
            true,
          );
          assert.equal(
            (
              await change(visitor, "/auth/google/registro", {
                ...data(otherEmail),
                credential: value,
              })
            ).status,
            409,
          );
          assert.equal(
            await m.IdentidadGoogle.count({ where: { sujeto: otherSubject } }),
            0,
          );
          const link = await credential(
            existing,
            otherEmail,
            otherSubject,
            "vincular",
          );
          assert.equal(
            (
              await change(existing, "/mi-cuenta/google", {
                credential: link,
                password: "Incorrecta_12345",
              })
            ).status,
            400,
          );
          assert.equal(
            (
              await change(existing, "/mi-cuenta/google", {
                credential: link,
                password,
              })
            ).status,
            200,
          );
          assert.equal(
            (await existing.get("/api/mi-cuenta/google").expect(200)).body
              .vinculada,
            true,
          );
          assert.equal(
            (await a.get("/api/mi-cuenta/google").expect(200)).body.vinculada,
            true,
          );
          const exported = await change(existing, "/mi-cuenta/exportacion", {
            password,
          });
          assert.equal(exported.status, 200);
          assert.equal(exported.body.accesos_vinculados[0].proveedor, "google");
          assert.ok(!JSON.stringify(exported.body).includes(otherSubject));
          const login = await credential(visitor, otherEmail, otherSubject);
          const session = await change(visitor, "/auth/google/login", {
            credential: login,
          });
          assert.equal(session.body.usuario.id, registered.body.usuario.id);
          assert.notEqual(
            session.body.empresa.id,
            (await a.get("/api/auth/sesion")).body.empresa.id,
          );
          assert.equal(
            (
              await change(
                existing,
                "/mi-cuenta/google",
                { password },
                "delete",
              )
            ).status,
            200,
          );
          await visitor.get("/api/auth/sesion").expect(401);
          await existing.get("/api/auth/sesion").expect(200);
        },
      );
      await t.test(
        "auditoría fallida revierte empresa, cuenta, identidad y consumo del nonce",
        async () => {
          const visitor = request.agent(app),
            mail = `rollback-${tag}@gmail.com`,
            value = await credential(visitor, mail);
          const before = await m.Empresa.count();
          m.Auditoria.addHook("beforeCreate", "google-fail", (row) => {
            if (row.accion === "google.vinculado")
              throw Error("Fallo ficticio");
          });
          try {
            assert.equal(
              (
                await change(visitor, "/auth/google/registro", {
                  ...data(mail),
                  credential: value,
                })
              ).status,
              500,
            );
          } finally {
            m.Auditoria.removeHook("beforeCreate", "google-fail");
          }
          assert.equal(await m.Empresa.count(), before);
          assert.equal(await m.Usuario.count({ where: { correo: mail } }), 0);
          assert.equal(
            (
              await change(visitor, "/auth/google/registro", {
                ...data(mail),
                credential: value,
              })
            ).status,
            201,
          );
        },
      );
      await t.test(
        "cuenta o empresa inactiva no recupera acceso mediante Google; auditoría sin tokens",
        async () => {
          await m.Usuario.update(
            { estado: "inactivo" },
            { where: { id: userId } },
          );
          const visitor = request.agent(app),
            value = await credential(visitor, email, subject);
          assert.equal(
            (await change(visitor, "/auth/google/login", { credential: value }))
              .status,
            401,
          );
          await m.Usuario.update(
            { estado: "activo" },
            { where: { id: userId } },
          );
          const user = await m.Usuario.findByPk(userId);
          await m.Empresa.update(
            { estado: "inactiva" },
            { where: { id: user.empresa_id } },
          );
          assert.equal(
            (await change(visitor, "/auth/google/login", { credential: value }))
              .status,
            401,
          );
          await m.Empresa.update(
            { estado: "activa" },
            { where: { id: user.empresa_id } },
          );
          const audit = JSON.stringify(
            await m.Auditoria.findAll({ where: { actor_id: userId } }),
          );
          for (const token of claims.keys()) assert.ok(!audit.includes(token));
          assert.ok(!audit.includes(password));
        },
      );
    } finally {
      await m.sequelize.close();
    }
  },
);
