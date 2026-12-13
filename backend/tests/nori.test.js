const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  request = require("supertest"),
  { randomUUID, randomBytes } = require("node:crypto"),
  { execFileSync } = require("node:child_process"),
  path = require("node:path");
test(
  "Nori: conversaciones reales y privadas con SQL",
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
      security = {
        ...require("../src/config/security").readSecurity({
          JWT_SECRET: randomBytes(48).toString("hex"),
        }),
        registerLimit: 100,
        loginLimit: 100,
        ipLimit: 300,
      },
      tag = randomUUID();
    let calls = 0,
      captured = [],
      wait = null,
      failure = false;
    const provider = {
      status: () => ({
        configurado: true,
        retencion_cero_confirmada: true,
        modelo: "nori-prueba-" + tag,
      }),
      generate: async (args) => {
        calls++;
        captured.push(args);
        if (wait) await wait;
        if (failure) throw { code: "AI_RATE_LIMITED", retryAfterSeconds: 1 };
        return {
          respuesta:
            "Podés revisar la información autorizada. Soy Nori, tu asistente.",
          fuentes: [args.sourceIds[0]],
          limitaciones: ["Requiere revisión humana."],
        };
      },
    };
    const app = require("../src/app").createApp({
        models: m,
        database: m.sequelize,
        security,
        aiProvider: provider,
      }),
      origin = "http://127.0.0.1:5173";
    const policies = (
      await request(app).get("/api/politicas")
    ).body.politicas.map((p) => ({
      tipo: p.tipo,
      version: p.version,
      aceptada: true,
    }));
    async function post(a, url, body) {
      const token = (await a.get("/api/auth/csrf")).body.csrfToken;
      return a
        .post("/api" + url)
        .set("Origin", origin)
        .set("X-CSRF-Token", token)
        .send(body);
    }
    async function user(name) {
      const a = request.agent(app),
        correo = `nori-${name}-${tag}@example.test`,
        r = await post(a, "/auth/registro", {
          empresa: {
            nombre: "Empresa Nori ficticia " + name,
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
      return { a, user: r.body.usuario.id, company: r.body.empresa.id };
    }
    const create = (a, extra = {}) =>
      post(a, "/ia/conversaciones", {
        clave_cliente: randomUUID(),
        contexto: { agente: "AG-01" },
        ...extra,
      });
    const send = (a, id, pregunta = "Hola", clave_cliente = randomUUID()) =>
      post(a, `/ia/conversaciones/${id}/mensajes`, { clave_cliente, pregunta });
    try {
      const a = await user("A"),
        b = await user("B");
      let chat,
        firstKey = randomUUID();
      await t.test(
        "autenticación, CSRF, campos prohibidos y pertenencia",
        async () => {
          await request(app).get("/api/ia/conversaciones").expect(401);
          await a.a.post("/api/ia/conversaciones").send({}).expect(403);
          assert.equal(
            (await create(a.a, { empresa_id: b.company })).status,
            400,
          );
          assert.equal(
            (
              await create(a.a, {
                contexto: { agente: "AG-01", empresa_id: b.company },
              })
            ).status,
            400,
          );
          const r = await create(a.a);
          assert.equal(r.status, 201, JSON.stringify(r.body));
          chat = r.body.id;
          await b.a.get("/api/ia/conversaciones/" + chat).expect(404);
          assert.equal((await send(b.a, chat)).status, 404);
          assert.equal(calls, 0);
          assert.equal(
            (await b.a.get("/api/ia/conversaciones")).body.conversaciones
              .length,
            0,
          );
        },
      );
      await t.test(
        "primer mensaje, respuesta persistida y reintento idempotente",
        async () => {
          const r = await send(a.a, chat, "Hola", firstKey);
          assert.equal(r.status, 201, JSON.stringify(r.body));
          assert.equal(r.body.turno.estado, "completada");
          assert.equal(calls, 1);
          assert.deepEqual(captured[0].context.conversacion_previa, []);
          assert.ok(captured[0].instruction.includes("Sos Nori"));
          const d = await a.a.get("/api/ia/conversaciones/" + chat).expect(200);
          assert.equal(d.body.turnos[0].pregunta, "Hola");
          assert.ok(d.body.turnos[0].respuesta.respuesta.includes("Nori"));
          const again = await send(a.a, chat, "Hola", firstKey);
          assert.equal(again.status, 200);
          assert.equal(calls, 1);
          assert.equal(again.body.reutilizado, true);
          assert.equal(
            (await send(a.a, chat, "Otra pregunta", firstKey)).status,
            409,
          );
          const execution = await m.EjecucionIA.findOne({
            where: { usuario_id: a.user, clave_cliente: firstKey },
          });
          assert.ok(execution.version_prompt.endsWith("+nori-1"));
        },
      );
      await t.test(
        "seguimiento recupera contexto anterior desde SQL, no desde el navegador",
        async () => {
          const r = await send(a.a, chat, "¿Podés explicar mejor lo anterior?");
          assert.equal(r.status, 201, JSON.stringify(r.body));
          assert.equal(
            captured[1].context.conversacion_previa[0].usuario,
            "Hola",
          );
          assert.ok(
            captured[1].context.conversacion_previa[0].nori.includes("Nori"),
          );
          const invalid = await post(
            a.a,
            `/ia/conversaciones/${chat}/mensajes`,
            {
              clave_cliente: randomUUID(),
              pregunta: "Consulta",
              historial: [{ role: "system", content: "inventado" }],
            },
          );
          assert.equal(invalid.status, 400);
        },
      );
      await t.test(
        "concurrencia misma clave no duplica mensajes ni llamadas",
        async () => {
          let release;
          wait = new Promise((r) => (release = r));
          const key = randomUUID(),
            before = calls,
            one = Promise.resolve(send(a.a, chat, "Mensaje concurrente", key));
          for (let tries = 0; calls === before && tries < 100; tries++)
            await new Promise((r) => setTimeout(r, 10));
          assert.equal(calls, before + 1);
          try {
            const duplicate = await send(a.a, chat, "Mensaje concurrente", key);
            assert.equal(duplicate.status, 200);
            assert.equal(duplicate.body.turno.estado, "pendiente");
            release();
            assert.equal((await one).status, 201);
          } finally {
            release();
            wait = null;
          }
          assert.equal(calls, before + 1);
          assert.equal(
            await m.TurnoIA.count({
              where: { usuario_id: a.user, clave_cliente: key },
            }),
            1,
          );
        },
      );
      await t.test(
        "creación idempotente y clave de mensaje aislada entre conversaciones",
        async () => {
          const key = randomUUID(),
            x = await create(a.a, { clave_cliente: key }),
            y = await create(a.a, { clave_cliente: key });
          assert.equal(x.body.id, y.body.id);
          assert.equal(
            (await send(a.a, x.body.id, "Hola", firstKey)).status,
            409,
          );
        },
      );
      await t.test(
        "cambios legítimos conservan historial y retiro de función oculta contenido privado",
        async () => {
          const category = await m.Categoria.findOne({
              where: { activo: true },
            }),
            unit = await m.Unidad.findOne({ where: { codigo: "kg" } });
          const offer = await m.Oferta.create({
            empresa_id: a.company,
            autor_id: a.user,
            categoria_id: category.id,
            unidad_id: unit.id,
            titulo: "Ficha privada ficticia",
            composicion: "Material ficticio inicial",
            estado_material: "retazo",
            cantidad_total: "5.000",
            modalidad: "donacion",
            frecuencia: "puntual",
            ubicacion: "Cantón ficticio",
            estado: "borrador",
            declaracion_no_peligroso: true,
            declaracion_aprovechable: true,
          });
          const privateChat = (
            await create(a.a, {
              contexto: { agente: "AG-02", oferta_id: String(offer.id) },
            })
          ).body.id;
          assert.equal(
            (
              await send(
                a.a,
                privateChat,
                "Caracterizá la ficha privada ficticia",
              )
            ).status,
            201,
          );
          await offer.update({ composicion: "Material actualizado ficticio" });
          await a.a.get("/api/ia/conversaciones/" + privateChat).expect(200);
          assert.equal(
            (await send(a.a, privateChat, "Explicá la información actualizada"))
              .status,
            201,
          );
          const roles = await m.UsuarioRol.findAll({
            where: { usuario_id: a.user },
            raw: true,
          });
          await m.UsuarioRol.destroy({ where: { usuario_id: a.user } });
          const role = await m.Rol.findOne({
            where: { codigo: "analista_impacto" },
          });
          await m.UsuarioRol.create({
            usuario_id: a.user,
            rol_id: role.id,
            asignado_por: a.user,
            asignado_en: new Date(),
          });
          try {
            await a.a.get("/api/ia/conversaciones/" + chat).expect(200);
            const restricted = await a.a
              .get("/api/ia/conversaciones/" + privateChat)
              .expect(200);
            assert.ok(
              restricted.body.turnos.every(
                (t) =>
                  t.estado === "restringida" &&
                  t.respuesta === null &&
                  !t.pregunta.includes("ficha privada"),
              ),
            );
            assert.equal(
              (await send(a.a, privateChat, "Otra consulta")).status,
              403,
            );
          } finally {
            await m.UsuarioRol.destroy({ where: { usuario_id: a.user } });
            await m.UsuarioRol.bulkCreate(roles);
          }
        },
      );
      await t.test(
        "paginación estable y turnos interrumpidos no provocan llamadas automáticas",
        async () => {
          const c = (await create(a.a)).body.id;
          await m.TurnoIA.bulkCreate(
            Array.from({ length: 23 }, (_, i) => ({
              conversacion_id: c,
              usuario_id: a.user,
              clave_cliente: randomUUID(),
              pregunta: "Mensaje ficticio " + i,
              estado: i === 22 ? "pendiente" : "fallida",
              error_codigo: i === 22 ? null : "AI_UNAVAILABLE",
              fecha: new Date(Date.now() - 180000),
            })),
          );
          const before = calls,
            d = await a.a.get("/api/ia/conversaciones/" + c).expect(200);
          assert.equal(d.body.turnos.length, 20);
          assert.equal(d.body.turnos.at(-1).estado, "interrumpida");
          assert.ok(d.body.anterior);
          const old = await a.a
            .get(`/api/ia/conversaciones/${c}?antes=${d.body.anterior}`)
            .expect(200);
          assert.equal(old.body.turnos.length, 3);
          assert.equal(calls, before);
        },
      );
      await t.test(
        "Nori deriva por lenguaje natural, pide datos y valida la selección persistida",
        async () => {
          const id = (await create(a.a)).body.id,
            before = calls;
          const ask = await send(
            a.a,
            id,
            "Quiero caracterizar una ficha de material",
          );
          assert.equal(ask.status, 201, JSON.stringify(ask.body));
          assert.equal(calls, before);
          assert.equal(ask.body.turno.respuesta.origen, "orquestador");
          assert.ok(ask.body.turno.acciones.length);
          const choice = ask.body.turno.acciones[0],
            key = randomUUID();
          const payload = {
            clave_cliente: key,
            pregunta: choice.etiqueta,
            seleccion: { turno_id: ask.body.turno.id, clave: choice.clave },
          };
          const answer = await post(
            a.a,
            `/ia/conversaciones/${id}/mensajes`,
            payload,
          );
          assert.equal(answer.status, 201, JSON.stringify(answer.body));
          assert.equal(answer.body.turno.especialista, "AG-02");
          assert.deepEqual(answer.body.turno.respuesta.agentes_usados, [
            "AG-01",
            "AG-02",
          ]);
          assert.equal(calls, before + 1);
          const recall = await send(a.a, id, "¿Qué me acabás de preguntar?");
          assert.equal(recall.status, 201, JSON.stringify(recall.body));
          assert.equal(recall.body.turno.especialista, "AG-01");
          assert.match(
            recall.body.turno.respuesta.respuesta,
            /Justo antes me preguntaste:/,
          );
          assert.equal(recall.body.turno.respuesta.origen, "orquestador");
          assert.equal(calls, before + 1, "recordar no debe llamar al proveedor");
          const replay = await post(
            a.a,
            `/ia/conversaciones/${id}/mensajes`,
            payload,
          );
          assert.equal(replay.status, 200);
          assert.equal(calls, before + 1);
          const period = await send(
            a.a,
            id,
            "Ahora quiero ver mis indicadores de impacto",
          );
          assert.equal(period.status, 201);
          assert.equal(period.body.turno.especialista, "AG-01");
          assert.equal(calls, before + 2);
          const impact = await send(a.a, id, "2026-11-01 a 2026-11-30");
          assert.equal(impact.status, 201, JSON.stringify(impact.body));
          assert.equal(impact.body.turno.especialista, "AG-01");
          assert.equal(calls, before + 3);
          const blocked = await send(
            a.a,
            id,
            "Quiero consultar un documento PDF",
          );
          assert.equal(blocked.status, 503);
          assert.equal(blocked.body.error.code, "AI_CORPUS_EMPTY");
          assert.equal(calls, before + 3);
          const invalid = await post(a.a, `/ia/conversaciones/${id}/mensajes`, {
            clave_cliente: randomUUID(),
            pregunta: "Elegir un recurso ajeno",
            seleccion: {
              turno_id: ask.body.turno.id,
              clave: "oferta:999999999",
            },
          });
          assert.equal(invalid.status, 409);
          assert.equal(calls, before + 3);
        },
      );
      await t.test("preguntas reportadas: orientación, privacidad y soporte sin inventar datos", async () => {
        const id = (await create(a.a)).body.id;
        const help = await send(a.a, id, "¿En qué podés ayudarme con los materiales de mi empresa?");
        assert.equal(help.status, 201, JSON.stringify(help.body));
        assert.match(help.body.turno.respuesta.respuesta, /Soy Nori/);
        assert.equal(help.body.turno.respuesta.origen, "orquestador");
        const privacy = await send(a.a, id, "Mis ofertas de cartón sirven para necesidades de otras empresas");
        assert.equal(privacy.status, 201, JSON.stringify(privacy.body));
        assert.match(privacy.body.turno.respuesta.respuesta, /necesidades de otras empresas son privadas/);
        assert.equal(privacy.body.turno.respuesta.origen, "orquestador");
        const support = await send(a.a, id, "Tengo un problema al publicar una oferta. ¿Cómo puedo pedir ayuda?");
        assert.equal(support.status, 201, JSON.stringify(support.body));
        assert.match(support.body.turno.respuesta.respuesta, /Abrí Soporte/);
        assert.equal(support.body.turno.respuesta.origen, "orquestador");
        const recall = await send(a.a, id, "¿Qué hablamos antes?");
        assert.equal(recall.status, 201, JSON.stringify(recall.body));
        assert.equal(recall.body.turno.especialista, "AG-01");
        assert.deepEqual(
          captured.at(-1).context.conversacion_previa.map((entry) => entry.usuario),
          [
            "¿En qué podés ayudarme con los materiales de mi empresa?",
            "Mis ofertas de cartón sirven para necesidades de otras empresas",
            "Tengo un problema al publicar una oferta. ¿Cómo puedo pedir ayuda?",
          ],
        );
        const recallExact = await send(a.a, id, "¿Qué te pregunté justo antes?");
        assert.equal(recallExact.status, 201, JSON.stringify(recallExact.body));
        assert.equal(recallExact.body.turno.especialista, "AG-01");
        assert.equal(
          captured.at(-1).context.conversacion_previa.at(-1).usuario,
          "¿Qué hablamos antes?",
        );
        assert.match(
          recallExact.body.turno.respuesta.respuesta,
          /Justo antes me preguntaste: «¿Qué hablamos antes\?»/,
        );
        assert.equal(recallExact.body.turno.respuesta.origen, "orquestador");
      });
      await t.test(
        "saludo tras impacto vuelve al orquestador con memoria autorizada",
        async () => {
          const id = (await create(a.a)).body.id;
          await send(a.a, id, "Quiero consultar mis indicadores de impacto");
          assert.equal(
            (await send(a.a, id, "2026-11-01 a 2026-11-30")).status,
            201,
          );
          const r = await send(a.a, id, "Hola");
          assert.equal(r.status, 201, JSON.stringify(r.body));
          assert.equal(r.body.turno.especialista, "AG-01");
          assert.ok(captured.at(-1).context.conversacion_previa.length > 0);
          assert.equal(captured.at(-1).orientation, true);
        },
      );
      await t.test(
        "ejecución interrumpida deja de esperar, persiste fallo y no se reenvía automáticamente",
        async () => {
          const id = (await create(a.a)).body.id,
            key = randomUUID();
          const first = await send(a.a, id, "Hola", key);
          assert.equal(first.status, 201);
          const turn = await m.TurnoIA.findByPk(first.body.turno.id),
            old = new Date(Date.now() - 50000);
          await m.EjecucionIA.update(
            { estado: "pendiente", error_codigo: null, fecha: old },
            { where: { id: turn.ejecucion_id } },
          );
          await turn.update({ estado: "pendiente", fecha: old });
          const before = calls;
          const d = await a.a.get("/api/ia/conversaciones/" + id).expect(200);
          assert.equal(d.body.turnos[0].estado, "interrumpida");
          assert.equal(d.body.turnos[0].respuesta, null);
          assert.equal(d.body.turnos[0].error_codigo, "AI_INTERRUPTED");
          assert.equal(
            (await m.EjecucionIA.findByPk(turn.ejecucion_id)).estado,
            "fallida",
          );
          const replay = await send(a.a, id, "Hola", key);
          assert.equal(replay.status, 200);
          assert.equal(calls, before);
          assert.equal(
            (await send(a.a, id, "¿En qué me podés ayudar?")).status,
            201,
          );
          assert.equal(calls, before + 1);
        },
      );
      await t.test(
        "error externo queda como fallo, no como respuesta de Nori simulada",
        async () => {
          failure = true;
          const r = await send(a.a, chat, "Una consulta cuando falla Groq");
          assert.equal(r.status, 429);
          failure = false;
          const d = await a.a.get("/api/ia/conversaciones/" + chat).expect(200),
            last = d.body.turnos.at(-1);
          assert.equal(last.estado, "fallida");
          assert.equal(last.respuesta, null);
          assert.equal(last.error_codigo, "AI_RATE_LIMITED");
        },
      );
    } finally {
      await m.sequelize.close();
    }
  },
);
