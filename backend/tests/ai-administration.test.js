const { test } = require("node:test"),
  assert = require("node:assert/strict");
const request = require("supertest"),
  { randomUUID, randomBytes } = require("node:crypto");
const { execFileSync } = require("node:child_process"),
  path = require("node:path");
test(
  "Supervisión y configuración IA: autorización, privacidad, persistencia y efecto inmediato",
  { skip: process.env.RUN_SQL_TESTS !== "1" },
  async (t) => {
    process.env.NODE_ENV = "test";
    assert.equal(
      require("../src/config/env").readConfig().database.database,
      "nuevo_origen_test",
    );
    const cli = path.resolve("node_modules/sequelize-cli/lib/sequelize");
    for (const command of ["db:migrate", "db:seed:all"])
      execFileSync(process.execPath, [cli, command, "--env", "test"], {
        env: process.env,
        stdio: "pipe",
      });
    const m = require("../src/models"),
      tag = randomUUID(),
      origin = "http://127.0.0.1:5173";
    const baseline = (await m.ConfiguracionIA.findByPk(1)).toJSON();
    let calls = 0;
    const provider = {
      status: () => ({
        configurado: true,
        retencion_cero_confirmada: true,
        modelo: "config-prueba-" + tag,
      }),
      generate: async (args) => {
        calls++;
        return {
          respuesta: "Borrador ficticio autorizado.",
          fuentes: [args.sourceIds[0]],
          limitaciones: ["Revisión humana necesaria."],
        };
      },
    };
    const security = {
      ...require("../src/config/security").readSecurity({
        JWT_SECRET: randomBytes(48).toString("hex"),
      }),
      registerLimit: 100,
      loginLimit: 100,
      ipLimit: 300,
    };
    const app = require("../src/app").createApp({
      models: m,
      database: m.sequelize,
      security,
      aiProvider: provider,
    });
    const policies = (
      await request(app).get("/api/politicas")
    ).body.politicas.map((p) => ({
      tipo: p.tipo,
      version: p.version,
      aceptada: true,
    }));
    async function mutate(client, url, body, method = "post") {
      const token = (await client.get("/api/auth/csrf")).body.csrfToken;
      return client[method]("/api" + url)
        .set("Origin", origin)
        .set("X-CSRF-Token", token)
        .send(body);
    }
    async function business(name) {
      const client = request.agent(app),
        correo = `ia-config-${name}-${tag}@example.test`;
      const r = await mutate(client, "/auth/registro", {
        empresa: {
          nombre: "Empresa ficticia " + name,
          sector: "Pruebas",
          correo_contacto: correo,
          ubicacion_publica: "Cantón ficticio",
        },
        usuario: {
          nombre: "Persona ficticia",
          correo,
          password: "PasswordFicticio_12345",
        },
        aceptaciones: policies,
        comunicaciones_opcionales: false,
      });
      assert.equal(r.status, 201);
      return { client, user: r.body.usuario.id, company: r.body.empresa.id };
    }
    async function global(code, hash) {
      const role = await m.Rol.findOne({ where: { codigo: code } });
      const user = await m.Usuario.create({
        empresa_id: null,
        nombre: "Operador ficticio",
        correo: `${code}-${tag}@example.test`,
        password_hash: hash,
        estado: "activo",
      });
      await m.UsuarioRol.create({
        usuario_id: user.id,
        rol_id: role.id,
        asignado_por: user.id,
        asignado_en: new Date(),
      });
      const client = request.agent(app);
      assert.equal(
        (
          await mutate(client, "/auth/login", {
            correo: user.correo,
            password: "PasswordFicticio_12345",
          })
        ).status,
        200,
      );
      return { client, user };
    }
    const body = (extra) => ({
      usuario_dia: 20,
      empresa_dia: 100,
      agentes_activos: [
        "AG-01",
        "AG-02",
        "AG-03",
        "AG-04",
        "AG-05",
        "AG-06",
        "AG-07",
        "AG-08",
      ],
      motivo: "Cambio ficticio para prueba de configuración.",
      ...extra,
    });
    try {
      const a = await business("A"),
        b = await business("B"),
        hash = (await m.Usuario.unscoped().findByPk(a.user)).password_hash;
      const admin = await global("administrador_plataforma", hash),
        moderator = await global("moderador", hash);
      await t.test(
        "solo plataforma autorizada cambia ajustes; CSRF, rangos y secretos rechazados",
        async () => {
          await request(app)
            .get("/api/administracion/ia/configuracion")
            .expect(401);
          await a.client
            .get("/api/administracion/ia/configuracion")
            .expect(403);
          await moderator.client
            .get("/api/administracion/ia/configuracion")
            .expect(403);
          assert.equal(
            (
              await mutate(
                a.client,
                "/administracion/ia/configuracion",
                body(),
                "patch",
              )
            ).status,
            403,
          );
          await admin.client
            .patch("/api/administracion/ia/configuracion")
            .send(body())
            .expect(403);
          for (const invalid of [
            { usuario_dia: 0 },
            { empresa_dia: 1 },
            { agentes_activos: ["AG-99"] },
            { agentes_activos: ["AG-01", "AG-01"] },
            { GROQ_API_KEY: "valor-ficticio" },
            { empresa_id: a.company },
          ])
            assert.equal(
              (
                await mutate(
                  admin.client,
                  "/administracion/ia/configuracion",
                  body(invalid),
                  "patch",
                )
              ).status,
              400,
            );
        },
      );
      let chat;
      await t.test(
        "desactivación persistida bloquea consultas desde una sesión abierta, sin llamar proveedor",
        async () => {
          const c = await mutate(a.client, "/ia/conversaciones", {
            clave_cliente: randomUUID(),
            contexto: { agente: "AG-01" },
          });
          assert.equal(c.status, 201);
          chat = c.body.id;
          const saved = await mutate(
            admin.client,
            "/administracion/ia/configuracion",
            body({ agentes_activos: ["AG-07"] }),
            "patch",
          );
          assert.equal(saved.status, 200);
          assert.deepEqual(saved.body.agentes_activos, ["AG-07"]);
          const reread = await admin.client
            .get("/api/administracion/ia/configuracion")
            .expect(200);
          assert.deepEqual(reread.body.agentes_activos, ["AG-07"]);
          const disabled = await mutate(
            a.client,
            "/ia/conversaciones/" + chat + "/mensajes",
            { clave_cliente: randomUUID(), pregunta: "Hola Nori" },
          );
          assert.equal(disabled.status, 503);
          assert.equal(disabled.body.error.code, "AI_AGENT_DISABLED");
          assert.equal(calls, 0);
          const catalog = await a.client.get("/api/ia").expect(200);
          assert.equal(
            catalog.body.agentes.find((a) => a.codigo === "AG-01").disponible,
            false,
          );
          assert.equal(
            (
              await mutate(
                admin.client,
                "/administracion/ia/configuracion",
                body(),
                "patch",
              )
            ).status,
            200,
          );
        },
      );
      await t.test(
        "corpus global requiere aprobación de plataforma y respeta funciones autorizadas",
        async () => {
          const csrf = (await admin.client.get("/api/auth/csrf")).body
            .csrfToken;
          const text = Buffer.from(
            "GUÍA GLOBAL FICTICIA DE PRUEBA. La revisión requiere comprobar datos declarados y evidencia disponible. No certifica materiales.",
          );
          const uploaded = await admin.client
            .post("/api/documentos")
            .set("Origin", origin)
            .set("X-CSRF-Token", csrf)
            .field("titulo", "Guía global ficticia " + tag)
            .field("version", "1.0-prueba")
            .field("categoria", "guia")
            .attach("archivo", text, "global-ficticio.txt");
          assert.equal(uploaded.status, 201, JSON.stringify(uploaded.body));
          const id = uploaded.body.documento.id;
          try {
            assert.equal(
              (
                await mutate(admin.client, "/documentos/" + id + "/aprobar", {
                  roles: ["moderador"],
                })
              ).status,
              200,
            );
            await a.client
              .get("/api/documentos/" + id + "/archivo")
              .expect(404);
            await moderator.client
              .get("/api/documentos/" + id + "/archivo")
              .expect(200);
            assert.equal(
              (
                await mutate(
                  moderator.client,
                  "/documentos/" + id + "/aprobar",
                  { roles: ["administrador_plataforma"] },
                )
              ).status,
              403,
            );
            const answer = await mutate(moderator.client, "/ia/ejecuciones", {
              agente: "AG-05",
              pregunta: "¿Qué indica la guía global de revisión?",
              clave_cliente: randomUUID(),
            });
            assert.equal(answer.status, 201, JSON.stringify(answer.body));
            assert.ok(
              answer.body.fuentes.every((s) => s.id.startsWith("fragmento:")),
            );
          } finally {
            assert.equal(
              (await mutate(admin.client, "/documentos/" + id + "/retirar", {}))
                .status,
              200,
            );
          }
          await moderator.client
            .get("/api/documentos/" + id + "/archivo")
            .expect(404);
        },
      );
      await t.test(
        "supervisión empresarial aislada, global sin contenido y versión de prompt registrada",
        async () => {
          const answer = await mutate(
            a.client,
            "/ia/conversaciones/" + chat + "/mensajes",
            {
              clave_cliente: randomUUID(),
              pregunta:
                "Pregunta privada ficticia que no debe mostrarse en supervisión",
            },
          );
          assert.equal(answer.status, 201, JSON.stringify(answer.body));
          const id = answer.body.turno.respuesta.ejecucion.id;
          const own = await a.client.get("/api/ia/supervision").expect(200);
          assert.ok(own.body.ejecuciones.some((e) => e.id === id));
          assert.ok(
            own.body.ejecuciones.every((e) => e.empresa_id === a.company),
          );
          const other = await b.client.get("/api/ia/supervision").expect(200);
          assert.ok(!other.body.ejecuciones.some((e) => e.id === id));
          const all = await admin.client.get("/api/ia/supervision").expect(200);
          const execution = all.body.ejecuciones.find((e) => e.id === id);
            assert.ok(execution.version_prompt.includes("20261203.3"));
          assert.equal(execution.costo_estimado, null);
          for (const response of [own, all]) {
            const value = JSON.stringify(response.body);
            assert.ok(!value.includes("Pregunta privada ficticia"));
            assert.ok(!value.includes("Borrador ficticio"));
            assert.ok(!value.includes("GROQ_API_KEY"));
            assert.ok(!value.includes("password_hash"));
          }
          await moderator.client.get("/api/ia/supervision").expect(403);
        },
      );
      await t.test(
        "cuota modificada se aplica a la misma sesión y rollback no publica configuración",
        async () => {
          assert.equal(
            (
              await mutate(
                admin.client,
                "/administracion/ia/configuracion",
                body({ usuario_dia: 1 }),
                "patch",
              )
            ).status,
            200,
          );
          const before = calls,
            r = await mutate(
              a.client,
              "/ia/conversaciones/" + chat + "/mensajes",
              {
                clave_cliente: randomUUID(),
                pregunta: "Otra consulta ficticia",
              },
            );
          assert.equal(r.status, 429);
          assert.equal(r.body.error.code, "AI_QUOTA");
          assert.equal(calls, before);
          const create = m.Auditoria.create;
          m.Auditoria.create = async function (data, ...rest) {
            if (data.accion === "ia.configurada")
              throw Error("Fallo ficticio de auditoría");
            return create.call(this, data, ...rest);
          };
          try {
            assert.equal(
              (
                await mutate(
                  admin.client,
                  "/administracion/ia/configuracion",
                  body({ usuario_dia: 2 }),
                  "patch",
                )
              ).status,
              500,
            );
          } finally {
            m.Auditoria.create = create;
          }
          assert.equal((await m.ConfiguracionIA.findByPk(1)).usuario_dia, 1);
        },
      );
    } finally {
      await m.ConfiguracionIA.update(baseline, { where: { id: 1 } });
      await m.sequelize.close();
    }
  },
);
