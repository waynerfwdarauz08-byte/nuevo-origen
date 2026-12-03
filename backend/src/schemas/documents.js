const { z } = require("zod");
const upload = z
  .object({
    titulo: z.string().trim().min(3).max(180),
    version: z.string().trim().min(1).max(40),
    categoria: z.enum(["ficha", "guia", "politica"]),
  })
  .strict();
const approve = z
  .object({
    roles: z
      .array(z.enum(require("../services/documents.service").roles))
      .min(1)
      .max(6)
      .refine((r) => new Set(r).size === r.length),
  })
  .strict();
module.exports = { upload, approve };
