function readSecurity(env = process.env) {
  if (
    env.GOOGLE_CLIENT_ID &&
    !/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(env.GOOGLE_CLIENT_ID)
  )
    throw new Error(
      "GOOGLE_CLIENT_ID debe ser el identificador de la aplicación web autorizada.",
    );
  const production = env.NODE_ENV === "production";
  const jwtSecret = env.JWT_SECRET || "";
  const renderOrigin =
    production && !env.APP_ORIGINS && env.RENDER === "true"
      ? env.RENDER_EXTERNAL_URL || ""
      : "";
  if (
    renderOrigin &&
    !/^https:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.onrender\.com$/.test(
      renderOrigin,
    )
  )
    throw new Error("El origen proporcionado por Render no es válido.");
  if (
    production &&
    (!(env.APP_ORIGINS || renderOrigin) ||
      !/^[a-f0-9]{64,128}$/i.test(env.PROXY_SHARED_SECRET || "") ||
      jwtSecret.length < 64)
  )
    throw new Error(
      "Producción requiere origen público HTTPS y secretos nuevos de sesión y proxy.",
    );
  if (jwtSecret.length < 48 || /CAMBIAR|ficticio/i.test(jwtSecret))
    throw new Error("Configurar JWT_SECRET seguro con al menos 48 caracteres.");
  const origins = (
    env.APP_ORIGINS || renderOrigin || "http://127.0.0.1:5173,http://127.0.0.1:3001"
  )
    .split(",")
    .map((x) => x.trim());
  if (
    origins.some((x) => {
      try {
        return (
          new URL(x).origin !== x ||
          (production &&
            (!x.startsWith("https://") ||
              !new URL(x).hostname.includes(".") ||
              require("node:net").isIP(new URL(x).hostname) ||
              /(?:^|\.)localhost$/.test(new URL(x).hostname)))
        );
      } catch {
        return true;
      }
    })
  )
    throw new Error("APP_ORIGINS debe contener orígenes exactos válidos.");
  const ttl = Number(env.SESSION_TTL_SECONDS || 28800);
  if (!Number.isInteger(ttl) || ttl < 60 || ttl > 86400)
    throw new Error("Vencimiento de sesión inválido.");
  return {
    production,
    proxySecret: production ? env.PROXY_SHARED_SECRET : "",
    mail: require("./mail").readMailConfig(env, origins[0]),
    googleClientId: env.GOOGLE_CLIENT_ID || "",
    drive: {
      serviceAccountKeyFile: env.DRIVE_SERVICE_ACCOUNT_KEY_FILE || "",
    },
    jwtSecret:
      env.NODE_ENV === "test"
        ? require("node:crypto")
            .createHmac("sha256", jwtSecret)
            .update("nuevo-origen-test")
            .digest("hex")
        : jwtSecret,
    origins,
    ttl,
    secure: production,
    cookieName: production ? "__Host-no_session" : "no_session",
    csrfCookie: production ? "__Host-no_csrf" : "no_csrf",
    loginLimit: 5,
    ipLimit: 30,
    registerLimit: 5,
    manualInvitations: (env.NODE_ENV || "development") === "development",
    invitationOrigin: origins[0],
    inviteLimit: 30,
  };
}
module.exports = { readSecurity };
