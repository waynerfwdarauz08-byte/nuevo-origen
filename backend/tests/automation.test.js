const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID, randomBytes } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const path = require("node:path");

test("automatizaciones: evento transaccional, entrega única y fallos explícitos", { skip: process.env.RUN_SQL_TESTS !== "1" }, async () => {
  process.env.NODE_ENV = "test";
  assert.equal(require("../src/config/env").readConfig().database.database, "nuevo_origen_test");
  const cli = path.resolve("node_modules/sequelize-cli/lib/sequelize");
  for (const command of ["db:migrate", "db:seed:all"])
    execFileSync(process.execPath, [cli, command, "--env", "test"], { env: process.env, stdio: "pipe" });
  const m = require("../src/models");
  const email = `workflow-${randomUUID()}@example.test`;
  const user = await m.Usuario.create({ nombre: "Usuario ficticio", correo: email, password_hash: "hash-ficticio", estado: "activo" });
  const secret = randomBytes(32).toString("hex");
  const sent = [];
  let service;
  service = require("../src/services/automation.service").createAutomationService(
    m, { enabled: true, from: "notificaciones@example.test" }, {
      secret,
      transport: { sendMail: async (message) => { sent.push(message); return { accepted: [message.to] }; } },
      fetchImpl: async (url, options) => {
        const payload = JSON.parse(options.body);
        assert.match(String(url), new RegExp(`nuevo-origen-${payload.tipo.replaceAll("_", "-")}$`));
        await service.deliver(payload);
        return { ok: true };
      },
    },
  );
  try {
    await assert.rejects(m.sequelize.transaction(async (t) => {
      await service.enqueue({ tipo: "bienvenida", referencia: `registro:${user.id}:revertido`, usuarioId: user.id, transaction: t });
      throw new Error("revertir");
    }), /revertir/);
    assert.equal(await m.EventoAutomatizacion.count({ where: { referencia: `registro:${user.id}:revertido` } }), 0);
    const types = ["bienvenida", "inicio_sesion", "invitacion_aceptada"];
    for (const tipo of types) {
      const row = await service.enqueue({ tipo, referencia: `${tipo}:${user.id}`, usuarioId: user.id });
      await assert.rejects(service.deliver({ id: String(row.id), tipo, intento: 1, firma: "0".repeat(64) }), { status: 403 });
      assert.equal(await service.dispatchOne("http://127.0.0.1:5678/webhook", row.id), true);
      assert.equal((await row.reload()).estado, "enviado");
      assert.equal(await service.dispatchOne("http://127.0.0.1:5678/webhook", row.id), false);
    }
    assert.equal(sent.length, 3);
    assert.deepEqual(sent.map((message) => message.to), [email, email, email]);
  } finally {
    await m.EventoAutomatizacion.destroy({ where: { usuario_id: user.id } });
    await user.destroy();
    await m.sequelize.close();
  }
});
