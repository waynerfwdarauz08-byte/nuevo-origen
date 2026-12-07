const { timingSafeEqual } = require("node:crypto"),
  { isIP } = require("node:net");
const uploadPath =
  /^\/api\/(documentos|ofertas\/[1-9]\d*\/fotos|entregas\/[1-9]\d*\/evidencias)\/?$/;
function productionSecurity(config) {
  return (req, res, next) => {
    if (!config.production) return next();
    res.set("Cache-Control", "private, no-store");
    // Large multipart routes retain their existing CSRF, session and resource
    // checks; bypass routing middleware's 4 MB ceiling, not authorization.
    if (uploadPath.test(req.path)) return next();
    const supplied = Buffer.from(req.get("X-NO-Proxy-Key") || ""),
      expected = Buffer.from(config.proxySecret || "");
    const ip = req.get("X-NO-Client-IP") || "";
    if (
      supplied.length !== expected.length ||
      !expected.length ||
      !timingSafeEqual(supplied, expected) ||
      !isIP(ip)
    )
      return res
        .status(403)
        .json({
          error: {
            code: "PROXY_REQUIRED",
            message: "Ingresá desde la dirección oficial de Nuevo Origen.",
          },
          requestId: req.requestId,
        });
    req.verifiedClientIp = ip;
    next();
  };
}
module.exports = { productionSecurity, uploadPath };
