const { Router } = require("express");
const { z } = require("zod");
const schemas = require("../schemas/identity");
const { cookieOptions } = require("../middlewares/csrf");
module.exports = ({
  models,
  config,
  identity,
  auth,
  protection,
  limiter,
  verifier,
}) => {
  const r = Router(),
    cookie = config.secure ? "__Host-no_google" : "no_google";
  const service = require("../services/google.service").createGoogleService(
    models,
    config,
    identity,
    verifier ||
      require("../services/google-verifier").createGoogleVerifier(
        config.googleClientId,
      ),
  );
  const credential = z.string().min(20).max(10000);
  const credentials = z.object({ credential }).strict();
  const password = z
    .string()
    .min(1)
    .max(72)
    .refine((v) => Buffer.byteLength(v, "utf8") <= 72);
  const cookieConfig = { ...cookieOptions(config), maxAge: 600000 };
  async function signedIn(res, issued, status) {
    const data = identity.sessionDto(await identity.authenticate(issued.token));
    res.cookie(config.cookieName, issued.token, {
      ...cookieOptions(config),
      maxAge: config.ttl * 1000,
    });
    res.clearCookie(cookie, cookieOptions(config));
    res.status(status).json(data);
  }
  r.get("/auth/google/config", (req, res) =>
    res
      .set("Cache-Control", "no-store")
      .json({ habilitado: !!config.googleClientId }),
  );
  const start = (purpose) => async (req, res) => {
    const result = await service.start(purpose, req.auth);
    res
      .cookie(cookie, result.nonce, cookieConfig)
      .set("Cache-Control", "no-store")
      .json(result);
  };
  r.post(
    "/auth/google/desafio",
    protection.protect,
    limiter(Math.max(config.loginLimit, 30)),
    schemas.validate(z.object({}).strict()),
    start("acceso"),
  );
  r.post(
    "/mi-cuenta/google/desafio",
    protection.protect,
    auth,
    limiter(Math.max(config.loginLimit, 30)),
    schemas.validate(z.object({}).strict()),
    start("vincular"),
  );
  r.post(
    "/auth/google/login",
    protection.protect,
    limiter(config.loginLimit),
    schemas.validate(credentials),
    async (req, res) => {
      const result = await service.login(
        req.validated.credential,
        req.cookies[cookie],
      );
      if (result.registro_requerido)
        return res.set("Cache-Control", "no-store").json(result);
      await signedIn(res, result, 200);
    },
  );
  r.post(
    "/auth/google/registro",
    protection.protect,
    limiter(config.registerLimit),
    schemas.validate(schemas.registro.extend({ credential })),
    async (req, res) => {
      const { credential, ...data } = req.validated;
      await signedIn(
        res,
        await service.register(
          credential,
          req.cookies[cookie],
          data,
          req.requestId,
        ),
        201,
      );
    },
  );
  r.get("/mi-cuenta/google", auth, async (req, res) =>
    res.set("Cache-Control", "no-store").json(await service.status(req.auth)),
  );
  r.post(
    "/mi-cuenta/google",
    protection.protect,
    auth,
    limiter(config.loginLimit),
    schemas.validate(z.object({ credential, password }).strict()),
    async (req, res) => {
      const result = await service.link(
        req.auth,
        req.validated.credential,
        req.cookies[cookie],
        req.validated.password,
        req.requestId,
      );
      res.clearCookie(cookie, cookieOptions(config)).json(result);
    },
  );
  r.delete(
    "/mi-cuenta/google",
    protection.protect,
    auth,
    limiter(config.loginLimit),
    schemas.validate(z.object({ password }).strict()),
    async (req, res) =>
      res.json(
        await service.unlink(req.auth, req.validated.password, req.requestId),
      ),
  );
  return r;
};
