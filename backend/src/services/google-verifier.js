const { OAuth2Client } = require("google-auth-library");
const { IdentityError } = require("./identity.service");
function createGoogleVerifier(clientId, client) {
  if (!client) {
    client = new OAuth2Client({ transporterOptions: { timeout: 5000 } });
    const request = client.transporter.request.bind(client.transporter);
    // Certificate retrieval has a bounded deadline and no automatic retries.
    client.transporter.request = (options) =>
      request({ ...options, timeout: 5000, retry: false });
  }
  return async (credential) => {
    if (!clientId)
      throw new IdentityError(
        503,
        "GOOGLE_DISABLED",
        "El acceso con Google todavía no está habilitado.",
      );
    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      const p = ticket.getPayload();
      if (
        !p ||
        typeof p.sub !== "string" ||
        !p.sub ||
        p.sub.length > 255 ||
        typeof p.exp !== "number" ||
        p.exp <= Date.now() / 1000 ||
        p.email_verified !== true ||
        typeof p.email !== "string" ||
        p.email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) ||
        (!p.email.toLowerCase().endsWith("@gmail.com") &&
          !(typeof p.hd === "string" && p.hd)) ||
        (p.azp && p.azp !== clientId) ||
        !/^[a-f0-9]{64}$/.test(p.nonce || "")
      )
        throw Error("Invalid identity");
      return {
        subject: p.sub,
        email: p.email.toLowerCase(),
        name: (
          (typeof p.name === "string" && p.name.trim()) ||
          p.email.split("@")[0]
        ).slice(0, 120),
        nonce: p.nonce,
      };
    } catch {
      throw new IdentityError(
        401,
        "GOOGLE_INVALID",
        "No pudimos verificar el acceso con Google. Volvé a intentarlo.",
      );
    }
  };
}
module.exports = { createGoogleVerifier };
