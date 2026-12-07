const { QueryTypes } = require("sequelize");
class PostgresRateStore {
  constructor(database) {
    this.database = database;
    this.localKeys = false;
  }
  init(options) {
    this.windowMs = options.windowMs;
  }
  async increment(key) {
    const rows = await this.database.query(
      `INSERT INTO limites_solicitudes (clave, contador, vence_en)
      VALUES (:key, 1, clock_timestamp() + (:window * interval '1 millisecond'))
      ON CONFLICT (clave) DO UPDATE SET
      contador = CASE WHEN limites_solicitudes.vence_en <= clock_timestamp() THEN 1 ELSE limites_solicitudes.contador + 1 END,
      vence_en = CASE WHEN limites_solicitudes.vence_en <= clock_timestamp() THEN EXCLUDED.vence_en ELSE limites_solicitudes.vence_en END
      RETURNING contador, vence_en`,
      { replacements: { key, window: this.windowMs }, type: QueryTypes.SELECT },
    );
    return {
      totalHits: rows[0].contador,
      resetTime: new Date(rows[0].vence_en),
    };
  }
  async decrement(key) {
    await this.database.query(
      "UPDATE limites_solicitudes SET contador = GREATEST(0, contador - 1) WHERE clave = :key",
      { replacements: { key } },
    );
  }
  async resetKey(key) {
    await this.database.query(
      "DELETE FROM limites_solicitudes WHERE clave = :key",
      { replacements: { key } },
    );
  }
}
module.exports = { PostgresRateStore };
