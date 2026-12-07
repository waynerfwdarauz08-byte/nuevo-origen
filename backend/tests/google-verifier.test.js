const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { generateKeyPairSync } = require("node:crypto"),
  jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const { createGoogleVerifier } = require("../src/services/google-verifier");
test("Google: biblioteca oficial valida firma, audiencia, emisor, vencimiento y cuenta autorizada sin red", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const client = new OAuth2Client();
  client.getFederatedSignonCertsAsync = async () => ({
    certs: { fixture: publicKey.export({ type: "spki", format: "pem" }) },
  });
  const audience = "123-fixture.apps.googleusercontent.com",
    nonce = "a".repeat(64);
  const verifier = createGoogleVerifier(audience, client);
  const payload = {
    sub: "ficticio-123",
    iss: "https://accounts.google.com",
    aud: audience,
    email: "ficticio@gmail.com",
    email_verified: true,
    name: "Persona ficticia",
    nonce,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 600,
  };
  const sign = (extra = {}, key = privateKey) =>
    jwt.sign({ ...payload, ...extra }, key, {
      algorithm: "RS256",
      keyid: "fixture",
    });
  assert.equal((await verifier(sign())).subject, payload.sub);
  for (const extra of [
    { aud: "otra-app" },
    { iss: "https://example.test" },
    { exp: Math.floor(Date.now() / 1000) - 10 },
    { email_verified: false },
    { email: "ficticio@example.test" },
    { nonce: "otro" },
    { azp: "otra-app" },
    { sub: "" },
  ])
    await assert.rejects(
      verifier(sign(extra)),
      (e) => e.code === "GOOGLE_INVALID" && !e.message.includes("ficticio"),
    );
  const other = generateKeyPairSync("rsa", { modulusLength: 2048 });
  await assert.rejects(
    verifier(sign({}, other.privateKey)),
    (e) => e.code === "GOOGLE_INVALID",
  );
  assert.equal(
    (
      await verifier(
        sign({ email: "ficticio@empresa.test", hd: "empresa.test" }),
      )
    ).email,
    "ficticio@empresa.test",
  );
  await assert.rejects(
    createGoogleVerifier("")(sign()),
    (e) => e.code === "GOOGLE_DISABLED",
  );
});
