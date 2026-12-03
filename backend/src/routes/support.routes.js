const { Router } = require("express");
const { validate } = require("../schemas/identity");
const { IdentityError } = require("../services/identity.service");
module.exports = ({ models, auth, protection, limiter }) => {
  const r = Router(),
    s = require("../services/support.service").createSupportService(models),
    schema = require("../schemas/support");
  const query = (req, res, next) => {
    if (
      Object.keys(req.query).some((k) => !["pagina", "antes"].includes(k)) ||
      (req.query.pagina && !/^[1-9]\d{0,5}$/.test(req.query.pagina)) ||
      (req.query.antes && !/^[1-9]\d{0,17}$/.test(req.query.antes))
    )
      throw new IdentityError(
        400,
        "INVALID_QUERY",
        "La página solicitada no es válida.",
      );
    next();
  };
  const id = (req, res, next) => {
    if (!/^[1-9]\d{0,17}$/.test(req.params.id))
      throw new IdentityError(404, "NOT_FOUND", "No encontramos este caso.");
    next();
  };
  const change = [protection.protect, auth, limiter(30)];
  r.get("/soporte", auth, query, async (req, res) =>
    res.json(await s.list(req.auth, Number(req.query.pagina || 1))),
  );
  r.get("/soporte/:id", auth, id, query, async (req, res) =>
    res.json(await s.detail(req.auth, req.params.id, req.query.antes)),
  );
  r.post("/soporte", ...change, validate(schema.create), async (req, res) =>
    res
      .status(201)
      .json(await s.create(req.auth, req.validated, req.requestId)),
  );
  r.post(
    "/soporte/:id/respuestas",
    ...change,
    id,
    validate(schema.reply),
    async (req, res) =>
      res
        .status(201)
        .json(
          await s.reply(req.auth, req.params.id, req.validated, req.requestId),
        ),
  );
  r.patch(
    "/soporte/:id",
    ...change,
    id,
    validate(schema.state),
    async (req, res) =>
      res.json(
        await s.state(req.auth, req.params.id, req.validated, req.requestId),
      ),
  );
  return r;
};
