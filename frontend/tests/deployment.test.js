import { test } from "node:test";
import assert from "node:assert/strict";
import { deploymentConfig } from "../scripts/configure-vercel.mjs";
import proxy, { config as proxyConfig } from "../proxy.js";
test("despliegue: rutas SPA y archivos separados de middleware, sin secretos en configuración", () => {
  const config = deploymentConfig("https://nuevo-origen.onrender.com");
  assert.equal(config.proxy.entrypoint, "proxy.js");
  assert.equal(config.rewrites.length, 4);
  assert.ok(config.rewrites.some((r) => r.source === "/api/documentos"));
  assert.ok(
    config.headers[0].headers.some(
      (h) =>
        h.key === "Cross-Origin-Opener-Policy" &&
        h.value === "same-origin-allow-popups",
    ),
  );
  assert.equal(JSON.stringify(config).includes("PROXY_SHARED_SECRET"), false);
  for (const value of [
    "http://example.onrender.com",
    "https://example.com",
    "https://example.onrender.com/ruta",
    "https://usuario@example.onrender.com",
  ])
    assert.throws(() => deploymentConfig(value));
});
test("proxy: reemplaza cabeceras del cliente y conserva ruta/consulta con destino fijo", () => {
  const before = {
    origin: process.env.API_BACKEND_ORIGIN,
    secret: process.env.PROXY_SHARED_SECRET,
  };
  try {
    process.env.API_BACKEND_ORIGIN = "https://nuevo-origen.onrender.com";
    process.env.PROXY_SHARED_SECRET = "a".repeat(64);
    const response = proxy(
      new Request("https://nuevo-origen.vercel.app/api/catalogo?pagina=2", {
        headers: {
          "x-no-proxy-key": "falsificado",
          "x-no-client-ip": "falsificada",
          "x-forwarded-for": "5.6.7.8",
          "x-real-ip": "1.2.3.4",
        },
      }),
    );
    assert.equal(
      response.headers.get("x-middleware-rewrite"),
      "https://nuevo-origen.onrender.com/api/catalogo?pagina=2",
    );
    assert.equal(
      response.headers.get("x-middleware-request-x-no-proxy-key"),
      "a".repeat(64),
    );
    assert.equal(
      response.headers.get("x-middleware-request-x-no-client-ip"),
      "1.2.3.4",
    );
    const matcher = new RegExp("^" + proxyConfig.matcher[0] + "$");
    assert.equal(matcher.test("/api/documentos"), false);
    assert.equal(matcher.test("/api/ofertas/1/fotos"), false);
    assert.equal(matcher.test("/api/documentos/1/original"), true);
    delete process.env.PROXY_SHARED_SECRET;
    assert.equal(
      proxy(new Request("https://nuevo-origen.vercel.app/api/catalogo")).status,
      503,
    );
  } finally {
    if (before.origin === undefined) delete process.env.API_BACKEND_ORIGIN;
    else process.env.API_BACKEND_ORIGIN = before.origin;
    if (before.secret === undefined) delete process.env.PROXY_SHARED_SECRET;
    else process.env.PROXY_SHARED_SECRET = before.secret;
  }
});
