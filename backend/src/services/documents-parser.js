const path = require("node:path");
const { fork } = require("node:child_process");
const { IdentityError } = require("./identity.service");
function extract(buffer, extension) {
  return new Promise((resolve, reject) => {
    const worker = fork(
      path.join(__dirname, "documents-parser.worker.js"),
      [],
      {
        execArgv: ["--max-old-space-size=256"],
        stdio: ["ignore", "ignore", "ignore", "ipc"],
        serialization: "advanced",
        windowsHide: true,
      },
    );
    let settled = false;
    const finish = (error, data) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.kill();
      if (error)
        reject(
          new IdentityError(
            422,
            "DOCUMENT_INVALID",
            "No se pudo extraer el documento: usá PDF con texto (hasta 50 páginas), DOCX o TXT UTF-8, entre 20 y 80000 caracteres.",
          ),
        );
      else resolve(data.pages);
    };
    const timer = setTimeout(() => finish(true), 15000);
    worker.once("message", (data) => finish(data.error, data));
    worker.once("error", () => finish(true));
    worker.once("exit", () => {
      if (!settled) finish(true);
    });
    worker.send({ buffer, extension });
  });
}
function chunks(pages) {
  const result = [];
  for (const page of pages) {
    const text = page.texto.replace(/\r\n/g, "\n").trim();
    for (let start = 0; start < text.length; start += 850) {
      const piece = text.slice(start, start + 1000).trim();
      if (piece)
        result.push({
          pagina: page.pagina,
          seccion: page.pagina
            ? `Página ${page.pagina}`
            : `Fragmento ${result.length + 1}`,
          texto: piece,
        });
      if (start + 1000 >= text.length) break;
    }
  }
  return result;
}
module.exports = { extract, chunks };
