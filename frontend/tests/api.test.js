import { test } from "node:test";
import assert from "node:assert/strict";
import { api, ApiError } from "../src/services/identity.js";

test("API conserva estado HTTP de HTML/JSON inválido, revoca sesión y no reintenta mutaciones", async () => {
  const previous = { fetch: globalThis.fetch, window: globalThis.window };
  const events = [],
    calls = [];
  globalThis.window = {
    location: { origin: "http://127.0.0.1:5173" },
    dispatchEvent: (e) => events.push(e.type),
  };
  try {
    globalThis.fetch = async (url, options) => {
      calls.push(options?.method || "GET");
      if (String(url).endsWith("/auth/csrf"))
        return Response.json({ csrfToken: "a".repeat(64) });
      return new Response("<html>Proxy no disponible</html>", { status: 502 });
    };
    await assert.rejects(
      api("/soporte", { method: "POST", body: {} }),
      (e) =>
        e instanceof ApiError &&
        e.status === 502 &&
        e.code === "HTTP_ERROR" &&
        !e.message.includes("<html>"),
    );
    assert.deepEqual(calls, ["GET", "POST"]);
    globalThis.fetch = async () =>
      new Response("No autorizado", { status: 401 });
    await assert.rejects(api("/mi-cuenta"), { status: 401 });
    assert.deepEqual(events, ["session-ended"]);
    globalThis.fetch = async () => new Response("malformado", { status: 200 });
    await assert.rejects(api("/mi-cuenta"), {
      status: 200,
      code: "INVALID_RESPONSE",
    });
    globalThis.fetch = async () =>
      Response.json(
        { error: { code: "FORBIDDEN", message: "Permiso requerido" } },
        { status: 403 },
      );
    await assert.rejects(
      api("/mi-cuenta"),
      (error) =>
        error instanceof ApiError &&
        error.status === 403 &&
        error.code === "FORBIDDEN" &&
        error.message === "No pudimos completar la solicitud. Intentá de nuevo." &&
        !error.message.includes("Permiso requerido"),
    );
    globalThis.fetch = async () => Response.json({ csrfToken: "invalido" });
    await assert.rejects(api("/soporte", { method: "POST", body: {} }), {
      code: "CSRF",
    });
  } finally {
    globalThis.fetch = previous.fetch;
    globalThis.window = previous.window;
  }
});
