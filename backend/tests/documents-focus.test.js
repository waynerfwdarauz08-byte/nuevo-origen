const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Op } = require("sequelize");
const { createDocumentsService } = require("../src/services/documents.service");
const { createTools } = require("../src/services/agents/tools");
const embeddings = require("../src/services/agents/embeddings");

test("policy RAG focus only searches the approved global privacy policy", async () => {
  const docs = [
    { id: 1, empresa_id: null, usuario_id: 1, titulo: "Política de privacidad Nuevo Origen", version: "v1", categoria: "politica", estado: "vigente", roles_json: ["administrador_empresa"] },
    { id: 2, empresa_id: null, usuario_id: 1, titulo: "Guía operativa global", version: "v1", categoria: "guia", estado: "vigente", roles_json: ["administrador_empresa"] },
    { id: 3, empresa_id: 7, usuario_id: 8, titulo: "Política de privacidad de otra empresa", version: "v2", categoria: "politica", estado: "vigente", roles_json: ["administrador_empresa"] },
  ];
  const fragments = docs.map((document) => ({
    id: document.id,
    documento_id: document.id,
    modelo: embeddings.MODEL + "@" + embeddings.REVISION,
    vector_json: Array(embeddings.DIMENSIONS).fill(0),
    texto: `Contenido ${document.titulo}`,
    seccion: "Privacidad",
    pagina: 1,
  }));
  const m = {
    Documento: { findAll: async () => docs },
    FragmentoDocumento: {
      findAll: async ({ where }) => {
        const ids = where.documento_id[Op.in].map(String);
        return fragments.filter((fragment) => ids.includes(String(fragment.documento_id)));
      },
    },
  };
  const service = createDocumentsService(m, {
    embed: async () => Array(embeddings.DIMENSIONS).fill(0),
  });
  const sources = await service.retrieve(
    {
      company: { id: "7" },
      user: { id: "8" },
      roles: ["administrador_empresa"],
      permissions: ["documentos.gestionar_acceso"],
    },
    "Según la política de privacidad vigente, ¿qué datos se recopilan y para qué?",
    "politica",
    new Map(),
    "privacidad",
  );
  assert.deepEqual(sources.map((source) => source.documento_id), ["1"]);
  assert.ok(sources.every((source) => source.alcance === "plataforma"));
});

test("global lifecycle guide focus excludes company-only guides", async () => {
  const docs = [
    { id: 1, empresa_id: null, usuario_id: 1, titulo: "Guía operativa global", version: "v1", categoria: "guia", estado: "vigente", roles_json: ["administrador_empresa"] },
    { id: 2, empresa_id: 7, usuario_id: 8, titulo: "Guía de empresa", version: "v1", categoria: "guia", estado: "vigente", roles_json: ["administrador_empresa"] },
  ];
  const fragments = docs.map((document) => ({
    id: document.id,
    documento_id: document.id,
    modelo: embeddings.MODEL + "@" + embeddings.REVISION,
    vector_json: Array(embeddings.DIMENSIONS).fill(0),
    texto: `Contenido ${document.titulo}`,
    seccion: "Operación",
    pagina: 1,
  }));
  const m = {
    Documento: { findAll: async () => docs },
    FragmentoDocumento: {
      findAll: async ({ where }) => {
        const ids = where.documento_id[Op.in].map(String);
        return fragments.filter((fragment) => ids.includes(String(fragment.documento_id)));
      },
    },
  };
  const service = createDocumentsService(m, {
    embed: async () => Array(embeddings.DIMENSIONS).fill(0),
  });
  const sources = await service.retrieve(
    {
      company: { id: "7" },
      user: { id: "8" },
      roles: ["administrador_empresa"],
      permissions: ["documentos.gestionar_acceso"],
    },
    "etapas desde publicar una oferta hasta confirmar aprovechamiento",
    "guia",
    new Map(),
    "__guia_global__",
  );
  assert.deepEqual(sources.map((source) => source.documento_id), ["1"]);
  assert.ok(sources.every((source) => source.alcance === "plataforma"));
});

test("privacy policy query falls back to the current published platform policy", async () => {
  const policy = {
    id: 15,
    tipo: "privacidad",
    version: "v4",
    vigente: true,
    estado: "publicada",
    contenido:
      "# Privacidad\n\n## 2. Categorías de datos\n\nPodemos tratar identidad, correo y sesiones para operar la cuenta.\n\n## 4. Finalidades\n\nTratamos los datos para proteger cuentas y administrar empresas.\n",
  };
  const m = {
    ConfiguracionIA: {
      findByPk: async () => ({ agentes_activos: ["AG-05"] }),
    },
    Documento: { findAll: async () => [] },
    Politica: { findOne: async () => policy },
  };
  const prepared = await createTools(m).prepare(
    {
      permissions: ["ag05.usar"],
      company: null,
      user: { id: "8" },
      roles: ["administrador_plataforma"],
    },
    {
      agente: "AG-05",
      pregunta:
        "Según la política de privacidad vigente de Nuevo Origen, ¿qué datos personales se recopilan y para qué se usan?",
    },
  );
  assert.equal(prepared.privacyPolicyMissing, false);
  assert.equal(prepared.privacyPolicyReply.fuentes[0], "politica:15");
  assert.match(prepared.privacyPolicyReply.respuesta, /identidad, correo y sesiones/);
  assert.match(prepared.privacyPolicyReply.respuesta, /proteger cuentas y administrar empresas/);
  assert.equal(prepared.sources[0].ruta, "/politicas/privacidad");
});
