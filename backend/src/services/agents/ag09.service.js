module.exports = async (m, { source }, auth, input, embeddingCache) => {
  if (auth.company || !auth.permissions.includes("ag09.global"))
    throw new (require("../identity.service").IdentityError)(403, "AI_FORBIDDEN", "Solo administración de plataforma puede consultar este agente.");
  const [companies, users, offers, requests, support] = await Promise.all([
    m.Empresa.count({ where: { estado: "activa" } }),
    m.Usuario.count({ where: { estado: "activo" } }),
    m.Oferta.count({ where: { estado: "publicada" } }),
    m.Solicitud.count(),
    m.CasoSoporte.count({ where: { estado: "abierto" } }),
  ]);
  const sources = [source("plataforma:resumen", "Resumen agregado de la plataforma", "/mi-espacio/administracion", {
    empresas_activas: companies,
    usuarios_activos: users,
    ofertas_publicadas: offers,
    solicitudes_totales: requests,
    casos_soporte_abiertos: support,
    alcance: "Conteos agregados; sin datos privados de empresas ni textos de soporte.",
  })];
  if (/document|pol[ií]tica|t[eé]rmino|manual|gu[ií]a/i.test(input.pregunta)) {
    const docs = require("../documents.service").createDocumentsService(m);
    const found = await docs.retrieve(auth, input.pregunta, undefined, embeddingCache);
    sources.push(...found.filter((row) => row.alcance !== "empresa"));
  }
  return { sources, extra: { alcance: "plataforma_agregada" } };
};
