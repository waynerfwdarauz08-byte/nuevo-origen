module.exports = {
  async up(q, S) {
    const req = (type) => ({ type, allowNull: false });
    const id = () => ({
      ...req(S.BIGINT.UNSIGNED),
      primaryKey: true,
      autoIncrement: true,
    });
    const ref = (table, nullable = false) => ({
      type: S.BIGINT.UNSIGNED,
      allowNull: nullable,
      references: { model: table, key: "id" },
      onDelete: "RESTRICT",
      onUpdate: "CASCADE",
    });
    await q.createTable("documentos", {
      id: id(),
      empresa_id: ref("empresas", true),
      usuario_id: ref("usuarios"),
      titulo: req(S.STRING(180)),
      version: req(S.STRING(40)),
      categoria: req(S.STRING(30)),
      estado: req(S.STRING(20)),
      roles_json: req(S.JSON),
      clave_objeto: { ...req(S.STRING(80)), unique: true },
      nombre: req(S.STRING(180)),
      mime: req(S.STRING(100)),
      bytes: req(S.INTEGER),
      hash: req(S.CHAR(64)),
      paginas_json: req(S.JSON),
      creada_en: req(S.DATE),
      aprobada_en: S.DATE,
      aprobada_por: ref("usuarios", true),
    });
    await q.addIndex("documentos", ["empresa_id", "estado"], {
      name: "documentos_empresa_estado",
    });
    await q.createTable("fragmentos_documento", {
      id: id(),
      documento_id: ref("documentos"),
      ordinal: req(S.INTEGER),
      pagina: S.INTEGER,
      seccion: req(S.STRING(180)),
      texto: req(S.TEXT),
      vector_json: req(S.JSON),
      modelo: req(S.STRING(150)),
    });
    await q.addIndex("fragmentos_documento", ["documento_id", "ordinal"], {
      unique: true,
      name: "fragmento_documento_ordinal",
    });
  },
  async down() {
    throw new Error(
      "No eliminar documentos automáticamente; requiere respaldo y autorización.",
    );
  },
};
