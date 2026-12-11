module.exports = function defineModels(sequelize) {
  const DataTypes = require("../config/datatypes").dataTypes(sequelize);
  const Rol = require("./Rol")(sequelize, DataTypes);
  const Permiso = require("./Permiso")(sequelize, DataTypes);
  const RolPermiso = require("./RolPermiso")(sequelize, DataTypes);
  Rol.belongsToMany(Permiso, {
    through: RolPermiso,
    foreignKey: "rol_id",
    otherKey: "permiso_id",
  });
  Permiso.belongsToMany(Rol, {
    through: RolPermiso,
    foreignKey: "permiso_id",
    otherKey: "rol_id",
  });
  const models = {
    sequelize,
    Rol,
    Permiso,
    RolPermiso,
    ...require("./identity")(sequelize, { Rol, Permiso }),
  };
  const domain = {
    ...models,
    ...require("./team")(sequelize, models),
    ...require("./materials")(sequelize, models),
  };
  const complete = {
    ...domain,
    ...require("./operations")(sequelize, domain),
    ...require("./rights")(sequelize),
    ...require("./agents")(sequelize),
    ...require("./nori")(sequelize),
    ...require("./documents")(sequelize),
    ...require("./support")(sequelize),
    ...require("./announcements")(sequelize),
    ...require("./google")(sequelize),
    ...require("./drive")(sequelize),
    ...require("./mail")(sequelize),
    ...require("./automation")(sequelize),
  };
  complete.Notificacion.belongsTo(complete.AvisoPlataforma, {
    as: "aviso_plataforma",
    foreignKey: "aviso_id",
  });
  return complete;
};
