const { Router } = require("express");
const fs = require("node:fs");
const path = require("node:path");
const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const { createHash, createHmac } = require("node:crypto");
const { createIdentityService } = require("../services/identity.service");
const { csrf } = require("../middlewares/csrf");
const schemas = require("../schemas/identity");
module.exports = (models, config, aiProvider, googleVerifier) => {
  const router = Router();
  const service = createIdentityService(models, config);
  const controller = require("../controllers/identity.controller")(
    service,
    config,
  );
  const protection = csrf(config);
  const denied = (req, res) =>
    res.status(429).json({
      error: {
        code: "TOO_MANY_ATTEMPTS",
        message:
          "Demasiados intentos. Esperá unos minutos antes de volver a intentarlo.",
      },
      requestId: req.requestId,
    });
  const limiter = (limit, extra = {}) => {
    const baseKey =
      extra.keyGenerator ||
      ((req) =>
        req.auth?.user
          ? "user:" + req.auth.user.id
          : ipKeyGenerator(req.verifiedClientIp || req.ip));
    return rateLimit({
      windowMs: 15 * 60 * 1000,
      limit,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: denied,
      ...extra,
      ...(config.production
        ? {
            store:
              new (require("../services/postgres-rate-store").PostgresRateStore)(
                models.sequelize,
              ),
            keyGenerator: (req) =>
              createHmac("sha256", config.jwtSecret)
                .update(
                  req.method +
                    ":" +
                    req.route.path +
                    ":" +
                    limit +
                    ":" +
                    baseKey(req),
                )
                .digest("hex"),
            passOnStoreError: false,
          }
        : {}),
    });
  };
  const auth = async (req, res, next) => {
    req.auth = await service.authenticate(req.cookies[config.cookieName]);
    next();
  };
  const ipLimit = limiter(config.ipLimit);
  const automation = require("../services/automation.service").createAutomationService(models, config.mail || { enabled: false });
  router.post("/workflows/entregar", limiter(30), async (req, res) =>
    res.set("Cache-Control", "no-store").json(await automation.deliver(req.body)),
  );
  router.use(
    require("./google.routes")({
      models,
      config,
      identity: service,
      auth,
      protection,
      limiter,
      verifier: googleVerifier,
    }),
  );
  router.use(
    require("./documents.routes")({ models, auth, protection, limiter }),
  );
  router.use(
    require("./ai-administration.routes")({ models, auth, protection }),
  );
  router.use(
    require("./agents.routes")({
      models,
      config,
      identity: service,
      auth,
      protection,
      limiter,
      provider: aiProvider,
    }),
  );
  router.use(
    require("./nori.routes")({
      models,
      config,
      identity: service,
      auth,
      protection,
      limiter,
      provider: aiProvider,
    }),
  );
  const loginLimit = limiter(config.loginLimit, {
    keyGenerator: (req) =>
      ipKeyGenerator(req.verifiedClientIp || req.ip) +
      ":" +
      createHash("sha256")
        .update(
          typeof req.body?.correo === "string"
            ? req.body.correo.trim().toLowerCase().slice(0, 254)
            : "invalid",
        )
        .digest("hex"),
  });
  router.get("/auth/csrf", protection.issue);
  router.get("/politicas", controller.policies);
  const ubicacionesCache = new Map();
  async function ubicaciones(pathname) {
    const cached = ubicacionesCache.get(pathname);
    if (cached && cached.expires > Date.now()) return cached.value;
    const response = await fetch(`https://ubicaciones.paginasweb.cr${pathname}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("ubicaciones_unavailable");
    const value = await response.json();
    ubicacionesCache.set(pathname, { value, expires: Date.now() + 86400000 });
    return value;
  }
  router.get("/ubicaciones/provincias", async (req, res) => {
    try {
      const data = await ubicaciones("/provincias.json");
      return res.json({ provincias: Object.entries(data).map(([id, nombre]) => ({ id, nombre })) });
    } catch { return res.status(503).json({ error: { code: "LOCATIONS_UNAVAILABLE", message: "No pudimos cargar las provincias." } }); }
  });
  router.get("/ubicaciones/provincias/:provinciaId/cantones", async (req, res) => {
    if (!/^[1-7]$/.test(req.params.provinciaId)) return res.status(400).json({ error: { code: "INVALID_PROVINCE", message: "Provincia no válida." } });
    try {
      const data = await ubicaciones(`/provincia/${req.params.provinciaId}/cantones.json`);
      return res.json({ cantones: Object.entries(data).map(([id, nombre]) => ({ id, nombre })) });
    } catch { return res.status(503).json({ error: { code: "LOCATIONS_UNAVAILABLE", message: "No pudimos cargar los cantones." } }); }
  });
  router.get("/politicas/:tipo", (req, res) => {
    const files = {
      terminos: "terminos-demo-20261210-v3.md",
      privacidad: "privacidad-demo-20261210-v3.md",
      cookies: "cookies-demo-20261210.md",
      "uso-aceptable": "uso-aceptable-demo-20261210.md",
      ia: "ia-demo-20261210.md",
      seguridad: "seguridad-demo-20261210.md",
      "gestion-acuerdos": "gestion-acuerdos-demo-20261210.md",
      "publicacion-materiales": "publicacion-materiales-demo-20261210.md",
    };
    const file = files[req.params.tipo];
    if (!file) return res.status(404).json({ error: { code: "POLICY_NOT_FOUND", message: "Política no encontrada." } });
    const contenido = fs.readFileSync(path.resolve(__dirname, "../../../docs/politicas", file), "utf8");
    return res.json({ politica: { tipo: req.params.tipo, version: "demo-20261210", estado: "publicada", vigente: true, contenido } });
  });
  const hacienda = require("../services/hacienda.service").createHaciendaService();
  router.get("/tipo-cambio/usd", limiter(30), async (req, res) =>
    res.json(await hacienda.usd()),
  );
  router.post(
    "/auth/registro",
    protection.protect,
    limiter(config.registerLimit),
    schemas.validate(schemas.registro),
    controller.register,
  );
  router.post(
    "/auth/login",
    protection.protect,
    ipLimit,
    loginLimit,
    schemas.validate(schemas.login),
    controller.login,
  );
  router.get("/auth/sesion", auth, controller.session);
  router.post("/auth/logout", protection.protect, auth, controller.logout);
  router.get("/mi-cuenta", auth, controller.account);
  router.patch(
    "/mi-cuenta",
    protection.protect,
    auth,
    schemas.validate(schemas.perfil),
    controller.updateAccount,
  );
  router.get("/mi-empresa", auth, controller.company);
  router.patch(
    "/mi-empresa",
    protection.protect,
    auth,
    schemas.validate(schemas.perfilEmpresa),
    controller.updateCompany,
  );
  router.get("/empresas/:id", auth, controller.company);
  router.patch(
    "/empresas/:id",
    protection.protect,
    auth,
    schemas.validate(schemas.perfilEmpresa),
    controller.updateCompany,
  );
  router.use(
    require("./team.routes")({
      models,
      config,
      identity: service,
      auth,
      protection,
      limiter,
    }),
  );
  router.use(
    require("./materials.routes")({
      models,
      identity: service,
      auth,
      protection,
      limiter,
    }),
  );
  router.use(
    require("./operations.routes")({ models, auth, protection, limiter }),
  );
  router.use(
    require("./messaging.routes")({ models, auth, protection, limiter }),
  );
  router.use(
    require("./incidents.routes")({ models, auth, protection, limiter }),
  );
  router.use(
    require("./rights.routes")({ models, config, auth, protection, limiter }),
  );
  router.use(
    require("./platform.routes")({ models, auth, protection, limiter }),
  );
  router.use(
    require("./support.routes")({ models, auth, protection, limiter }),
  );
  router.use(
    require("./announcements.routes")({ models, auth, protection, limiter }),
  );
  return router;
};
