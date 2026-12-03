const { Router } = require("express");
const { IdentityError } = require("../services/identity.service");
const { validate } = require("../schemas/identity");
module.exports = ({ models, auth, protection, limiter }) => {
  const r = Router(),
    s = require("../services/announcements.service").createAnnouncementsService(
      models,
    ),
    schema = require("../schemas/announcements");
  r.use("/administracion/avisos", auth, (req, res, next) => {
    s.admin(req.auth);
    next();
  });
  const id = (req, res, next) => {
    if (!/^[1-9]\d{0,17}$/.test(req.params.id))
      throw new IdentityError(404, "NOT_FOUND", "No encontramos este aviso.");
    next();
  };
  const change = [protection.protect, limiter(30)];
  r.get("/administracion/avisos", async (req, res) => {
    if (
      Object.keys(req.query).some((k) => k !== "pagina") ||
      (req.query.pagina !== undefined &&
        !/^[1-9]\d{0,5}$/.test(req.query.pagina))
    )
      throw new IdentityError(
        400,
        "INVALID_QUERY",
        "La página solicitada no es válida.",
      );
    res.json(await s.list(req.auth, Number(req.query.pagina || 1)));
  });
  r.post(
    "/administracion/avisos",
    ...change,
    validate(schema.create),
    async (req, res) =>
      res
        .status(201)
        .json(await s.create(req.auth, req.validated, req.requestId)),
  );
  r.patch(
    "/administracion/avisos/:id",
    ...change,
    id,
    validate(schema.edit),
    async (req, res) =>
      res.json(
        await s.edit(req.auth, req.params.id, req.validated, req.requestId),
      ),
  );
  r.post(
    "/administracion/avisos/:id/publicar",
    ...change,
    id,
    validate(schema.publish),
    async (req, res) =>
      res.json(
        await s.publish(req.auth, req.params.id, req.validated, req.requestId),
      ),
  );
  r.post(
    "/administracion/avisos/:id/retirar",
    ...change,
    id,
    validate(schema.withdraw),
    async (req, res) =>
      res.json(
        await s.withdraw(req.auth, req.params.id, req.validated, req.requestId),
      ),
  );
  return r;
};
