const yauzl = require("yauzl");
async function safeZip(buffer) {
  await new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true, validateEntrySizes: true },
      (err, zip) => {
        if (err) return reject(err);
        let count = 0,
          total = 0,
          document = false;
        const stop = () => {
          zip.close();
          reject(new Error("DOCX_LIMIT"));
        };
        zip.on("error", reject);
        zip.on("entry", (entry) => {
          total += entry.uncompressedSize;
          if (
            ++count > 1000 ||
            total > 32 * 1024 * 1024 ||
            entry.uncompressedSize > 16 * 1024 * 1024 ||
            entry.isEncrypted() ||
            /vbaProject/i.test(entry.fileName)
          )
            return stop();
          if (entry.fileName === "word/document.xml") document = true;
          zip.readEntry();
        });
        zip.on("end", () =>
          document ? resolve() : reject(new Error("DOCX_INVALID")),
        );
        zip.readEntry();
      },
    );
  });
}
async function main(workerData) {
  const buffer = Buffer.from(workerData.buffer);
  let pages;
  if (workerData.extension === "pdf") {
    if (!buffer.subarray(0, 5).equals(Buffer.from("%PDF-")))
      throw new Error("PDF_INVALID");
    const { PDFParse } = require("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      if (result.total > 50) throw new Error("PDF_LIMIT");
      pages = result.pages.map((p) => ({ pagina: p.num, texto: p.text }));
    } finally {
      await parser.destroy();
    }
  } else if (workerData.extension === "docx") {
    await safeZip(buffer);
    const result = await require("mammoth").extractRawText(
      { buffer },
      { externalFileAccess: false },
    );
    pages = [{ pagina: null, texto: result.value }];
  } else {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    if (text.includes("\0")) throw new Error("TEXT_INVALID");
    pages = [{ pagina: null, texto: text }];
  }
  const length = pages.reduce((n, p) => n + p.texto.length, 0);
  if (length < 20 || length > 80000) throw new Error("TEXT_LIMIT");
  process.send({ pages });
}
process.once("message", (data) =>
  main(data)
    .catch(() => process.send({ error: true }))
    .finally(() => process.disconnect()),
);
