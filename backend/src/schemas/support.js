const { z } = require("zod");
const text = (min, max) => z.string().trim().min(min).max(max);
module.exports = {
  create: z
    .object({
      asunto: text(5, 160),
      categoria: z.enum([
        "acceso",
        "publicaciones",
        "acuerdos",
        "nori",
        "otro",
      ]),
      descripcion: text(10, 4000),
    })
    .strict(),
  reply: z.object({ texto: text(1, 4000) }).strict(),
  state: z
    .object({
      estado: z.enum(["abierto", "en_atencion", "resuelto", "cerrado"]),
    })
    .strict(),
};
