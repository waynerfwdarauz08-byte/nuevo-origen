const REGIONS = [
  ["San José", "san jose", 9.932, -84.08],
  ["Alajuela", "alajuela", 10.017, -84.214],
  ["Cartago", "cartago", 9.864, -83.919],
  ["Heredia", "heredia", 9.998, -84.119],
  ["Guanacaste", "guanacaste", 10.635, -85.437],
  ["Puntarenas", "puntarenas", 9.976, -84.838],
  ["Limón", "limon", 9.991, -83.036],
];
const clean = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function regionFor(value) {
  const text = clean(value);
  const found = REGIONS.find(([, key]) => new RegExp(`\\b${key}\\b`).test(text));
  return found ? { provincia: found[0], latitud: found[2], longitud: found[3] } : null;
}
function createPublicMapService(m) {
  return {
    async list({ includeAllActive = false } = {}) {
      const [rows] = await m.sequelize.query(
        includeAllActive
          ? "SELECT e.id, e.nombre, e.ubicacion_publica, EXISTS (SELECT 1 FROM ofertas o WHERE o.empresa_id = e.id AND o.estado = :published) AS tiene_oferta_publicada FROM empresas e WHERE e.estado = :active ORDER BY e.id"
          : "SELECT DISTINCT e.id, e.nombre, e.ubicacion_publica, TRUE AS tiene_oferta_publicada FROM empresas e JOIN ofertas o ON o.empresa_id = e.id WHERE e.estado = :active AND o.estado = :published ORDER BY e.id LIMIT 200",
        { replacements: { active: "activa", published: "publicada" } },
      );
      const empresas = rows.flatMap((row) => {
        const region = regionFor(row.ubicacion_publica);
        return region ? [{ id: String(row.id), nombre: row.nombre, ...region, ruta: row.tiene_oferta_publicada ? `/empresas/${row.id}` : null }] : [];
      });
      return {
        empresas,
        ...(includeAllActive ? { empresas_sin_provincia: rows.filter((row) => !regionFor(row.ubicacion_publica)).map((row) => ({ id: String(row.id), nombre: row.nombre })) } : {}),
        sin_provincia_publica: rows.length - empresas.length,
        alcance: includeAllActive
          ? "Empresas activas registradas con provincia reconocible en su ubicación pública. Un perfil público solo se enlaza si tiene una oferta publicada. El punto representa la cabecera provincial; no la dirección de la empresa."
          : "Solo empresas activas con oferta publicada y provincia reconocible en su ubicación pública. El punto representa la cabecera provincial; no la dirección de la empresa.",
      };
    },
  };
}
module.exports = { createPublicMapService, regionFor };
