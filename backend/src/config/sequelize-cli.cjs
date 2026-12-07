const { readConfig } = require("./env");
const config = readConfig(process.env, { migration: true });
module.exports = {
  [config.mode]: {
    ...config.database,
    seederStorage: "sequelize",
    seederStorageTableName: "SequelizeData",
  },
};
