const { test } = require("node:test");
const assert = require("node:assert/strict");
const { extract, chunks } = require("../src/services/documents-parser");
test("PDF y DOCX ficticios se extraen sin ejecutar contenido externo", async () => {
  const fs = require("node:fs/promises"),
    path = require("node:path");
  for (const extension of ["pdf", "docx"]) {
    const pages = await extract(
      await fs.readFile(
        path.join(__dirname, "fixtures/rag-ficticio." + extension),
      ),
      extension,
    );
    assert.ok(pages[0].texto.includes("GUIA FICTICIA DE PRUEBA"));
    assert.equal(pages[0].pagina, extension === "pdf" ? 1 : null);
  }
});
test("Extracción aislada: TXT UTF-8, límites, PDF falso y DOCX inválido", async () => {
  const text =
    "Documento ficticio de recepción. Revisar ambas confirmaciones antes de sumar cantidades.";
  const pages = await extract(Buffer.from(text), "txt");
  assert.equal(pages[0].texto, text);
  assert.equal(pages[0].pagina, null);
  for (const [buffer, ext] of [
    [Buffer.from([0xff, 0xff]), "txt"],
    [Buffer.from("sin texto"), "txt"],
    [Buffer.from("x".repeat(80001)), "txt"],
    [Buffer.from(text), "pdf"],
    [Buffer.from(text), "docx"],
  ])
    await assert.rejects(extract(buffer, ext), { code: "DOCUMENT_INVALID" });
});
test("Fragmentos conservan página y solapamiento sin perder extremos", () => {
  const text = "Inicio " + "material ".repeat(350) + " Final";
  const parts = chunks([{ pagina: 3, texto: text }]);
  assert.ok(parts.length > 1);
  assert.ok(parts.every((p) => p.texto.length <= 1000 && p.pagina === 3));
  assert.ok(parts[0].texto.startsWith("Inicio"));
  assert.ok(parts.at(-1).texto.endsWith("Final"));
  assert.ok(parts[0].texto.includes(parts[1].texto.slice(0, 100)));
});
