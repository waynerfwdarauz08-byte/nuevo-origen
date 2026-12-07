function readObjectStorage(env = process.env) {
  const provider = env.STORAGE_PROVIDER || "local";
  if (provider === "local" && env.NODE_ENV !== "production")
    return { provider };
  if (provider !== "supabase")
    throw new Error(
      "Producción requiere almacenamiento privado persistente; no usar disco efímero.",
    );
  let url;
  try {
    url = new URL(env.SUPABASE_URL);
  } catch {
    throw new Error("Configurar la URL de almacenamiento.");
  }
  const modern = env.SUPABASE_SECRET_KEY || "";
  const legacy = env.SUPABASE_SERVICE_ROLE_KEY || "";
  const key = modern || legacy;
  let serverKey =
    typeof key === "string" && /^sb_secret_[A-Za-z0-9_-]{20,}$/.test(key);
  if (
    !serverKey &&
    typeof key === "string" &&
    /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)
  ) {
    try {
      const payload = JSON.parse(
        Buffer.from(key.split(".")[1], "base64url").toString("utf8"),
      );
      serverKey =
        payload.role === "service_role" &&
        (!payload.ref || payload.ref === url.hostname.split(".")[0]) &&
        (payload.exp === undefined ||
          (typeof payload.exp === "number" && payload.exp * 1000 > Date.now()));
    } catch {
      serverKey = false;
    }
  }
  if (
    url.protocol !== "https:" ||
    !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) ||
    url.port ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    !/^[a-z0-9][a-z0-9-]{2,62}$/.test(env.SUPABASE_PRIVATE_BUCKET || "") ||
    !serverKey ||
    key.length > 4096 ||
    (modern && legacy && modern !== legacy)
  )
    throw new Error(
      "Configurar almacenamiento Supabase privado con credencial exclusiva de backend.",
    );
  return {
    provider,
    url: url.origin,
    bucket: env.SUPABASE_PRIVATE_BUCKET,
    key,
  };
}
module.exports = { readObjectStorage };
