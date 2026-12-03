const { Router } = require("express");
const multer = require("multer");
const { IdentityError } = require("../services/identity.service");
module.exports = ({ models, auth, protection, limiter }) => {
  const r = Router(),
    s = require("../services/documents.service").createDocumentsService(models);
  const { validate } = require("../schemas/identity"),
    schema = require("../schemas/documents");
  const id = (req, res, next) => {
    if (!/^[1-9]\d{0,17}$/.test(req.params.id))
      throw new IdentityError(
        404,
        "NOT_FOUND",
        "No encontramos este documento.",
      );
    next();
  };
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 5 * 1024 * 1024,
      files: 1,
      fields: 3,
      parts: 4,
      fieldSize: 1000,
    },
  }).single("archivo");
  r.get("/documentos", auth, async (req, res) => {
    if (
      Object.keys(req.query).some(
        (key) => !["antes", "ambito"].includes(key),
      ) ||
      (req.query.ambito &&
        !["todos", "empresa", "plataforma"].includes(req.query.ambito))
    )
      throw new IdentityError(
        400,
        "INVALID_QUERY",
        "El ámbito documental no es válido.",
      );
    if (req.query.antes && !/^[1-9]\d{0,17}$/.test(req.query.antes))
      throw new IdentityError(400, "INVALID_CURSOR", "Cursor no válido.");
    res.json(await s.list(req.auth, req.query.antes, req.query.ambito));
  });
  r.post(
    "/documentos",
    protection.protectMultipart,
    auth,
    limiter(10),
    (req, res, next) =>
      upload(req, res, (error) =>
        error
          ? next(
              new IdentityError(
                422,
                "DOCUMENT_INVALID",
                "Revisá el archivo: un documento de hasta 5 MiB y tres campos.",
              ),
            )
          : next(),
      ),
    validate(schema.upload),
    async (req, res) =>
      res.status(201).json(await s.upload(req.auth, req.validated, req.file)),
  );
  r.post(
    "/documentos/:id/aprobar",
    protection.protect,
    auth,
    limiter(10),
    id,
    validate(schema.approve),
    async (req, res) =>
      res.json(await s.approve(req.auth, req.params.id, req.validated.roles)),
  );
  r.post(
    "/documentos/:id/retirar",
    protection.protect,
    auth,
    id,
    validate(require("zod").z.object({}).strict()),
    async (req, res) => res.json(await s.retire(req.auth, req.params.id)),
  );
  r.get("/documentos/:id/archivo", auth, id, async (req, res) => {
    const result = await s.download(req.auth, req.params.id);
    res
      .set({
        "Content-Type": result.mime,
        "Content-Disposition":
          "attachment; filename*=UTF-8''" + encodeURIComponent(result.nombre),
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      })
      .send(result.file);
  });
  return r;
};
