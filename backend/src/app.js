const express = require("express");
const { createHealthService } = require("./services/health.service");
function createApp({
  database,
  models,
  security,
  identity = true,
  aiProvider,
  googleVerifier,
  driveService,
} = {}) {
  const app = express();
  const activeSecurity =
    security ||
    (identity
      ? require("./config/security").readSecurity()
      : { production: false });
  app.disable("x-powered-by");
  app.use(
    require("helmet")({
      strictTransportSecurity: activeSecurity.production
        ? { maxAge: 31536000, includeSubDomains: true }
        : false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          baseUri: ["'none'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: activeSecurity.production ? [] : null,
        },
      },
    }),
  );
  app.use(require("./middlewares/requestId"));
  app.use(express.json({ limit: "16kb" }));
  app.use(require("cookie-parser")());
  const service = createHealthService(database || require("./config/database"));
  app.use(
    "/api/health",
    require("./routes/health.routes")(
      require("./controllers/health.controller")(service),
    ),
  );
  if (identity)
    app.use(
      require("./middlewares/production-security").productionSecurity(
        activeSecurity,
      ),
    );
  if (identity)
    app.use(
      "/api",
      require("./routes/identity.routes")(
        models || require("./models"),
        activeSecurity,
        aiProvider,
        googleVerifier,
        driveService,
      ),
    );
  app.use(require("./middlewares/notFound"));
  app.use(require("./middlewares/errorHandler"));
  return app;
}
module.exports = { createApp };
