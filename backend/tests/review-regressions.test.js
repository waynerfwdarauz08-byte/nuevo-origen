const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID, randomBytes } = require("node:crypto");

test("RAG prioriza política nombrada sobre guía general semánticamente parecida", () => {
  const { retrievalScore } = require("../src/services/documents.service");
  const vector = Array.from(
    { length: require("../src/services/agents/embeddings").DIMENSIONS },
    (_, i) => (i === 0 ? 1 : 0),
  );
  const question =
    "Según la política de privacidad de Nuevo Origen, qué datos guarda la plataforma sobre una conversación con Nori y para qué los usa";
  const policy = {
    id: "51",
    titulo: "Política de privacidad de Nuevo Origen",
    categoria: "politica",
  };
  const broadGuide = {
    id: "52",
    titulo: "Marco jurídico académico para privacidad y gobierno de información",
    categoria: "guia",
  };
  const policyFragment = {
    vector_json: vector,
    seccion: "Historial de Nori y tratamiento por el proveedor",
    texto:
      "El chat de Nori se asocia a la cuenta propietaria y su memoria limitada es recuperada por el backend con permisos actuales. Cuando una consulta se deriva a Groq, pueden enviarse la pregunta, el contexto necesario y fragmentos recuperados autorizados.",
  };
  const guideFragment = {
    vector_json: vector,
    seccion: "Minimización y proveedores",
    texto:
      "Mantener inventario de proveedores que reciban o almacenen datos y evitar enviar datos identificables cuando una respuesta genérica basta.",
  };
  assert.ok(
    retrievalScore(question, policyFragment, policy, vector) >
      retrievalScore(question, guideFragment, broadGuide, vector),
  );
});

test("RAG prioriza la definición expresa de aprovechable para una pregunta de publicación", () => {
  const { retrievalScore } = require("../src/services/documents.service");
  const vector = Array.from(
    { length: require("../src/services/agents/embeddings").DIMENSIONS },
    (_, i) => (i === 0 ? 1 : 0),
  );
  const question =
    "Según la política de publicación de materiales, qué significa que una empresa marque un material como aprovechable";
  const policy = {
    id: "61",
    titulo: "Política de publicación de materiales",
    categoria: "politica",
  };
  const relatedGuide = {
    id: "62",
    titulo: "Materiales fuera de alcance y escalamiento",
    categoria: "guia",
  };
  const definition = {
    vector_json: vector,
    seccion: "Declaración de aprovechabilidad",
    texto:
      "Aprovechable expresa la declaración y finalidad de la publicación; no significa inspección, certificación o autorización de Nuevo Origen.",
  };
  const related = {
    vector_json: vector,
    seccion: "Materiales restringidos",
    texto:
      "La plataforma limita la publicación de materiales fuera de su alcance y puede solicitar aclaraciones.",
  };
  assert.ok(
    retrievalScore(question, definition, policy, vector) >
      retrievalScore(question, related, relatedGuide, vector),
  );
});

test("RAG prioriza políticas de IA, acuerdos y seguridad cuando se nombran", () => {
  const { retrievalScore } = require("../src/services/documents.service");
  const vector = Array.from(
    { length: require("../src/services/agents/embeddings").DIMENSIONS },
    (_, i) => (i === 0 ? 1 : 0),
  );
  const cases = [
    {
      question:
        "Según la política de inteligencia artificial, qué decisiones de Nori requieren una persona",
      title: "Política de inteligencia artificial",
      section: "Límites de decisión y revisión humana",
      evidence: "Nori no acepta acuerdos ni publica ofertas por su cuenta.",
      broadTitle: "Guía de Nori, agentes de IA y documentos RAG",
      broadSection: "Agentes",
      broadText: "Nori es la interfaz conversacional de la plataforma.",
    },
    {
      question:
        "Según la política de gestión de acuerdos, qué pasa si las empresas discrepan sobre una entrega",
      title: "Política de gestión de acuerdos",
      section: "Discrepancias de entrega",
      evidence: "La discrepancia queda pendiente hasta que las partes acuerden una solución.",
      broadTitle: "Guía operativa global",
      broadSection: "Entrega",
      broadText: "Las entregas se coordinan entre empresas.",
    },
    {
      question:
        "Según la política de seguridad, qué hacer si sospecho que alguien accedió a mi cuenta",
      title: "Política de seguridad",
      section: "Acceso no autorizado a una cuenta",
      evidence: "La persona debe cerrar sesiones disponibles y notificar al canal de soporte.",
      broadTitle: "Marco jurídico y privacidad",
      broadSection: "Seguridad organizativa",
      broadText: "Se aplican controles de acceso por función y empresa.",
    },
  ];
  for (const item of cases) {
    const policy = { titulo: item.title, categoria: "politica" };
    const broad = { titulo: item.broadTitle, categoria: "guia" };
    const exactFragment = {
      vector_json: vector,
      seccion: item.section,
      texto: item.evidence,
    };
    const broadFragment = {
      vector_json: vector,
      seccion: item.broadSection,
      texto: item.broadText,
    };
    assert.ok(
      retrievalScore(item.question, exactFragment, policy, vector) >
        retrievalScore(item.question, broadFragment, broad, vector),
      item.question,
    );
  }
});

test("RAG reutiliza solo el vector de consulta y revalida documentos antes de recuperarlos", async () => {
  const {
    createDocumentsService,
  } = require("../src/services/documents.service");
  const vector = Array.from({ length: require("../src/services/agents/embeddings").DIMENSIONS }, (_, i) => (i === 0 ? 1 : 0));
  let calls = 0,
    active = true;
  const auth = {
    user: { id: "1" },
    company: { id: "10" },
    roles: ["gestor_materiales"],
    permissions: [],
  };
  const docs = [
    {
      id: "11",
      empresa_id: null,
      usuario_id: "2",
      estado: "vigente",
      roles_json: auth.roles,
      titulo: "Política ficticia",
      version: "borrador",
      categoria: "politica",
    },
    {
      id: "12",
      empresa_id: "10",
      usuario_id: "2",
      estado: "vigente",
      roles_json: auth.roles,
      titulo: "Procedimiento ficticio",
      version: "1",
      categoria: "guia",
    },
    {
      id: "13",
      empresa_id: "99",
      usuario_id: "2",
      estado: "vigente",
      roles_json: auth.roles,
      titulo: "Ajeno",
      version: "1",
      categoria: "guia",
    },
  ];
  const service = createDocumentsService(
    {
      Documento: { findAll: async () => (active ? docs : []) },
      FragmentoDocumento: {
        findAll: async (options) => {
          const { Op } = require("sequelize");
          assert.deepEqual(options.where.documento_id[Op.in], ["11", "12"]);
          return docs.slice(0, 2).map((d, i) => ({
            id: i === 0 ? "9007199254740993" : "9007199254740992",
            documento_id: d.id,
            vector_json: vector,
            texto: d.titulo,
            pagina: 1,
            seccion: "Página 1",
          }));
        },
      },
    },
    {
      embed: async () => {
        calls++;
        return vector;
      },
    },
  );
  const cache = new Map();
  const first = await service.retrieve(
    auth,
    "Pregunta desconocida",
    undefined,
    cache,
  );
  assert.deepEqual(
    first.map((s) => s.alcance),
    ["empresa", "plataforma"],
  );
  assert.deepEqual(
    first.map((s) => s.id),
    ["fragmento:9007199254740992", "fragmento:9007199254740993"],
  );
  await service.retrieve(auth, "Pregunta desconocida", undefined, cache);
  assert.equal(calls, 1);
  active = false;
  await assert.rejects(
    service.retrieve(auth, "Pregunta desconocida", undefined, cache),
    { code: "AI_CORPUS_EMPTY" },
  );
  assert.equal(calls, 1);
});

test(
  "perfiles y búsqueda: regresiones PostgreSQL sin tocar desarrollo",
  { skip: process.env.RUN_SQL_TESTS !== "1" },
  async (t) => {
    process.env.NODE_ENV = "test";
    const m = require("../src/models"),
      request = require("supertest");
    assert.equal(m.sequelize.config.database, "nuevo_origen_test");
    const config = require("../src/config/security").readSecurity({
      JWT_SECRET: randomBytes(48).toString("hex"),
    });
    const identity =
      require("../src/services/identity.service").createIdentityService(
        m,
        config,
      );
    const app = require("../src/app").createApp({
      models: m,
      database: m.sequelize,
      security: config,
    });
    const agent = request.agent(app),
      tag = randomUUID();
    const mutate = async (url, body, method = "post") => {
      const token = (await agent.get("/api/auth/csrf")).body.csrfToken;
      return agent[method]("/api" + url)
        .set("Origin", "http://127.0.0.1:5173")
        .set("X-CSRF-Token", token)
        .send(body);
    };
    try {
      const entered = await mutate("/auth/registro", {
        empresa: {
          nombre: "Empresa ficticia de regresión",
          sector: "Pruebas",
          correo_contacto: "reg-" + tag + "@example.test",
          ubicacion_publica: "Cantón ficticio",
        },
        usuario: {
          nombre: "Persona ficticia",
          correo: "reg-" + tag + "@example.test",
          password: "Ficticia_Regresion_12345",
        },
        aceptaciones: (await identity.getPolicies()).map((p) => ({
          tipo: p.tipo,
          version: p.version,
          aceptada: true,
        })),
        comunicaciones_opcionales: false,
      });
      assert.equal(entered.status, 201);
      const uid = entered.body.usuario.id,
        cid = entered.body.empresa.id;
      await t.test(
        "mayúsculas, comodines y ubicación en catálogo privado y público",
        async () => {
          const category = await m.Categoria.create({
              nombre: "Regresión " + tag,
              activo: true,
            }),
            unit = await m.Unidad.findOne({ where: { activo: true } });
          const saved = await mutate("/ofertas", {
            titulo: "Papel Kraft 50%_ficticio",
            categoria_id: String(category.id),
            unidad_id: String(unit.id),
            ubicacion: "Puntarenas",
            composicion: "Material ficticio",
            estado_material: "retazo",
            cantidad_total: "10.000",
            modalidad: "donacion",
            frecuencia: "puntual",
            declaracion_no_peligroso: true,
            declaracion_aprovechable: true,
            propiedades: [],
          });
          assert.equal(saved.status, 201);
          for (const q of ["papel", "PAPEL", "%_ficticio"])
            assert.equal(
              (await agent.get("/api/ofertas").query({ q })).body.total,
              1,
            );
          const service =
            require("../src/services/materials.service").createMaterialsService(
              m,
            );
          const auth = {
            company: { id: cid },
            permissions: ["materiales.leer"],
          };
          // Public SQL query projection, published fixture isolated to this test.
          await m.Oferta.update(
            { estado: "publicada" },
            { where: { id: saved.body.id } },
          );
          const list = await service.publicList({
            categoria_id: String(category.id),
            q: "PAPEL",
            ubicacion: "puntarenas",
            pagina: 1,
          });
          assert.equal(list.total, 1);
          assert.equal(
            (await service.list(auth, "oferta", { q: "PAPEL", pagina: 1 }))
              .total,
            1,
          );
        },
      );
      await t.test(
        "baja confirmada mientras el PATCH espera impide editar la empresa",
        async () => {
          const original = await m.Usuario.unscoped().findByPk(uid),
            role = await m.Rol.findOne({
              where: { codigo: "administrador_empresa" },
            });
          const second = await m.Usuario.create({
            empresa_id: cid,
            nombre: "Administración ficticia",
            correo: "reg-admin-" + tag + "@example.test",
            password_hash: original.password_hash,
            estado: "activo",
          });
          await m.UsuarioRol.create({
            usuario_id: second.id,
            rol_id: role.id,
            asignado_por: uid,
            asignado_en: new Date(),
          });
          const admin = await identity.authenticate(
            (await identity.issue(second)).token,
          );
          const find = m.Empresa.findOne;
          let release,
            ready,
            intercepted = false;
          const gate = new Promise((r) => (release = r)),
            began = new Promise((r) => (ready = r));
          m.Empresa.findOne = async function (options) {
            if (
              !intercepted &&
              options.transaction &&
              options.lock &&
              String(options.where.id) === cid
            ) {
              intercepted = true;
              ready();
              await gate;
            }
            return find.call(this, options);
          };
          let pending;
          try {
            pending = mutate(
              "/mi-empresa",
              { nombre: "Cambio que no debe aplicarse" },
              "patch",
            );
            await began;
            await require("../src/services/team.service")
              .createTeamService(m, identity, config)
              .deactivate(
                admin,
                uid,
                { motivo: "Prueba de baja concurrente" },
                randomUUID(),
              );
            release();
            assert.equal((await pending).status, 403);
            assert.equal(
              (await m.Empresa.findByPk(cid)).nombre,
              "Empresa ficticia de regresión",
            );
            await agent.get("/api/auth/sesion").expect(401);
          } finally {
            release();
            m.Empresa.findOne = find;
            if (pending) await pending;
          }
        },
      );
    } finally {
      await m.sequelize.close();
    }
  },
);
