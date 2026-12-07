const fs = require("node:fs/promises"),
  path = require("node:path"),
  http = require("node:http"),
  readline = require("node:readline"),
  { Writable } = require("node:stream"),
  { randomBytes, timingSafeEqual } = require("node:crypto"),
  dotenv = require("dotenv");
const { OAuth2Client } = require("google-auth-library"),
  { updateEnv } = require("./configure-groq");
async function run() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error("TTY");
  const file = path.resolve(__dirname, "../.env"),
    before = await fs.readFile(file, "utf8"),
    old = dotenv.parse(before);
  let hidden = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const terminal = readline.createInterface({
    input: process.stdin,
    output,
    terminal: true,
    historySize: 0,
  });
  const ask = (label, secret = false) =>
    new Promise((resolve) => {
      if (secret) {
        process.stdout.write(label);
        hidden = true;
      }
      terminal.question(secret ? "" : label, (v) => {
        hidden = false;
        if (secret) process.stdout.write("\n");
        resolve(secret ? v : v.trim());
      });
    });
  let server;
  try {
    console.log(
      "Autorización local para enviar por Gmail API; no permite leer mensajes. No se enviará correo durante la configuración.",
    );
    const clientId = await ask("ID de cliente OAuth web para el remitente: "),
      clientSecret = await ask(
        "Secreto de ese cliente (oculto; no contraseña Gmail): ",
        true,
      ),
      from = (await ask("Gmail remitente que vas a autorizar: ")).toLowerCase();
    if (
      !/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(clientId) ||
      !clientSecret ||
      !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(from)
    )
      throw Error("INPUT");
    terminal.close();
    const redirectUri = "http://127.0.0.1:8765/oauth/gmail",
      client = new OAuth2Client({
        clientId,
        clientSecret,
        redirectUri,
        transporterOptions: { timeout: 10000 },
      });
    const state = randomBytes(32).toString("hex"),
      verifier = await client.generateCodeVerifierAsync();
    const code = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        server?.close();
        reject(Error("TIMEOUT"));
      }, 300000);
      server = http.createServer((req, res) => {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Referrer-Policy", "no-referrer");
        const url = new URL(req.url, redirectUri),
          supplied = Buffer.from(url.searchParams.get("state") || ""),
          expected = Buffer.from(state);
        if (
          req.headers.host !== "127.0.0.1:8765" ||
          req.method !== "GET" ||
          url.origin !== "http://127.0.0.1:8765" ||
          url.pathname !== "/oauth/gmail" ||
          supplied.length !== expected.length ||
          !timingSafeEqual(supplied, expected)
        ) {
          res.writeHead(400);
          res.end("Solicitud no válida.");
          return;
        }
        const value = url.searchParams.get("code");
        if (!value || value.length > 4000 || url.searchParams.has("error")) {
          res.writeHead(400);
          res.end("No se autorizó el envío.");
          clearTimeout(timer);
          server.close();
          reject(Error("DENIED"));
          return;
        }
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader(
          "Content-Security-Policy",
          "default-src 'none'; script-src 'nonce-" + state + "'",
        );
        res.end(
          "<!doctype html><meta charset=utf-8><title>Nuevo Origen</title><p>Autorización recibida. Cerrá esta ventana y revisá tu terminal.</p><script nonce='" +
            state +
            "'>history.replaceState(null,'','/done')</script>",
        );
        clearTimeout(timer);
        server.close();
        resolve(value);
      });
      server.once("error", (e) => {
        clearTimeout(timer);
        reject(e);
      });
      server.listen(8765, "127.0.0.1", () => {
        console.log(
          "Registrar antes este callback en el cliente Google: " + redirectUri,
        );
        console.log(
          "Abrí esta dirección en tu navegador y autorizá únicamente tu cuenta remitente:\n" +
            client.generateAuthUrl({
              access_type: "offline",
              prompt: "consent",
              scope: ["https://www.googleapis.com/auth/gmail.send"],
              state,
              code_challenge: verifier.codeChallenge,
              code_challenge_method: "S256",
              include_granted_scopes: false,
            }),
        );
      });
    });
    const { tokens } = await client.getToken({
      code,
      codeVerifier: verifier.codeVerifier,
    });
    const scopes = tokens.scope?.split(" ").filter(Boolean) || [];
    if (
      !tokens.refresh_token ||
      scopes.length !== 1 ||
      scopes[0] !== "https://www.googleapis.com/auth/gmail.send"
    )
      throw Error("SCOPE");
    if ((await fs.readFile(file, "utf8")) !== before) throw Error("CHANGED");
    await fs.writeFile(
      file,
      updateEnv(before, {
        MAIL_ENABLED: "true",
        MAIL_TRANSPORT: "gmail_api",
        SMTP_FROM: from,
        GMAIL_CLIENT_ID: clientId,
        GMAIL_CLIENT_SECRET: clientSecret,
        GMAIL_REFRESH_TOKEN: tokens.refresh_token,
        MAIL_OUTBOX_KEY:
          old.MAIL_OUTBOX_KEY || randomBytes(32).toString("base64"),
      }),
      { mode: 0o600 },
    );
    console.log(
      "Gmail API guardado localmente sin mostrar claves. Reiniciá backend y ejecutá npm run mail:check. Falta verificar entrega real y el estado productivo del consentimiento Google; este comando no lo modifica ni acredita.",
    );
  } finally {
    hidden = false;
    terminal.close();
    if (server?.listening) server.close();
  }
}
if (require.main === module)
  run().catch(() => {
    console.error(
      "No se completó Gmail API. Revisá callback, permisos de envío y disponibilidad del puerto local; no compartas claves ni enlaces de autorización.",
    );
    process.exitCode = 1;
  });
