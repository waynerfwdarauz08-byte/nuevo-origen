process.env.NODE_ENV = "test";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs/promises"),
  { randomUUID, randomBytes } = require("node:crypto");
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    path.resolve(
      __dirname,
      "../../../.local/visual-tools/node_modules/playwright",
    ),
);
const m = require("../../../backend/src/models");
const front = process.env.TEST_FRONTEND_URL || "http://127.0.0.1:5174";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(front))
  throw Error("Solo frontend local de pruebas.");
async function main() {
  assert.equal(m.sequelize.config.database, "nuevo_origen_test");
  const security = {
    ...require("../../../backend/src/config/security").readSecurity({
      JWT_SECRET: randomBytes(48).toString("hex"),
      APP_ORIGINS: front,
    }),
    registerLimit: 100,
  };
  const app = require("../../../backend/src/app").createApp({
    models: m,
    database: m.sequelize,
    security,
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = "http://127.0.0.1:" + server.address().port,
    out = path.resolve(__dirname, "../../../.local/announcements-browser");
  let browser, announcement;
  try {
    await fs.mkdir(out, { recursive: true });
    browser = await chromium.launch({ channel: "msedge", headless: true });
    const tag = randomUUID(),
      password = "Avisos_Ficticios_12345";
    const policies = (
      await (await fetch(base + "/api/politicas")).json()
    ).politicas.map((p) => ({
      tipo: p.tipo,
      version: p.version,
      aceptada: true,
    }));
    async function post(ctx, url, data) {
      const token = (
        await (await ctx.request.get(base + "/api/auth/csrf")).json()
      ).csrfToken;
      const r = await ctx.request.post(base + "/api" + url, {
        headers: { Origin: front, "X-CSRF-Token": token },
        data,
      });
      assert.ok(r.ok(), "HTTP " + r.status());
      return r.json();
    }
    async function company(label) {
      const context = await browser.newContext(),
        correo = "aviso-ui-" + label + tag + "@example.test";
      const user = await post(context, "/auth/registro", {
        empresa: {
          nombre: "Empresa ficticia de avisos " + label,
          sector: "Pruebas",
          correo_contacto: correo,
          ubicacion_publica: "Cantón ficticio",
        },
        usuario: { nombre: "Persona ficticia", correo, password },
        aceptaciones: policies,
        comunicaciones_opcionales: false,
      });
      return { context, user };
    }
    const a = await company("A"),
      b = await company("B"),
      user = await m.Usuario.unscoped().findByPk(a.user.usuario.id);
    const admin = await m.Usuario.create({
      empresa_id: null,
      nombre: "Administración ficticia",
      correo: "aviso-ui-admin-" + tag + "@example.test",
      password_hash: user.password_hash,
      estado: "activo",
    });
    const role = await m.Rol.findOne({
      where: { codigo: "administrador_plataforma" },
    });
    await m.UsuarioRol.create({
      usuario_id: admin.id,
      rol_id: role.id,
      asignado_por: admin.id,
      asignado_en: new Date(),
    });
    const adminContext = await browser.newContext();
    await post(adminContext, "/auth/login", { correo: admin.correo, password });
    for (const ctx of [a.context, b.context, adminContext])
      await ctx.route("**/api/**", async (route) => {
        const u = new URL(route.request().url()),
          r = await route.fetch({ url: base + u.pathname + u.search });
        await route.fulfill({ response: r });
      });
    const page = await adminContext.newPage(),
      recipient = await a.context.newPage(),
      other = await b.context.newPage();
    const errors = [];
    for (const p of [page, recipient, other])
      p.on("pageerror", (e) => errors.push(e.message));
    const title = "Cambio visual ficticio para prueba",
      message =
        "El día de prueba actualizaremos los estilos.\nEste aviso es ficticio y no modifica datos empresariales.";
    await page.goto(front + "/mi-espacio/avisos-plataforma");
    await page.getByLabel("Título del aviso", { exact: true }).fill(title);
    await page.getByLabel("Mensaje del aviso", { exact: true }).fill(message);
    const response = page.waitForResponse(
      (r) =>
        new URL(r.url()).pathname === "/api/administracion/avisos" &&
        r.request().method() === "POST",
    );
    await page
      .getByRole("button", { name: "Guardar borrador", exact: true })
      .click();
    announcement = (await (await response).json()).id;
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    const report = [];
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page
        .getByRole("button", { name: "Revisar y publicar", exact: true })
        .first()
        .click();
      const preview = page.getByRole("dialog", {
        name: "Vista previa del aviso",
        exact: true,
      });
      await preview.waitFor();
      assert.equal(
        await preview
          .getByRole("button", { name: "Publicar para todos", exact: true })
          .isDisabled(),
        true,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      assert.equal(
        await preview.evaluate((e) => e.scrollWidth > e.clientWidth + 1),
        false,
      );
      await page.screenshot({
        path: path.join(out, "preview-" + width + ".png"),
        fullPage: true,
        animations: "disabled",
      });
      await page.keyboard.press("Escape");
      report.push({ width, preview: true, confirmation: true });
    }
    await page
      .getByRole("button", { name: "Revisar y publicar", exact: true })
      .first()
      .click();
    await page
      .getByLabel(
        "Confirmo publicar este aviso para todas las cuentas registradas.",
        { exact: true },
      )
      .check();
    await page
      .getByRole("button", { name: "Publicar para todos", exact: true })
      .click();
    await page
      .getByText("Aviso publicado para todas las cuentas registradas.", {
        exact: true,
      })
      .waitFor();
    for (const width of [360, 768, 1440]) {
      await recipient.setViewportSize({ width, height: 1000 });
      await recipient.goto(front + "/mi-espacio/soporte");
      await recipient
        .getByRole("button", { name: /^Notificaciones, / })
        .waitFor();
      const bell = recipient.getByRole("button", { name: /^Notificaciones/ });
      await bell.focus();
      await recipient.keyboard.press("Enter");
      await recipient
        .getByRole("heading", { name: title, exact: true })
        .waitFor();
      await recipient.getByText(message, { exact: true }).waitFor();
      assert.equal(
        await recipient
          .locator('a[href="/mi-espacio/avisos-plataforma"]')
          .count(),
        0,
      );
      assert.equal(
        await recipient.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      await recipient.screenshot({
        path: path.join(out, "bell-" + width + ".png"),
        fullPage: true,
        animations: "disabled",
      });
      await recipient.keyboard.press("Escape");
      assert.equal(
        await bell.evaluate((e) => e === document.activeElement),
        true,
      );
    }
    await recipient.getByRole("button", { name: /^Notificaciones/ }).click();
    await recipient
      .getByRole("button", { name: "Marcar como leída", exact: true })
      .click();
    await recipient.getByText("Estás al día.", { exact: false }).waitFor();
    await recipient.reload();
    await recipient
      .getByRole("button", { name: "Notificaciones", exact: true })
      .waitFor();
    await other.goto(front + "/mi-espacio/soporte");
    await other.getByRole("button", { name: /^Notificaciones, / }).waitFor();
    assert.equal(await other.locator(".notification-badge").count(), 1);
    const card = page
      .locator(".announcement-card")
      .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
    await card
      .getByLabel("Motivo del retiro", { exact: true })
      .fill("Finaliza la prueba ficticia");
    await card
      .getByRole("button", { name: "Retirar aviso", exact: true })
      .click();
    await page
      .getByText("Aviso retirado de las campanitas.", { exact: true })
      .waitFor();
    await other.reload();
    await other
      .getByRole("button", { name: "Notificaciones", exact: true })
      .waitFor();
    await other
      .getByRole("button", { name: "Notificaciones", exact: true })
      .click();
    assert.equal(
      await other.getByRole("heading", { name: title, exact: true }).count(),
      0,
    );
    assert.deepEqual(errors, []);
    await fs.writeFile(
      path.join(out, "report.json"),
      JSON.stringify(
        {
          base: "nuevo_origen_test",
          datos: "ficticios",
          casos: report,
          publicado: true,
          lectura_individual: true,
          retiro: true,
          errores_js: errors.length,
        },
        null,
        2,
      ),
    );
    console.log(
      JSON.stringify({
        widths: report.map((r) => r.width),
        publicado: true,
        lectura_individual: true,
        retiro: true,
        errores_js: errors.length,
      }),
    );
  } finally {
    if (announcement)
      await m.AvisoPlataforma.update(
        { estado: "retirado", retirada_en: new Date() },
        { where: { id: announcement } },
      );
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
    await m.sequelize.close();
  }
}
main().catch((e) => {
  console.error("Verificación de avisos incompleta: " + e.message);
  process.exitCode = 1;
});
