const { Router } = require("express"),
  { z } = require("zod");
module.exports = ({ models, auth, protection }) => {
  const r = Router(),
    s = require("../services/ai-administration.service").createAIAdministration(
      models,
    );
  const schema = z
    .object({
      usuario_dia: z.number().int().min(1).max(100),
      empresa_dia: z.number().int().min(1).max(1000),
      agentes_activos: z
        .array(
          z.enum([
            "AG-01",
            "AG-02",
            "AG-05",
            "AG-06",
            "AG-08",
            "AG-09",
            "AG-10",
            "AG-11",
          ]),
        )
        .max(8)
        .refine((values) => new Set(values).size === values.length),
      motivo: z.string().trim().min(10).max(500),
    })
    .strict()
    .refine((v) => v.empresa_dia >= v.usuario_dia);
  r.get("/administracion/ia/configuracion", auth, async (req, res) =>
    res.json(await s.read(req.auth)),
  );
  r.patch(
    "/administracion/ia/configuracion",
    protection.protect,
    auth,
    require("../schemas/identity").validate(schema),
    async (req, res) =>
      res.json(await s.update(req.auth, req.validated, req.requestId)),
  );
  r.get("/ia/supervision", auth, async (req, res) => {
    if (req.query.antes && !/^[1-9]\d{0,17}$/.test(req.query.antes))
      throw new (require("../services/identity.service").IdentityError)(
        400,
        "INVALID_CURSOR",
        "Cursor no válido.",
      );
    res.json(await s.supervision(req.auth, req.query.antes));
  });
  return r;
};
