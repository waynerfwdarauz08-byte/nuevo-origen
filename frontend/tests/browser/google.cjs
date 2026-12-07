// SDK and API are fictitious. SQL/cryptographic tests are separate in backend.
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
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const out = path.resolve(__dirname, "../../../.local/google-browser");
  await fs.mkdir(out, { recursive: true });
  const report = [];
  try {
    for (const width of [360, 768, 1440]) {
      const context = await browser.newContext({
          viewport: { width, height: 1000 },
        }),
        page = await context.newPage();
      let signedIn = false,
        linked = false,
        registered = false,
        sdkLoads = 0;
      let failLogin = true;
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const user = {
          id: "1",
          nombre: "Persona ficticia",
          correo: "ficticio@example.test",
        },
        company = {
          id: "1",
          nombre: "Empresa ficticia",
          sector: "Pruebas",
          correo_contacto: "empresa@example.test",
          ubicacion_publica: "Cantón ficticio",
        };
      const session = {
        usuario: user,
        empresa: company,
        roles: ["administrador_empresa"],
        permisos: ["perfil.leer", "perfil.gestionar"],
        vence_en: new Date(Date.now() + 3600000).toISOString(),
      };
      await context.route("https://accounts.google.com/**", async (route) => {
        sdkLoads++;
        await route.fulfill({
          contentType: "application/javascript",
          body: `window.google={accounts:{id:{initialize(options){this.options=options;},renderButton(target,options){if(options.text!=='signin_with'||options.theme!=='outline')throw Error('Opciones incorrectas');const b=document.createElement('button');b.textContent='Iniciar sesión con Google (prueba)';b.style.cssText='background:white;color:#1f1f1f;border:1px solid #747775;border-radius:4px;min-height:44px;width:'+options.width+'px';b.onclick=()=>this.options.callback({credential:'credencial-ficticia-solo-pruebas'});target.appendChild(b);}}}};`,
        });
      });
      await context.route("**/api/**", async (route) => {
        const u = new URL(route.request().url()),
          body = route.request().postDataJSON();
        let data = {};
        if (u.pathname === "/api/auth/sesion") {
          if (!signedIn)
            return route.fulfill({
              status: 401,
              json: {
                error: { code: "SESSION_REQUIRED", message: "Iniciá sesión." },
              },
            });
          data = session;
        } else if (u.pathname === "/api/auth/google/config")
          data = { habilitado: true };
        else if (u.pathname === "/api/auth/csrf")
          data = { csrfToken: "a".repeat(64) };
        else if (u.pathname.endsWith("/google/desafio"))
          data = {
            nonce: "a".repeat(64),
            client_id: "123-fixture.apps.googleusercontent.com",
          };
        else if (u.pathname === "/api/auth/google/login") {
          if (failLogin) { failLogin = false; return route.fulfill({ status: 503, json: { error: { code: "GOOGLE_TEMPORARY", message: "No pudimos conectar con Google. Volvé a intentarlo." } } }); }
          if (!registered)
            data = {
              registro_requerido: true,
              perfil: { nombre: user.nombre, correo: user.correo },
            };
          else {
            signedIn = true;
            data = session;
          }
        } else if (u.pathname === "/api/auth/google/registro") {
          assert.equal(body.usuario.correo, user.correo);
          assert.equal(body.comunicaciones_opcionales, false);
          assert.equal(body.aceptaciones.length, 2);
          assert.ok(!("roles" in body));
          assert.ok(!("empresa_id" in body));
          registered = true;
          linked = true;
          signedIn = true;
          data = session;
        } else if (u.pathname === "/api/mi-cuenta/google") {
          if (route.request().method() === "DELETE") linked = false;
          else if (route.request().method() === "POST") {
            assert.equal(body.password, "PruebaFicticia_123");
            linked = true;
          }
          data = { vinculada: linked };
        } else if (u.pathname === "/api/mi-cuenta")
          data = { ...user, aceptaciones: [] };
        else if (u.pathname === "/api/mi-empresa") data = company;
        else if (u.pathname === "/api/politicas")
          data = {
            politicas: ["terminos", "privacidad"].map((tipo) => ({
              tipo,
              version: "ficticia-1",
              estado: "borrador",
            })),
          };
        else if (u.pathname === "/api/notificaciones")
          data = { avisos: [], no_leidas: 0, total: 0, paginas: 1 };
        else if (u.pathname.startsWith("/api/catalogo/"))
          return route.fulfill({
            status: 404,
            json: {
              error: {
                code: "NOT_FOUND",
                message: "Material ficticio no disponible.",
              },
            },
          });
        await route.fulfill({ json: data });
      });
      await page.goto(front + "/acceso");
      await page
        .getByRole("button", { name: "Iniciar sesión con Google (prueba)" })
        .waitFor();
      assert.equal(sdkLoads, 1);
      assert.equal(await page.locator(".google-access button").count(), 1);
      await page.screenshot({
        path: path.join(out, "acceso-google-" + width + ".png"),
        fullPage: true,
      });
      const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      await page.getByRole("button", { name: "Iniciar sesión con Google (prueba)" }).click();
      await page.getByRole("alert").waitFor();
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), background);
      await page.getByRole("button", { name: "Reintentar Google" }).click();
      await page.getByRole("button", { name: "Iniciar sesión con Google (prueba)" }).click();
      await page
        .getByRole("heading", { name: "Registrá tu empresa", exact: true })
        .waitFor();
      assert.equal(
        await page.locator('input[name="correo"]').inputValue(),
        user.correo,
      );
      assert.equal(
        await page.locator('input[name="correo"]').getAttribute("readonly"),
        "",
      );
      await page.locator('input[name="empresa"]').fill(company.nombre);
      await page.locator('input[name="sector"]').fill(company.sector);
      await page
        .locator('input[name="correo_contacto"]')
        .fill(company.correo_contacto);
      await page
        .locator('input[name="ubicacion_publica"]')
        .fill(company.ubicacion_publica);
      await page.locator('input[name="password"]').fill("PruebaFicticia_123");
      await page.locator('input[name="terminos"]').check();
      await page.locator('input[name="privacidad"]').check();
      assert.equal(
        await page.locator('input[name="comunicaciones"]').isChecked(),
        false,
      );
      await page
        .getByRole("button", { name: "Registrar mi empresa", exact: true })
        .click();
      await page
        .getByText("Tu cuenta de Google está vinculada.", { exact: true })
        .waitFor();
      await page
        .getByLabel("Contraseña actual", { exact: true })
        .fill("PruebaFicticia_123");
      await page
        .getByLabel(
          "Confirmo que quiero desvincular Google y cerrar mis otras sesiones.",
        )
        .check();
      await page
        .getByRole("button", { name: "Desvincular Google", exact: true })
        .click();
      await page
        .getByText(
          "Vinculá la cuenta de Google que usa tu mismo correo de acceso.",
          { exact: true },
        )
        .waitFor();
      await page
        .getByLabel("Contraseña actual", { exact: true })
        .fill("PruebaFicticia_123");
      await page
        .getByRole("button", { name: "Iniciar sesión con Google (prueba)" })
        .click();
      await page
        .getByText("Google vinculado. Ya podés usarlo para iniciar sesión.", {
          exact: true,
        })
        .waitFor();
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      assert.equal(
        await page.evaluate(() =>
          Object.values(localStorage).some((v) =>
            /credencial-ficticia|PruebaFicticia/.test(v),
          ),
        ),
        false,
      );
      await page.screenshot({
        path: path.join(out, "perfil-google-" + width + ".png"),
        fullPage: true,
      });
      signedIn = false;
      await page.goto(
        front +
          "/acceso?volver=" +
          encodeURIComponent("/materiales/42?solicitar=1"),
      );
      await page
        .getByRole("button", { name: "Iniciar sesión con Google (prueba)" })
        .click();
      await page.waitForURL("**/materiales/42?solicitar=1");
      assert.deepEqual(errors, []);
      report.push({
        width,
        registro: true,
        vinculacion: true,
        desvinculacion: true,
        retorno: true,
        boton_unico_al_entrar: true,
        secretos_en_localStorage: false,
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
