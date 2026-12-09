module.exports = async (m, { source }, auth, input) => {
  const service = require("../support.service").createSupportService(m);
  if (input.caso_id) {
    const detail = await service.detail(auth, input.caso_id);
    return {
      sources: [source("soporte:" + detail.id, "Caso de soporte #" + detail.id, "/mi-espacio/soporte?caso=" + detail.id, detail)],
      extra: { caso_id: detail.id },
    };
  }
  const list = await service.list(auth, 1);
  return {
    sources: [source("soporte:lista", "Casos de soporte autorizados", "/mi-espacio/soporte", {
      casos: list.casos,
      busqueda_acotada: true,
    })],
    extra: { casos_visibles: list.casos.length },
  };
};
