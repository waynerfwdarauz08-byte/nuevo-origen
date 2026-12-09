"use strict";

// Cambio aditivo: los códigos anteriores permanecen para interpretar ejecuciones
// históricas. Solo la configuración de uso actual pasa a los ocho agentes nuevos.
module.exports = {
  async up(q) {
    await q.sequelize.transaction(async (transaction) => {
      const agents = [
        ["AG-09", "Administración de plataforma"],
        ["AG-10", "Comparación de materiales"],
        ["AG-11", "Soporte de la plataforma"],
      ];
      for (const [codigo, nombre] of agents) {
        await q.sequelize.query(
          "INSERT INTO agentes (codigo, nombre, version_prompt) VALUES (:codigo, :nombre, '1.0.0') ON CONFLICT (codigo) DO NOTHING",
          { replacements: { codigo, nombre }, transaction },
        );
      }
      await q.sequelize.query(
        "UPDATE agentes SET nombre = :nombre, version_prompt = '2.0.0' WHERE codigo = 'AG-02'",
        { replacements: { nombre: "Materiales: ficha, compatibilidad y aprovechamiento" }, transaction },
      );
      const grants = {
        "ag09.global": ["administrador_plataforma"],
        "ag10.usar": ["administrador_empresa", "gestor_materiales", "gestor_acuerdos"],
        "ag11.usar": ["administrador_empresa", "gestor_materiales", "gestor_acuerdos", "analista_impacto", "administrador_plataforma"],
      };
      for (const [codigo, roles] of Object.entries(grants)) {
        await q.sequelize.query(
          "INSERT INTO permisos (codigo, descripcion) VALUES (:codigo, :descripcion) ON CONFLICT (codigo) DO NOTHING",
          { replacements: { codigo, descripcion: `Uso autorizado de ${codigo}, sujeto a sesión y recurso vigente.` }, transaction },
        );
        for (const role of roles) {
          await q.sequelize.query(
            "INSERT INTO rol_permiso (rol_id, permiso_id) SELECT r.id, p.id FROM roles r CROSS JOIN permisos p WHERE r.codigo = :role AND p.codigo = :codigo ON CONFLICT DO NOTHING",
            { replacements: { role, codigo }, transaction },
          );
        }
      }
      await q.sequelize.query(
        "UPDATE configuracion_ia SET agentes_activos = :active, actualizada_en = :now WHERE id = 1",
        {
          replacements: {
            active: JSON.stringify(["AG-01", "AG-02", "AG-05", "AG-06", "AG-08", "AG-09", "AG-10", "AG-11"]),
            now: new Date(),
          },
          transaction,
        },
      );
    });
  },
  async down() {
    throw new Error("No revertir agentes ni permisos históricos automáticamente.");
  },
};
