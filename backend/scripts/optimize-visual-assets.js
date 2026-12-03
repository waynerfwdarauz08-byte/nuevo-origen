// Originals remain intact. Run explicitly when supplied visual assets change.
const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
async function main() {
  const root = path.resolve(__dirname, "../../frontend/src/assets");
  let originalBytes = 0,
    webBytes = 0;
  for (const file of await fs.readdir(path.join(root, "materials"))) {
    if (!file.endsWith(".jpg")) continue;
    const original = path.join(root, "materials", file),
      target = original.replace(/\.jpg$/, ".webp");
    originalBytes += (await fs.stat(original)).size;
    await sharp(original)
      .rotate()
      .resize({ width: 1200, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(target);
    webBytes += (await fs.stat(target)).size;
    for (const width of [480, 960])
      await sharp(original)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 85 })
        .toFile(target.replace(/\.webp$/, `.${width}.webp`));
  }
  const logo = path.join(root, "brand/nuevo-origen-logo.png"),
    target = logo.replace(/\.png$/, ".webp");
  originalBytes += (await fs.stat(logo)).size;
  await sharp(logo).webp({ lossless: true }).toFile(target);
  webBytes += (await fs.stat(target)).size;
  console.log(
    JSON.stringify({
      originales_bytes: originalBytes,
      derivados_principales_bytes: webBytes,
      reduccion_porcentaje: Math.round((1 - webBytes / originalBytes) * 100),
      originales_conservados: true,
    }),
  );
}
main().catch(() => {
  console.error("No se pudieron generar los recursos visuales.");
  process.exitCode = 1;
});
