const { z } = require("zod");
const content = {
  titulo: z.string().trim().min(5).max(160),
  mensaje: z.string().trim().min(10).max(4000),
  vence_en: z.string().datetime({ offset: true }).nullable().default(null),
};
const version = z.number().int().min(1).max(2147483646);
module.exports = {
  create: z.object({ ...content, clave_cliente: z.uuid() }).strict(),
  edit: z.object({ ...content, version }).strict(),
  publish: z.object({ version, confirmar: z.literal(true) }).strict(),
  withdraw: z
    .object({ version, motivo: z.string().trim().min(5).max(500) })
    .strict(),
};
