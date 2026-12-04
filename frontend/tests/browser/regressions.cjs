// Optional browser suite. Fictitious API fixtures; SQL authorization is tested in backend.
const path = require("node:path"),
  fs = require("node:fs/promises"),
  assert = require("node:assert/strict");
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    path.resolve(
      __dirname,
      "../../../.local/visual-tools/node_modules/playwright",
    ),
);
const front = process.env.TEST_FRONTEND_URL || "http://127.0.0.1:5174";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(front))
  throw Error("Solo frontend local de pruebas.");
async function main() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const out = path.resolve(__dirname, "../../../.local/browser-regressions");
  await fs.mkdir(out, { recursive: true });
  const report = [];
  try {
    for (const width of [360, 768, 1440]) {
      const context = await browser.newContext({
          viewport: { width, height: 1000 },
        }),
        page = await context.newPage();
      const errors = [],
        scopes = [];
      page.on("pageerror", (e) => errors.push(e.message));
      let release, started, completed;
      const gate = new Promise((r) => (release = r)),
        began = new Promise((r) => (started = r)),
        finished = new Promise((r) => (completed = r));
      const session = {
        usuario: {
          id: "1",
          nombre: "Persona ficticia",
          correo: "fixture@example.test",
        },
        empresa: { id: "1", nombre: "Empresa ficticia" },
        roles: ["administrador_empresa"],
        permisos: [
          "perfil.leer",
          "perfil.gestionar",
          "equipo.gestionar",
          "materiales.leer",
          "materiales.gestionar",
          "acuerdos.gestionar",
          "documentos.gestionar_acceso",
        ],
      };
      const row = (id) => ({
        id,
        empresa_id: "1",
        asunto: "Caso ficticio " + id,
        categoria: "otro",
        estado: "abierto",
        creada_en: new Date().toISOString(),
        descripcion: "Descripción ficticia " + id,
        respuestas: [],
        anterior: id === "101" ? "100" : null,
      });
      let historyFailures = 0;
      const events = Array.from({ length: 206 }, (_, index) => ({
        id: String(index + 1),
        actor_id: "1",
        estado_anterior: "enviada",
        estado_nuevo: "enviada",
        motivo: `Evento ficticio ${index + 1}`,
        fecha: new Date().toISOString(),
      }));
      await context.route("**/api/**", async (route) => {
        const u = new URL(route.request().url());
        let data = {};
        if (u.pathname === "/api/auth/sesion") data = session;
        else if (u.pathname === "/api/notificaciones")
          data = {
            avisos: [
              {
                id: "1",
                tipo: "soporte_respuesta",
                ruta: "/mi-espacio/soporte?caso=101",
                estado: "pendiente",
                creada_en: new Date().toISOString(),
              },
            ],
            no_leidas: 1,
            total: 1,
            pagina: 1,
            paginas: 1,
          };
        else if (u.pathname === "/api/solicitudes/901")
          data = {
            id: "901",
            titulo: "Solicitud ficticia",
            estado: "cancelada",
            version: 1,
            solicitante: { id: "1", nombre: "Empresa ficticia" },
            propuesta: {
              condiciones: "Condiciones ficticias",
              modalidad: "donacion",
              fecha_prevista: null,
              lineas: [],
            },
            historial: events.slice(0, 50),
            historial_siguiente: "50",
          };
        else if (u.pathname === "/api/solicitudes/901/historial") {
          if (!historyFailures++)
            return route.fulfill({
              status: 503,
              json: { message: "No pudimos cargar el historial." },
            });
          const after = Number(u.searchParams.get("despues") || 0),
            rows = events.slice(after, after + 50);
          data = {
            historial: rows,
            siguiente: after + 50 < events.length ? rows.at(-1).id : null,
          };
        } else if (u.pathname === "/api/soporte")
          data = { casos: [row("101"), row("102")], total: 2, paginas: 1 };
        else if (
          u.pathname === "/api/soporte/101" &&
          u.searchParams.has("antes")
        ) {
          started();
          await gate;
          try {
            await route.fulfill({
              json: {
                ...row("101"),
                anterior: null,
                respuestas: [
                  {
                    id: "99",
                    origen: "empresa",
                    texto: "Texto antiguo del caso 101",
                    creada_en: new Date().toISOString(),
                  },
                ],
              },
            });
          } catch {
            /* Expected if navigation aborted this request. */
          }
          completed();
          return;
        } else if (u.pathname.startsWith("/api/soporte/"))
          data = row(u.pathname.split("/").pop());
        else if (u.pathname === "/api/documentos") {
          scopes.push(u.searchParams.get("ambito"));
          data = {
            documentos: [],
            anterior: null,
            puede_cargar: true,
            puede_aprobar: true,
            embeddings: { disponible: true },
          };
        } else if (u.pathname === "/api/audit-no-json")
          return route.fulfill({
            status: 502,
            contentType: "text/html",
            body: "<html>Servicio no disponible</html>",
          });
        await route.fulfill({ json: data });
      });
      await page.goto(front + "/mi-espacio/soporte?caso=101");
      await page
        .getByRole("heading", { name: "Caso ficticio 101", exact: true })
        .waitFor();
      await page
        .getByRole("button", { name: "Ver respuestas anteriores" })
        .click();
      await began;
      await page
        .getByRole("link", { name: "Caso ficticio 102", exact: true })
        .click();
      await page
        .getByRole("heading", { name: "Caso ficticio 102", exact: true })
        .waitFor();
      release();
      await finished;
      await page.waitForFunction(
        () =>
          !document
            .querySelector("button[disabled]")
            ?.textContent.includes("Ver respuestas anteriores"),
      );
      assert.equal(new URL(page.url()).searchParams.get("caso"), "102");
      assert.equal(
        await page
          .getByText("Texto antiguo del caso 101", { exact: true })
          .count(),
        0,
      );
      assert.equal(
        await page
          .getByRole("heading", { name: "Caso ficticio 102", exact: true })
          .count(),
        1,
      );
      await page.goto(front + "/mi-espacio/solicitudes/901");
      await page.locator(".request-history .team-card").last().waitFor();
      assert.equal(
        await page.locator(".request-history .team-card").count(),
        50,
      );
      await page
        .getByRole("button", { name: "Cargar más", exact: true })
        .click();
      await page.getByRole("alert").waitFor();
      assert.equal(
        await page.locator(".request-history .team-card").count(),
        50,
      );
      for (const total of [100, 150, 200, 206]) {
        await page
          .getByRole("button", { name: "Cargar más", exact: true })
          .click();
        await page.waitForFunction(
          (n) =>
            document.querySelectorAll(".request-history .team-card").length ===
            n,
          total,
        );
      }
      assert.equal(
        await page
          .getByRole("button", { name: "Cargar más", exact: true })
          .count(),
        0,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      await page.screenshot({
        path: path.join(out, "request-history-" + width + ".png"),
        fullPage: true,
        animations: "disabled",
      });
      await page
        .getByRole("button", { name: "Preferencias de accesibilidad" })
        .click();
      await page
        .getByLabel("Idioma de la interfaz", { exact: true })
        .selectOption("en");
      await page.keyboard.press("Escape");
      const bell = page.getByRole("button", {
        name: "Notifications, 1 unread",
        exact: true,
      });
      await bell.focus();
      await page.keyboard.press("Enter");
      await page
        .getByRole("heading", { name: "Support reply", exact: true })
        .waitFor();
      await page.keyboard.press("Escape");
      assert.equal(
        await bell.evaluate((e) => e === document.activeElement),
        true,
      );
      await page.goto(front + "/mi-espacio/documentos");
      await page
        .getByRole("button", { name: "My company documents", exact: true })
        .waitFor();
      await page.getByText("Upload a new version", { exact: true }).waitFor();
      const platform = page.getByRole("button", {
        name: "Nuevo Origen documentation",
        exact: true,
      });
      await platform.focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () => !document.body.textContent.includes("Loading documents"),
      );
      assert.equal(
        await page.getByText("Upload a new version", { exact: true }).count(),
        0,
      );
      assert.ok(scopes.includes("empresa") && scopes.includes("plataforma"));
      assert.equal(await platform.getAttribute("aria-pressed"), "true");
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      const error = await page.evaluate(async () => {
        const { api } = await import("/src/services/identity.js");
        try {
          await api("/audit-no-json");
        } catch (e) {
          return {
            status: e.status,
            code: e.code,
            leaksHtml: e.message.includes("<html>"),
          };
        }
      });
      assert.deepEqual(error, {
        status: 502,
        code: "HTTP_ERROR",
        leaksHtml: false,
      });
      await page.screenshot({
        path: path.join(out, "document-scopes-" + width + ".png"),
        fullPage: true,
        animations: "disabled",
      });
      assert.deepEqual(errors, []);
      await page.goto(front);
      await page.locator(".home-intro__image img").waitFor();
      await page.evaluate(async () => {
        for (const img of document.images) img.loading = "eager";
        await Promise.all([...document.images].map((img) => img.decode()));
        await document.fonts.ready;
      });
      assert.equal(
        await page.evaluate(() =>
          [...document.images].some((img) => !img.naturalWidth),
        ),
        false,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      await page.screenshot({
        path: path.join(out, "home-" + width + ".png"),
        fullPage: true,
        animations: "disabled",
      });
      report.push({
        width,
        historial_aislado: true,
        solicitud_206_eventos_y_reintento: true,
        ingles: true,
        teclado: true,
        ambitos: true,
        api_502: true,
        imagenes_inicio: true,
        overflow: false,
      });
      await context.close();
    }
    await fs.writeFile(
      path.join(out, "report.json"),
      JSON.stringify(report, null, 2),
    );
    console.log(JSON.stringify(report));
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
