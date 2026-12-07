function readMailConfig(env = process.env, origin) {
  if (env.MAIL_ENABLED !== "true") return { enabled: false };
  const transport = env.MAIL_TRANSPORT || "smtp";
  if (transport === "gmail_api") {
    if (
      !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(env.SMTP_FROM || "") ||
      !/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(
        env.GMAIL_CLIENT_ID || "",
      ) ||
      !env.GMAIL_CLIENT_SECRET ||
      !env.GMAIL_REFRESH_TOKEN ||
      !/^[A-Za-z0-9+/]{43}=$/.test(env.MAIL_OUTBOX_KEY || "")
    )
      throw new Error(
        "Completar la autorización Gmail API antes de activar el correo.",
      );
    return {
      enabled: true,
      transport,
      from: env.SMTP_FROM.toLowerCase(),
      key: env.MAIL_OUTBOX_KEY,
      origin,
      clientId: env.GMAIL_CLIENT_ID,
      clientSecret: env.GMAIL_CLIENT_SECRET,
      refreshToken: env.GMAIL_REFRESH_TOKEN,
    };
  }
  if (transport !== "smtp" || env.NODE_ENV === "production")
    throw new Error(
      "La producción gratuita requiere Gmail API por HTTPS; SMTP se conserva para desarrollo local.",
    );
  const port = Number(env.SMTP_PORT || 587);
  if (
    !env.SMTP_HOST ||
    !/^[a-zA-Z0-9.-]+$/.test(env.SMTP_HOST) ||
    ![465, 587].includes(port) ||
    !env.SMTP_USER ||
    !env.SMTP_PASSWORD ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(env.SMTP_FROM || "") ||
    !/^[A-Za-z0-9+/]{43}=$/.test(env.MAIL_OUTBOX_KEY || "") ||
    Buffer.from(env.MAIL_OUTBOX_KEY, "base64").length !== 32
  )
    throw new Error(
      "Completar la configuración segura de correo antes de activarlo.",
    );
  return {
    enabled: true,
    transport,
    host: env.SMTP_HOST,
    port,
    user: env.SMTP_USER,
    password: env.SMTP_PASSWORD,
    from: env.SMTP_FROM,
    key: env.MAIL_OUTBOX_KEY,
    origin,
  };
}
module.exports = { readMailConfig };
