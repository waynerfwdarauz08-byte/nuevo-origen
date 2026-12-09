import fs from "node:fs/promises";
import { pathToFileURL } from "node:url";
export function deploymentConfig(value) {
  const origin = new URL(value);
  if (
    origin.protocol !== "https:" ||
    !/^[a-z0-9-]+\.onrender\.com$/.test(origin.hostname) ||
    origin.port ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  )
    throw Error("Usar el origen HTTPS real del backend Render.");
  return {
    $schema: "https://openapi.vercel.sh/vercel.json",
    framework: "vite",
    buildCommand: "npm run build",
    outputDirectory: "dist",
    proxy: { entrypoint: "proxy.js" },
    rewrites: [
      {
        source: "/api/documentos",
        destination: origin.origin + "/api/documentos",
      },
      {
        source: "/api/ofertas/:id/fotos",
        destination: origin.origin + "/api/ofertas/:id/fotos",
      },
      {
        source: "/api/entregas/:id/evidencias",
        destination: origin.origin + "/api/entregas/:id/evidencias",
      },
      { source: "/((?!api(?:/|$)).*)", destination: "/index.html" },
    ],
    headers: [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; img-src 'self' data: blob: https://tile.openstreetmap.org; font-src 'self'; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
          },
        ],
      },
    ],
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const value = deploymentConfig(process.env.API_BACKEND_ORIGIN);
    await fs.writeFile(
      new URL("../vercel.json", import.meta.url),
      JSON.stringify(value, null, 2) + "\n",
    );
    console.log(
      "vercel.json preparado con origen público. No contiene claves; no se desplegó el sitio.",
    );
  } catch {
    console.error(
      "Configurar API_BACKEND_ORIGIN con la URL pública real de Render antes de preparar Vercel.",
    );
    process.exitCode = 1;
  }
}
