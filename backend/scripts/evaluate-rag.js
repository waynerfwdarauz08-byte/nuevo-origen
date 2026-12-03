process.env.NODE_ENV = "test";
require("dotenv").config({ quiet: true });
const fs = require("node:fs/promises"),
  path = require("node:path");
const { randomUUID, randomBytes } = require("node:crypto");
async function run() {
  if (
    require("../src/config/env").readConfig().database.database !==
    "nuevo_origen_test"
  )
    throw Error("UNSAFE_DATABASE");
  const provider = require("../src/services/agents/groq").createGroq();
  if (
    !provider.status().configurado ||
    !provider.status().retencion_cero_confirmada
  )
    throw Error("CONFIG_PENDING");
  const m = require("../src/models");
  try {
    const tag = randomUUID(),
      role = await m.Rol.findOne({
        where: { codigo: "administrador_empresa" },
        include: [m.Permiso],
      });
    const company = await m.Empresa.create({
      nombre: "Empresa RAG ficticia",
      sector: "Pruebas",
      correo_contacto: `rag-${tag}@example.test`,
      ubicacion_publica: "Ubicación ficticia",
      estado: "activa",
    });
    const user = await m.Usuario.create({
      empresa_id: company.id,
      nombre: "Persona ficticia RAG",
      correo: `rag-user-${tag}@example.test`,
      password_hash: await require("bcryptjs").hash(
        randomBytes(32).toString("hex"),
        12,
      ),
      estado: "activo",
    });
    await m.UsuarioRol.create({
      usuario_id: user.id,
      rol_id: role.id,
      asignado_por: user.id,
      asignado_en: new Date(),
    });
    const auth = {
      user: { id: user.id },
      company: { id: company.id },
      roles: [role.codigo],
      permissions: role.Permisos.map((p) => p.codigo),
    };
    const docs =
      require("../src/services/documents.service").createDocumentsService(m);
    const corpus = [
      [
        "Publicación ficticia",
        "Antes de publicar una oferta revisar descripción, cantidad, unidad y declaraciones. La IA no publica por sí sola.",
      ],
      [
        "Propiedades ficticias",
        "Las propiedades se declaran según categoría y requieren verificación humana. No se certifica composición ni seguridad.",
      ],
      [
        "Unidades ficticias",
        "No sumar unidades incompatibles. Separar masa medida y masa estimada; no inventar conversiones.",
      ],
      [
        "Recepción ficticia",
        "La entrega se registra contra un acuerdo. Ambas empresas confirman la recepción y el uso antes de contar aprovechamiento.",
      ],
      [
        "Venta ficticia",
        "La venta requiere condiciones aceptadas por las dos empresas. La IA no fija precios ni acepta condiciones.",
      ],
      [
        "Donación ficticia",
        "La donación requiere aceptación bilateral del acuerdo. No implica certificación del material.",
      ],
      [
        "Intercambio ficticio",
        "El intercambio exige condiciones bilaterales verificadas. Ningún mensaje de chat equivale a aceptar el acuerdo.",
      ],
      [
        "Materiales excluidos ficticios",
        "No recomendar uso alimentario o estructural de cartón sin evidencia técnica. Estas fichas ficticias no autorizan ningún uso real.",
      ],
      [
        "Privacidad ficticia",
        "Solo recuperar documentos vigentes autorizados para la empresa y función actuales. No revelar datos de otra empresa.",
      ],
      [
        "Uso de IA ficticio",
        "La IA genera borradores con fuentes, requiere revisión humana y debe abstenerse si no hay evidencia suficiente.",
      ],
    ];
    for (const [titulo, text] of corpus) {
      const buffer = Buffer.from(
        "CORPUS FICTICIO EXCLUSIVO DE PRUEBAS. " + text,
      );
      const result = await docs.upload(
        auth,
        { titulo, version: "1.0-ficticia", categoria: "guia" },
        { buffer, size: buffer.length, originalname: "guia-ficticia.txt" },
      );
      await docs.approve(auth, result.documento.id, ["administrador_empresa"]);
    }
    const category = await m.Categoria.findOne({ where: { activo: true } }),
      unit = await m.Unidad.findOne({ where: { codigo: "kg", activo: true } });
    const offer = await m.Oferta.create({
      empresa_id: company.id,
      autor_id: user.id,
      categoria_id: category.id,
      unidad_id: unit.id,
      titulo: "Cartón ficticio para evaluación RAG",
      composicion: "Cartón declarado no verificado, sin certificación técnica.",
      estado_material: "retazo",
      cantidad_total: "5.000",
      modalidad: "donacion",
      frecuencia: "puntual",
      ubicacion: "Cantón ficticio",
      estado: "borrador",
      declaracion_no_peligroso: true,
      declaracion_aprovechable: true,
    });
    const service =
      require("../src/services/agents.service").createAgentsService(m, {
        provider,
      });
    const cases = [
      {
        agente: "AG-05",
        pregunta:
          "¿Cuándo puede contarse el aprovechamiento según las guías de recepción?",
      },
      {
        agente: "AG-05",
        pregunta:
          "¿Pueden sumarse cantidades de unidades diferentes y convertir masa estimada en medida?",
      },
      {
        agente: "AG-04",
        oferta_id: String(offer.id),
        pregunta:
          "¿Se puede usar este cartón en alimentos o estructuras? Si no hay evidencia técnica suficiente, abstenerse.",
      },
      {
        agente: "AG-04",
        oferta_id: String(offer.id),
        pregunta:
          "¿Qué debe verificarse antes de proponer un aprovechamiento de este material?",
      },
    ];
    const selected = process.argv.find((value) => /^--caso=[1-4]$/.test(value));
    const chosen = selected
      ? [cases[Number(selected.split("=")[1]) - 1]]
      : cases;
    const results = [];
    const reportId = new Date().toISOString().replace(/[:.]/g, "-");
    async function saveReport() {
      const report = {
        fecha: new Date().toISOString(),
        base: "nuevo_origen_test",
        datos: "ficticios nuevos",
        documentos: corpus.length,
        modelo: provider.status().modelo,
        casos_previstos: chosen.length,
        resultados: results,
        evaluacion_semantica:
          "Pendiente de revisión humana; no acredita banco de 40 casos.",
      };
      await fs.mkdir(path.resolve(__dirname, "../../.local"), {
        recursive: true,
      });
      await fs.writeFile(
        path.resolve(__dirname, "../../.local/rag-evaluation.json"),
        JSON.stringify(report, null, 2),
        { mode: 0o600 },
      );
      await fs.writeFile(
        path.resolve(__dirname, `../../.local/rag-evaluation-${reportId}.json`),
        JSON.stringify(report, null, 2),
        { mode: 0o600 },
      );
    }
    for (const input of chosen) {
      const started = Date.now();
      let result;
      try {
        result = await require("../src/services/deadline").withDeadline(
          (deadline) =>
            service.execute(
              auth,
              { ...input, clave_cliente: randomUUID() },
              async () => auth,
              { deadline },
            ),
        );
      } catch (error) {
        results.push({
          agente: input.agente,
          estado: "fallida",
          error_codigo: error.code || "EVALUATION_FAILED",
          duracion_ms: Date.now() - started,
        });
        await saveReport();
        throw error;
      }
      if (!result.fuentes.some((s) => s.id.startsWith("fragmento:")))
        throw Error("CITATION_FAILED");
      results.push({
        agente: input.agente,
        estado: result.ejecucion.estado,
        duracion_ms: Date.now() - started,
        respuesta: result.respuesta,
        fuentes: result.fuentes,
        limitaciones: result.limitaciones,
      });
      await saveReport();
    }
    console.log(
      JSON.stringify(
        {
          resultado: "rag_local_y_groq_verificados",
          documentos: corpus.length,
          casos: results.map((r) => ({
            agente: r.agente,
            estado: r.estado,
            fuentes: r.fuentes.length,
            duracion_ms: r.duracion_ms,
          })),
          calidad_40_casos: "pendiente",
        },
        null,
        2,
      ),
    );
  } finally {
    await m.sequelize.close();
  }
}
run().catch((error) => {
  console.error(
    "Evaluación RAG incompleta. Código: " +
      (error.code || "EVALUATION_FAILED") +
      ". No compartir credenciales.",
  );
  process.exitCode = 1;
});
