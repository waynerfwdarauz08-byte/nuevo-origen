// API fixtures only; real SQL and mail transport boundaries are tested separately.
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
  throw Error("Solo frontend local.");
async function main() {
  const browser = await chromium.launch({ channel: "msedge", headless: true }),
    out = path.resolve(__dirname, "../../../.local/recovery-controls-browser"),
    report = [];
  await fs.mkdir(out, { recursive: true });
  try {
    for (const width of [360, 768, 1440])
      for (const theme of ["light", "dark"]) {
        const context = await browser.newContext({
            viewport: { width, height: 1000 },
          }),
          page = await context.newPage();
        let mail = false,
          resets = 0,
          expired = true;
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await context.route("**/api/**", async (route) => {
          const u = new URL(route.request().url());
          let data = {};
          if (u.pathname === "/api/auth/sesion")
            return route.fulfill({
              status: 401,
              json: {
                error: { code: "SESSION_REQUIRED", message: "Iniciá sesión." },
              },
            });
          if (u.pathname === "/api/auth/csrf")
            data = { csrfToken: "a".repeat(64) };
          else if (u.pathname === "/api/auth/google/config")
            data = { habilitado: false };
          else if (u.pathname === "/api/auth/recuperacion/config")
            data = {
              correo_disponible: mail,
              google_disponible: true,
              ayuda_administrativa: true,
            };
          else if (u.pathname === "/api/auth/recuperacion")
            data = {
              correo_disponible: true,
              correo_enviado: false,
              aviso:
                "Recibimos tu solicitud. Si el correo corresponde a una cuenta activa, recibirás un enlace para elegir una nueva contraseña.",
            };
          else if (u.pathname === "/api/auth/restablecer") {
            resets++;
            if (expired) {
              expired = false;
              return route.fulfill({
                status: 410,
                json: {
                  error: {
                    code: "ACCOUNT_OPERATION",
                    message:
                      "El enlace no es válido, venció o ya no está disponible.",
                  },
                },
              });
            }
            data = {
              restablecida: true,
              sesiones_revocadas: true,
              correo_enviado: false,
            };
          }
          await route.fulfill({ json: data });
        });
        await page.goto(front + "/recuperacion");
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value;
        }, theme);
        await page
          .getByRole("heading", { name: "Otras formas de volver" })
          .waitFor();
        assert.equal(
          await page
            .getByRole("button", { name: "Solicitar enlace de recuperación" })
            .count(),
          0,
        );
        await page
          .getByRole("link", { name: "Entrar con mi cuenta de Google" })
          .waitFor();
        await page.screenshot({
          path: path.join(out, `sin-correo-${width}-${theme}.png`),
          fullPage: true,
        });
        mail = true;
        await page.reload();
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value;
        }, theme);
        await page
          .getByLabel("Correo de la cuenta")
          .fill("ficticio@example.test");
        await page
          .getByRole("button", { name: "Solicitar enlace de recuperación" })
          .click();
        await page
          .getByRole("status")
          .filter({ hasText: "Recibimos tu solicitud" })
          .waitFor();
        await page.goto(front + "/restablecer#token=" + "a".repeat(64));
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value;
        }, theme);
        await page
          .getByLabel("Nueva contraseña", { exact: true })
          .fill("PrimeraClave_123");
        assert.equal(await page.evaluate(() => location.hash), "");
        const toggles = page.getByRole("button", {
          name: "Mostrar contraseña",
          exact: true,
        });
        await toggles.first().click();
        assert.equal(
          await page
            .getByLabel("Nueva contraseña", { exact: true })
            .getAttribute("type"),
          "text",
        );
        await page
          .getByRole("button", { name: "Ocultar contraseña", exact: true })
          .click();
        await page
          .getByLabel("Repetir contraseña", { exact: true })
          .fill("DistintaClave_123");
        await page
          .getByRole("button", { name: "Guardar nueva contraseña" })
          .click();
        assert.equal(resets, 0);
        await page
          .getByLabel("Nueva contraseña", { exact: true })
          .fill("DistintaClave_123");
        await page
          .getByRole("button", { name: "Guardar nueva contraseña" })
          .click();
        await page.getByRole("alert").waitFor();
        assert.equal(resets, 1);
        await page
          .getByRole("link", { name: "Solicitar otro enlace" })
          .waitFor();
        await page.screenshot({
          path: path.join(out, `restablecer-${width}-${theme}.png`),
          fullPage: true,
        });
        await page
          .getByRole("button", { name: "Guardar nueva contraseña" })
          .click();
        await page
          .getByText(
            "Contraseña actualizada. Todas las sesiones anteriores fueron revocadas.",
            { exact: false },
          )
          .waitFor();
        assert.equal(resets, 2);
        // Isolated style fixtures exercise all shared variants within workspace.
        await page.evaluate(() => {
          const section = document.createElement("section");
          section.id = "control-fixtures";
          section.className = "workspace";
          section.style.cssText = "display:block;padding:16px";
          for (const name of [
            "button",
            "button secondary",
            "button button--outline",
            "button danger",
            "text-button",
            "",
          ]) {
            const b = document.createElement("button");
            if (name) b.className = name;
            b.textContent = name || "sin clase";
            section.appendChild(b);
          }
          document.querySelector("main").appendChild(section);
        });
        for (const button of await page
          .locator("#control-fixtures button")
          .all()) {
          assert.equal(
            await button.evaluate(
              (el) =>
                !el.matches(".secondary, .button--outline") ||
                getComputedStyle(el).backgroundColor === "rgba(0, 0, 0, 0)",
            ),
            true,
          );
          await button.hover();
          await page.waitForTimeout(200);
          const contrast = await button.evaluate((element) => {
            const style = getComputedStyle(element);
            function color(v) {
              return (v.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
            }
            function luminance(rgb) {
              const a = rgb.map((n) => {
                n /= 255;
                return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
            }
            let ancestor = element,
              background;
            do {
              background = getComputedStyle(ancestor).backgroundColor;
              ancestor = ancestor.parentElement;
            } while (
              ancestor &&
              (background === "transparent" ||
                background === "rgba(0, 0, 0, 0)")
            );
            const a = luminance(color(style.color)),
              b = luminance(color(background));
            return {
              ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
              height: element.getBoundingClientRect().height,
            };
          });
          assert.ok(
            contrast.ratio >= 4.5,
            `${width}/${theme}: contraste ${contrast.ratio}`,
          );
          assert.ok(contrast.height >= 44);
          await button.focus();
          await page.keyboard.press("Tab");
          await page.keyboard.press("Shift+Tab");
          assert.equal(
            await button.evaluate(
              (el) =>
                el === document.activeElement &&
                getComputedStyle(el).outlineStyle !== "none",
            ),
            true,
          );
        }
        await page.evaluate(() =>
          document.getElementById("control-fixtures").remove(),
        );
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          ),
          false,
        );
        assert.equal(
          await page.evaluate(() =>
            JSON.stringify(localStorage).includes("DistintaClave_123"),
          ),
          false,
        );
        assert.deepEqual(errors, []);
        report.push({
          width,
          theme,
          recuperacion: true,
          mostrar_ocultar: true,
          errores: true,
          contraste_hover_45: true,
          foco: true,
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
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
