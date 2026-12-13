module.exports = async (m, tools, auth, input) => {
  const result = await require("./ag03.service")(m, tools, auth, input);
  const candidates = result.sources.filter((row) => row.id.startsWith("oferta:"));
  const comparison = candidates.map((row) => {
    const data = row.datos;
    const unknown = data.propiedades_por_validar || [];
    const complete = unknown.length === 0;
    const score = complete ? (data.cantidad_suficiente ? 100 : 40) : null;
    return {
      id: row.id,
      titulo: row.titulo,
      ruta: row.ruta,
      porcentaje_orientativo: score,
      ventajas: [
        "Categoría y unidad coinciden con la necesidad.",
        ...(data.cantidad_suficiente ? ["Cantidad declarada suficiente."] : []),
      ],
      limitaciones: [
        "El puntaje no incluye precio total, logística ni calidad técnica.",
        ...(!data.cantidad_suficiente ? ["Cantidad declarada insuficiente."] : []),
        ...(unknown.length ? ["Hay propiedades sin verificar."] : []),
      ],
    };
  });
  return {
    ...result,
    sources: [
      ...result.sources,
      tools.source("comparacion", "Comparación determinista de candidatos", "/mi-espacio/ia", {
        opciones: comparison,
        criterio: "Preselección por categoría, unidad, disponibilidad y restricciones explícitas. Porcentaje orientativo solo con propiedades conocidas: 40 puntos por coincidencia de categoría, unidad y restricciones, más 60 puntos por cantidad suficiente. No mide aptitud técnica, precio ni probabilidad de éxito.",
      }),
    ],
    extra: {
      ...result.extra,
      comparacion: comparison,
      criterio: "Preselección por categoría, unidad, disponibilidad y restricciones explícitas. Porcentaje orientativo solo con propiedades conocidas: 40 puntos por coincidencia de categoría, unidad y restricciones, más 60 puntos por cantidad suficiente. No mide aptitud técnica, precio ni probabilidad de éxito.",
    },
  };
};
