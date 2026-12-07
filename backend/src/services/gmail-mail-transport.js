const { OAuth2Client } = require("google-auth-library");
function createGmailMailTransport(config, { client, fetcher = fetch } = {}) {
  if (!client) {
    client = new OAuth2Client({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      transporterOptions: { timeout: 10000 },
    });
    const request = client.transporter.request.bind(client.transporter);
    client.transporter.request = (options) =>
      request({ ...options, timeout: 10000, retry: false });
    client.setCredentials({ refresh_token: config.refreshToken });
  }
  return {
    async verify() {
      const value = await client.getAccessToken();
      if (!value.token) throw Error("GMAIL_AUTHORIZATION_REQUIRED");
    },
    async sendMail(message) {
      const value = await client.getAccessToken();
      if (!value.token) throw Error("GMAIL_AUTHORIZATION_REQUIRED");
      const Composer = require("nodemailer/lib/mail-composer");
      const bytes = await new Composer({
        ...message,
        from: { name: "Nuevo Origen", address: config.from },
        disableFileAccess: true,
        disableUrlAccess: true,
      })
        .compile()
        .build();
      const response = await fetcher(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(20000),
          headers: {
            Authorization: "Bearer " + value.token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ raw: bytes.toString("base64url") }),
        },
      );
      if (!response.ok) throw Error("GMAIL_DELIVERY_FAILED");
      const result = await response.json();
      if (typeof result.id !== "string" || !result.id)
        throw Error("GMAIL_DELIVERY_FAILED");
      return { accepted: [message.to], messageId: result.id };
    },
    close() {},
  };
}
module.exports = { createGmailMailTransport };
