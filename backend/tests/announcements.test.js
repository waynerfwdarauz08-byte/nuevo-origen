const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  request = require("supertest");
const { randomUUID, randomBytes } = require("node:crypto"),
  { execFileSync } = require("node:child_process"),
  path = require("node:path");
test(
  "avisos generales: administración, entrega individual, vigencia y concurrencia",
  { skip: process.env.RUN_SQL_TESTS !== "1" },
  async (t) => {
    process.env.NODE_ENV = "test";
    const config = require("../src/config/env").readConfig();
    assert.equal(config.database.database, "nuevo_origen_test");
    for (const action of ["db:migrate", "db:seed:all"])
      execFileSync(
        process.execPath,
        [
          path.resolve("node_modules/sequelize-cli/lib/sequelize"),
          action,
          "--env",
          "test",
        ],
        { env: process.env, stdio: "pipe" },
      );
    const m = require("../src/models"),
      ids = [],
      tag = randomUUID(),
      password = "Ficticia_Avisos_12345";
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
    });
    const mutate = async (a, url, body, method = "post") => {
      const csrf = (await a.get("/api/auth/csrf")).body.csrfToken;
      return a[method]("/api" + url)
        .set("Origin", "http://127.0.0.1:5173")
        .set("X-CSRF-Token", csrf)
        .send(body);
    };
    const policies = (
      await request(app).get("/api/politicas")
    ).body.politicas.map((p) => ({
      tipo: p.tipo,
      version: p.version,
      aceptada: true,
    }));
    async function company(suffix) {
      const a = request.agent(app),
        correo = "aviso-" + suffix + tag + "@example.test";
      const r = await mutate(a, "/auth/registro", {
        empresa: {
          nombre: "Empresa ficticia " + suffix,
          sector: "Pruebas",
          correo_contacto: correo,
          ubicacion_publica: "Cantón ficticio",
        },
        usuario: { nombre: "Persona ficticia", correo, password },
        aceptaciones: policies,
        comunicaciones_opcionales: false,
      });
      assert.equal(r.status, 201);
      return { a, id: r.body.usuario.id };
    }
    async function global(code, hash) {
      const u = await m.Usuario.create({
        empresa_id: null,
        nombre: "Administración ficticia",
        correo: code + tag + "@example.test",
        password_hash: hash,
        estado: "activo",
      });
      const role = await m.Rol.findOne({ where: { codigo: code } });
      await m.UsuarioRol.create({
        usuario_id: u.id,
        rol_id: role.id,
        asignado_por: u.id,
        asignado_en: new Date(),
      });
      const a = request.agent(app);
      assert.equal(
        (await mutate(a, "/auth/login", { correo: u.correo, password })).status,
        200,
      );
      return { a, u };
    }
    const body = () => ({
      titulo: "Cambio visual ficticio " + tag,
      mensaje:
        "Aviso ficticio: <script>nunca ejecutar</script> no cambia acuerdos ni datos empresariales.",
      vence_en: new Date(Date.now() + 3600000).toISOString(),
      clave_cliente: randomUUID(),
    });
    try {
      const a = await company("A"),
        b = await company("B"),
        hash = (await m.Usuario.unscoped().findByPk(a.id)).password_hash;
      const admin = await global("administrador_plataforma", hash),
        mod = await global("moderador", hash);
      let draft, published;
      await t.test(
        "solo administración global con CSRF, entradas estrictas y confirmación",
        async () => {
          await request(app).get("/api/administracion/avisos").expect(401);
          await a.a.get("/api/administracion/avisos").expect(403);
          await mod.a.get("/api/administracion/avisos").expect(403);
          await admin.a
            .post("/api/administracion/avisos")
            .send(body())
            .expect(403);
          assert.equal(
            (await mutate(a.a, "/administracion/avisos", body())).status,
            403,
          );
          assert.equal(
            (
              await mutate(admin.a, "/administracion/avisos", {
                ...body(),
                empresa_id: "1",
              })
            ).status,
            400,
          );
          assert.equal(
            (
              await mutate(admin.a, "/administracion/avisos", {
                ...body(),
                titulo: "x",
              })
            ).status,
            400,
          );
          assert.equal(
            (
              await mutate(admin.a, "/administracion/avisos", {
                ...body(),
                vence_en: new Date(Date.now() - 1000).toISOString(),
              })
            ).status,
            400,
          );
          await admin.a
            .get("/api/administracion/avisos?empresa_id=1")
            .expect(400);
          const input = body();
          const created = await mutate(
            admin.a,
            "/administracion/avisos",
            input,
          );
          assert.equal(created.status, 201);
          draft = created.body;
          ids.push(draft.id);
          const replay = await mutate(admin.a, "/administracion/avisos", input);
          assert.equal(replay.body.id, draft.id);
          assert.equal(
            (
              await mutate(admin.a, "/administracion/avisos", {
                ...input,
                mensaje: "Otra versión diferente",
              })
            ).status,
            409,
          );
          assert.ok(
            !(await a.a.get("/api/notificaciones")).body.avisos.some(
              (n) => n.aviso_plataforma?.id === draft.id,
            ),
          );
          assert.equal(
            (
              await mutate(
                admin.a,
                "/administracion/avisos/" + draft.id + "/publicar",
                { version: 1, confirmar: false },
              )
            ).status,
            400,
          );
        },
      );
      await t.test(
        "edición versionada y publicaciones concurrentes no duplican evento ni auditoría",
        async () => {
          const updated = await mutate(
            admin.a,
            "/administracion/avisos/" + draft.id,
            {
              titulo: draft.titulo,
              mensaje: draft.mensaje,
              vence_en: draft.vence_en,
              version: draft.version,
            },
            "patch",
          );
          assert.equal(updated.status, 200);
          draft = updated.body;
          assert.equal(
            (
              await mutate(
                admin.a,
                "/administracion/avisos/" + draft.id,
                {
                  titulo: draft.titulo,
                  mensaje: draft.mensaje,
                  vence_en: null,
                  version: 1,
                },
                "patch",
              )
            ).status,
            409,
          );
          const r = await Promise.all(
            [1, 2].map(() =>
              mutate(
                admin.a,
                "/administracion/avisos/" + draft.id + "/publicar",
                { version: draft.version, confirmar: true },
              ),
            ),
          );
          assert.ok(r.every((v) => v.status === 200));
          published = r[0].body;
          assert.equal(
            await m.Auditoria.count({
              where: { accion: "aviso.publicado", recurso_id: draft.id },
            }),
            1,
          );
          assert.equal(
            (
              await mutate(
                admin.a,
                "/administracion/avisos/" + draft.id,
                {
                  titulo: draft.titulo,
                  mensaje: draft.mensaje,
                  vence_en: null,
                  version: published.version,
                },
                "patch",
              )
            ).status,
            409,
          );
        },
      );
      await t.test(
        "entrega a dos empresas, globales y nuevas cuentas; lectura privada y persistente",
        async () => {
          const [one, two, globalFeed] = await Promise.all([
            a.a.get("/api/notificaciones"),
            b.a.get("/api/notificaciones"),
            mod.a.get("/api/notificaciones"),
          ]);
          for (const r of [one, two, globalFeed]) {
            assert.equal(r.status, 200);
            const n = r.body.avisos.find(
              (n) => n.aviso_plataforma?.id === draft.id,
            );
            assert.equal(n.aviso_plataforma.mensaje, draft.mensaje);
          }
          await Promise.all(
            [1, 2, 3].map(() => a.a.get("/api/notificaciones")),
          );
          assert.equal(
            await m.Notificacion.count({
              where: { usuario_id: a.id, aviso_id: draft.id },
            }),
            1,
          );
          const n = one.body.avisos.find(
            (n) => n.aviso_plataforma?.id === draft.id,
          );
          assert.equal(
            (await mutate(b.a, "/notificaciones/" + n.id + "/leida", {}))
              .status,
            404,
          );
          assert.equal(
            (await mutate(a.a, "/notificaciones/" + n.id + "/leida", {}))
              .status,
            200,
          );
          assert.equal(
            (await a.a.get("/api/notificaciones")).body.avisos.find(
              (v) => v.id === n.id,
            ).estado,
            "leida",
          );
          assert.equal(
            (await b.a.get("/api/notificaciones")).body.avisos.find(
              (v) => v.aviso_plataforma?.id === draft.id,
            ).estado,
            "pendiente",
          );
          const late = await company("C");
          assert.ok(
            (await late.a.get("/api/notificaciones")).body.avisos.some(
              (n) => n.aviso_plataforma?.id === draft.id,
            ),
          );
        },
      );
      await t.test(
        "vencimiento efectivo y retiro excluyen texto y contador sin borrar historial",
        async () => {
          await m.AvisoPlataforma.update(
            {
              publicada_en: new Date(Date.now() - 7200000),
              vence_en: new Date(Date.now() - 3600000),
            },
            { where: { id: draft.id } },
          );
          assert.ok(
            !(await b.a.get("/api/notificaciones")).body.avisos.some(
              (n) => n.aviso_plataforma?.id === draft.id,
            ),
          );
          await m.AvisoPlataforma.update(
            {
              publicada_en: published.publicada_en,
              vence_en: published.vence_en,
            },
            { where: { id: draft.id } },
          );
          const n = (await b.a.get("/api/notificaciones")).body.avisos.find(
            (n) => n.aviso_plataforma?.id === draft.id,
          );
          const payload = {
            version: published.version,
            motivo: "Aviso ficticio finalizado",
          };
          for (let i = 0; i < 2; i++)
            assert.equal(
              (
                await mutate(
                  admin.a,
                  "/administracion/avisos/" + draft.id + "/retirar",
                  payload,
                )
              ).status,
              200,
            );
          const feed = (await b.a.get("/api/notificaciones")).body;
          assert.ok(
            !feed.avisos.some((n) => n.aviso_plataforma?.id === draft.id),
          );
          assert.equal(
            feed.no_leidas,
            await m.Notificacion.count({
              where: { usuario_id: b.id, estado: "pendiente", aviso_id: null },
            }),
          );
          assert.equal(
            (await mutate(b.a, "/notificaciones/" + n.id + "/leida", {}))
              .status,
            404,
          );
          assert.ok(
            (await m.Notificacion.count({ where: { aviso_id: draft.id } })) >=
              3,
          );
        },
      );
      await t.test(
        "fallo de auditoría revierte publicación y no deja avisos visibles",
        async () => {
          const r = await mutate(admin.a, "/administracion/avisos", body());
          ids.push(r.body.id);
          const original = m.Auditoria.create;
          m.Auditoria.create = async function (v, ...rest) {
            if (v.accion === "aviso.publicado") throw Error("Fallo ficticio");
            return original.call(this, v, ...rest);
          };
          try {
            assert.equal(
              (
                await mutate(
                  admin.a,
                  "/administracion/avisos/" + r.body.id + "/publicar",
                  { version: r.body.version, confirmar: true },
                )
              ).status,
              500,
            );
          } finally {
            m.Auditoria.create = original;
          }
          assert.equal(
            (await m.AvisoPlataforma.findByPk(r.body.id)).estado,
            "borrador",
          );
          assert.ok(
            !(await a.a.get("/api/notificaciones")).body.avisos.some(
              (n) => n.aviso_plataforma?.id === r.body.id,
            ),
          );
          const audit = await m.Auditoria.findAll({
            where: { recurso_tipo: "aviso_plataforma", recurso_id: ids },
          });
          assert.ok(audit.length);
          assert.ok(
            audit.every((v) => !JSON.stringify(v.detalle).includes("<script>")),
          );
        },
      );
      await t.test(
        "baja concurrente se revalida bajo bloqueo administrativo",
        async () => {
          const r = await mutate(admin.a, "/administracion/avisos", body());
          ids.push(r.body.id);
          const original = m.Rol.findOne;
          let entered;
          const began = new Promise((resolve) => (entered = resolve));
          let release;
          const gate = new Promise((resolve) => (release = resolve));
          let intercepted = false;
          m.Rol.findOne = async function (options) {
            if (options.transaction && options.lock && !intercepted) {
              intercepted = true;
              entered();
              await gate;
            }
            return original.call(this, options);
          };
          const pending = mutate(
            admin.a,
            "/administracion/avisos/" + r.body.id + "/publicar",
            { version: r.body.version, confirmar: true },
          );
          try {
            await began;
            await m.Usuario.update(
              { estado: "inactivo" },
              { where: { id: admin.u.id } },
            );
            release();
            assert.equal((await pending).status, 403);
          } finally {
            release();
            m.Rol.findOne = original;
            await m.Usuario.update(
              { estado: "activo" },
              { where: { id: admin.u.id } },
            );
          }
          assert.equal(
            (await m.AvisoPlataforma.findByPk(r.body.id)).estado,
            "borrador",
          );
        },
      );
    } finally {
      if (ids.length)
        await m.AvisoPlataforma.update(
          { estado: "retirado", retirada_en: new Date() },
          { where: { id: ids } },
        );
      await m.sequelize.close();
    }
  },
);
