"use strict";

// En una base nueva las migraciones anteceden a los seeders. Esta asignación
// completa los roles que el seeder inicial creó después de la migración.
module.exports = {
  async up(q) {
    const grants = {
      "ag09.global": ["administrador_plataforma"],
      "ag10.usar": ["administrador_empresa", "gestor_materiales", "gestor_acuerdos"],
      "ag11.usar": ["administrador_empresa", "gestor_materiales", "gestor_acuerdos", "analista_impacto", "administrador_plataforma"],
    };
    await q.sequelize.transaction(async (transaction) => {
      for (const [codigo, roles] of Object.entries(grants))
        for (const role of roles)
          await q.sequelize.query(
            "INSERT INTO rol_permiso (rol_id, permiso_id) SELECT r.id, p.id FROM roles r CROSS JOIN permisos p WHERE r.codigo = :role AND p.codigo = :codigo ON CONFLICT DO NOTHING",
            { replacements: { role, codigo }, transaction },
          );
    });
  },
  async down() {
    throw new Error("No retirar permisos usados por ejecuciones históricas automáticamente.");
  },
};
