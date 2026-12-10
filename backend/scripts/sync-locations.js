const models = require("../src/models");
const db = require("../src/config/database");
const BASE = "https://ubicaciones.paginasweb.cr";
async function get(path) {
  const response = await fetch(BASE + path, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`locations_${response.status}`);
  return response.json();
}
async function main() {
  await db.authenticate();
  await db.transaction(async (transaction) => {
    const provinces = await get("/provincias.json");
    for (const [provinceId, name] of Object.entries(provinces)) {
      await models.Provincia.upsert({ id: Number(provinceId), nombre: name }, { transaction });
      const cantons = await get(`/provincia/${provinceId}/cantones.json`);
      for (const [cantonId, cantonName] of Object.entries(cantons)) await models.Canton.upsert({ id: Number(`${provinceId}${String(cantonId).padStart(2, "0")}`), provincia_id: Number(provinceId), nombre: cantonName }, { transaction });
    }
  });
  console.log("Catálogo territorial sincronizado.");
  await db.close();
}
main().catch(async (error) => { console.error("No se pudo sincronizar el catálogo territorial."); await db.close(); process.exitCode = 1; });
