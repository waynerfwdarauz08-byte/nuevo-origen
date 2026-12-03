const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  request = require("supertest"),
  { randomUUID, randomBytes } = require("node:crypto"),
  bcrypt = require("bcryptjs");
test(
  "soporte y notificaciones con PostgreSQL exclusivo",
  { skip: process.env.RUN_SQL_TESTS !== "1" },
  async (t) => {
    process.env.NODE_ENV = "test";
    const m = require("../src/models");
    assert.equal(m.sequelize.getDialect(), "postgres");
    assert.equal(m.sequelize.config.database, "nuevo_origen_test");
    const security = {
      ...require("../src/config/security").readSecurity({
        JWT_SECRET: randomBytes(48).toString("hex"),
      }),
      registerLimit: 100,
      loginLimit: 100,
      ipLimit: 300,
    };
    const app = require("../src/app").createApp({
        database: m.sequelize,
        models: m,
        security,
      }),
      tag = randomUUID(),
      password = "Ficticia_Soporte_12345",
      origin = "http://127.0.0.1:5173";
    const policies = (
      await request(app).get("/api/politicas")
    ).body.politicas.map((p) => ({
      tipo: p.tipo,
      version: p.version,
      aceptada: true,
    }));
    const mutate = async (a, url, body, method = "post") => {
      const token = (await a.get("/api/auth/csrf")).body.csrfToken;
      return a[method]("/api" + url)
        .set("Origin", origin)
        .set("X-CSRF-Token", token)
        .send(body);
    };
    async function company(name) {
      const a = request.agent(app),
        correo = "support-" + name + "-" + tag + "@example.test";
      const r = await mutate(a, "/auth/registro", {
        empresa: {
          nombre: "Empresa ficticia " + name,
          sector: "Pruebas",
          correo_contacto: correo,
          ubicacion_publica: "Cantón ficticio",
        },
        usuario: { nombre: "Persona ficticia", correo, password },
        aceptaciones: policies,
        comunicaciones_opcionales: false,
      });
      assert.equal(r.status, 201);
      return { a, user: r.body.usuario.id, id: r.body.empresa.id };
    }
    async function global(code) {
      const u = await m.Usuario.create({
        nombre: "Soporte ficticio",
        correo: code + tag + "@example.test",
        password_hash: await bcrypt.hash(password, 12),
        estado: "activo",
        empresa_id: null,
      });
      const role = await m.Rol.findOne({ where: { codigo: code } });
      await m.UsuarioRol.create({
        usuario_id: u.id,
        rol_id: role.id,
        asignado_por: u.id,
        asignado_en: new Date(),
      });
      const a = request.agent(app);
      const login = await mutate(a, "/auth/login", {
        correo: u.correo,
        password,
      });
      assert.equal(login.status, 200);
      return { a, u };
    }
    try {
      const a = await company("A"),
        b = await company("B"),
        admin = await global("administrador_plataforma"),
        mod = await global("moderador");
      let id;
      await t.test(
        "sesión, CSRF, campos prohibidos y datos inválidos",
        async () => {
          await request(app).get("/api/soporte").expect(401);
          await a.a.post("/api/soporte").send({}).expect(403);
          assert.equal(
            (
              await mutate(a.a, "/soporte", {
                asunto: "x",
                categoria: "otro",
                descripcion: "corto",
              })
            ).status,
            400,
          );
          assert.equal(
            (
              await mutate(a.a, "/soporte", {
                asunto: "Prueba segura",
                categoria: "otro",
                descripcion: "Descripción ficticia",
                empresa_id: b.id,
              })
            ).status,
            400,
          );
        },
      );
      await t.test(
        "creación persistida y aislamiento entre empresas",
        async () => {
          const r = await mutate(a.a, "/soporte", {
            asunto: "No puedo abrir una oferta",
            categoria: "publicaciones",
            descripcion: "Descripción privada ficticia sin credenciales",
          });
          assert.equal(r.status, 201);
          id = r.body.id;
          assert.equal(r.body.empresa_id, String(a.id));
          const list = await a.a.get("/api/soporte").expect(200);
          assert.ok(list.body.casos.some((c) => c.id === id));
          await b.a.get("/api/soporte/" + id).expect(404);
          assert.equal(
            (
              await mutate(b.a, "/soporte/" + id + "/respuestas", {
                texto: "Intento ajeno",
              })
            ).status,
            404,
          );
          assert.equal(
            (
              await mutate(
                b.a,
                "/soporte/" + id,
                { estado: "cerrado" },
                "patch",
              )
            ).status,
            404,
          );
          assert.ok(
            !(await b.a.get("/api/soporte")).body.casos.some(
              (c) => c.id === id,
            ),
          );
        },
      );
      await t.test(
        "solo plataforma atiende; moderación no hereda soporte",
        async () => {
          await mod.a.get("/api/soporte").expect(403);
          await admin.a.get("/api/soporte/" + id).expect(200);
          assert.equal(
            (
              await mutate(
                a.a,
                "/soporte/" + id,
                { estado: "resuelto" },
                "patch",
              )
            ).status,
            403,
          );
          assert.equal(
            (
              await mutate(
                admin.a,
                "/soporte/" + id,
                { estado: "en_atencion" },
                "patch",
              )
            ).status,
            200,
          );
          assert.equal(
            (
              await mutate(admin.a, "/soporte/" + id + "/respuestas", {
                texto: "Respuesta ficticia de atención",
              })
            ).status,
            201,
          );
          const r = await a.a.get("/api/soporte/" + id);
          assert.equal(r.body.respuestas[0].origen, "plataforma");
          assert.equal(
            r.body.respuestas[0].texto,
            "Respuesta ficticia de atención",
          );
        },
      );
      await t.test(
        "resolución, cierre, rechazo de respuesta cerrada y reapertura",
        async () => {
          assert.equal(
            (
              await mutate(
                admin.a,
                "/soporte/" + id,
                { estado: "resuelto" },
                "patch",
              )
            ).status,
            200,
          );
          assert.equal(
            (
              await mutate(
                a.a,
                "/soporte/" + id,
                { estado: "cerrado" },
                "patch",
              )
            ).status,
            200,
          );
          assert.equal(
            (
              await mutate(a.a, "/soporte/" + id + "/respuestas", {
                texto: "No debe guardarse",
              })
            ).status,
            409,
          );
          assert.equal(
            (
              await mutate(
                a.a,
                "/soporte/" + id,
                { estado: "abierto" },
                "patch",
              )
            ).status,
            200,
          );
          assert.equal(
            (
              await mutate(a.a, "/soporte/" + id + "/respuestas", {
                texto: "Seguimiento ficticio",
              })
            ).status,
            201,
          );
        },
      );
      await t.test(
        "notificaciones privadas, contador, lectura persistida e idempotente",
        async () => {
          const r = await a.a.get("/api/notificaciones").expect(200);
          assert.ok(r.body.no_leidas > 0);
          const n = r.body.avisos.find(
            (v) => v.ruta === "/mi-espacio/soporte?caso=" + id,
          );
          assert.ok(n);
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
            (await mutate(a.a, "/notificaciones/" + n.id + "/leida", {}))
              .status,
            200,
          );
          const reread = await a.a.get("/api/notificaciones");
          assert.equal(reread.body.no_leidas, r.body.no_leidas - 1);
          assert.equal(
            reread.body.avisos.find((v) => String(v.id) === String(n.id))
              .estado,
            "leida",
          );
        },
      );
      await t.test(
        "auditoría sin contenido privado y rollback ante fallo de auditoría",
        async () => {
          const rows = await m.Auditoria.findAll({
            where: { recurso_tipo: "soporte", recurso_id: id },
          });
          assert.ok(rows.length >= 6);
          assert.ok(
            !JSON.stringify(rows).includes("Descripción privada ficticia"),
          );
          const original = m.Auditoria.create;
          const before = await m.CasoSoporte.count({
            where: { empresa_id: a.id },
          });
          m.Auditoria.create = async () => {
            throw Error("Fallo controlado de prueba");
          };
          try {
            assert.equal(
              (
                await mutate(a.a, "/soporte", {
                  asunto: "Fallo transaccional",
                  categoria: "otro",
                  descripcion: "Debe revertirse este caso ficticio",
                })
              ).status,
              500,
            );
          } finally {
            m.Auditoria.create = original;
          }
          assert.equal(
            await m.CasoSoporte.count({ where: { empresa_id: a.id } }),
            before,
          );
        },
      );
      await t.test(
        "baja concurrente de plataforma se revalida dentro de la transacción",
        async () => {
          const original = m.Rol.findOne;
          let changed = false;
          m.Rol.findOne = async function (options) {
            const role = await original.call(this, options);
            if (
              !changed &&
              options?.lock &&
              options?.where?.codigo === "administrador_plataforma"
            ) {
              changed = true;
              await m.Usuario.update(
                { estado: "inactivo" },
                { where: { id: admin.u.id } },
              );
            }
            return role;
          };
          const count = await m.RespuestaSoporte.count({
            where: { caso_id: id },
          });
          try {
            assert.equal(
              (
                await mutate(admin.a, "/soporte/" + id + "/respuestas", {
                  texto: "No debe persistir tras la baja",
                })
              ).status,
              403,
            );
            assert.equal(changed, true);
            assert.equal(
              await m.RespuestaSoporte.count({ where: { caso_id: id } }),
              count,
            );
          } finally {
            m.Rol.findOne = original;
            await m.Usuario.update(
              { estado: "activo" },
              { where: { id: admin.u.id } },
            );
          }
        },
      );
      await t.test(
        "permisos retirados se aplican a una sesión abierta y filtros inválidos",
        async () => {
          await m.UsuarioRol.destroy({ where: { usuario_id: admin.u.id } });
          await admin.a.get("/api/soporte").expect(403);
          await a.a.get("/api/soporte?pagina=-1").expect(400);
          await a.a.get("/api/soporte/" + id + "?antes=abc").expect(400);
          await m.Usuario.update(
            { estado: "inactivo" },
            { where: { id: a.user } },
          );
          await a.a.get("/api/soporte/" + id).expect(401);
        },
      );
    } finally {
      await m.sequelize.close();
    }
  },
);
