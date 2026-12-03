const { test } = require("node:test"),
  assert = require("node:assert/strict");
const {
  classify,
  createOrchestrator,
} = require("../src/services/agents/orchestrator");
test("saludos vuelven a Nori sin heredar documentos ni impacto; las consultas mantienen su intención", async () => {
  for (const text of ["Hola", "¡Hola Nori!", "Buenos días", "Gracias Nori"])
    assert.equal(classify(text), "AG-01");
  assert.equal(classify("Hola, quiero consultar un documento"), "AG-05");
  const models = {
    ConfiguracionIA: {
      findByPk: async () => ({ agentes_activos: ["AG-01", "AG-05"] }),
    },
  };
  const service = createOrchestrator(models),
    auth = { permissions: ["ag01.usar", "ag05.usar"] };
  const result = await service.route(
    auth,
    { pregunta: "Hola" },
    { ruta_json: { agente: "AG-05" } },
  );
  assert.deepEqual(result.contexto, { agente: "AG-01" });
});
test("Groq: orientación usa esfuerzo bajo manteniendo modelo y esquema autorizados", async () => {
  const client = require("../src/services/agents/groq").createGroq({
    env: { GROQ_API_KEY: "clave-ficticia", GROQ_ZDR_CONFIRMED: "true" },
    fetchImpl: async (url, options) => {
      const body = JSON.parse(options.body);
      assert.equal(body.reasoning_effort, "low");
      assert.equal(body.max_completion_tokens, 1024);
      assert.equal(body.model, "openai/gpt-oss-120b");
      assert.equal(body.response_format.json_schema.strict, true);
      return new Response(
        JSON.stringify({
          choices: [
            {
              finish_reason: "stop",
              message: {
                content: JSON.stringify({
                  respuesta: "Hola, soy Nori.",
                  fuentes: ["capacidades"],
                  limitaciones: [],
                }),
              },
            },
          ],
        }),
      );
    },
  });
  const result = await client.generate({
    instruction: "Orientá.",
    context: [],
    question: "Hola",
    sourceIds: ["capacidades"],
    orientation: true,
  });
  assert.equal(result.respuesta, "Hola, soy Nori.");
});
