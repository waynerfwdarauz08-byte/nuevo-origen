const { Router } = require('express');
const { z } = require('zod');
const { validate } = require('../schemas/identity');
const { IdentityError } = require('../services/identity.service');

module.exports = ({ models, auth, protection, limiter, config, driveService }) => {
  const router = Router();
  const drive = driveService || require('../services/drive.service').createDriveService(config.drive);
  const documents = require('../services/documents.service').createDocumentsService(models);
  const deny = () => { throw new IdentityError(403, 'DRIVE_FORBIDDEN', 'Tu función no permite gestionar Drive.'); };
  const manager = (identity) => identity.company
    ? identity.permissions.includes('documentos.gestionar_acceso')
    : identity.permissions.includes('plataforma.configurar');
  const folderSchema = z.string().regex(/^[a-zA-Z0-9_-]{10,100}$/);
  const fileIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{10,255}$/);
  const sourceState = (row) => ({
    id: row.id,
    documento_id: row.documento_id ? String(row.documento_id) : null,
    estado: row.estado,
    modificado_drive_en: row.modificado_drive_en,
  });

  router.get('/drive/estado', auth, async (req, res) => {
    if (!manager(req.auth)) deny();
    const folderRow = await models.DriveCarpeta.findOne({ where: { empresa_id: req.auth.company?.id || null } });
    res.set('Cache-Control', 'no-store').json({
      configurado: drive.configured(),
      conectado: drive.configured(),
      cuenta_servicio: drive.accountEmail(),
      carpeta_configurada: Boolean(folderRow),
      ultima_sincronizacion: folderRow?.ultima_sincronizacion || null,
    });
  });

  router.get('/drive/empresas', auth, async (req, res) => {
    if (req.auth.company || !req.auth.permissions.includes('plataforma.configurar')) deny();
    const rows = await models.Empresa.findAll({ where: { estado: 'activa' }, attributes: ['id', 'nombre'], order: [['nombre', 'ASC']] });
    res.set('Cache-Control', 'no-store').json({ empresas: rows.map((row) => ({ id: String(row.id), nombre: row.nombre })) });
  });

  router.post('/drive/carpetas', protection.protect, auth, limiter(10), validate(z.object({
    carpeta_id: folderSchema,
    empresa_id: z.coerce.number().int().positive().optional(),
  }).strict()), async (req, res) => {
    if (req.auth.company || !req.auth.permissions.includes('plataforma.configurar')) deny();
    if (!drive.configured()) throw new IdentityError(503, 'DRIVE_NOT_CONFIGURED', 'Falta configurar la cuenta de servicio en el backend.');
    const id = req.validated.carpeta_id;
    const empresaId = req.validated.empresa_id || null;
    if (empresaId && !(await models.Empresa.findOne({ where: { id: empresaId, estado: 'activa' } })))
      throw new IdentityError(404, 'COMPANY_NOT_FOUND', 'No encontramos una empresa activa para esa carpeta.');
    await drive.verifyFolder(id);
    try {
      await models.sequelize.transaction(async (transaction) => {
        const existing = await models.DriveCarpeta.findOne({ where: { empresa_id: empresaId }, transaction, lock: transaction.LOCK.UPDATE });
        if (existing) await existing.update({ carpeta_id: id, configurada_por: req.auth.user.id, ultima_sincronizacion: null }, { transaction });
        else await models.DriveCarpeta.create({ empresa_id: empresaId, carpeta_id: id, configurada_por: req.auth.user.id }, { transaction });
      });
    } catch (error) {
      if (error.name === 'SequelizeUniqueConstraintError')
        throw new IdentityError(409, 'DRIVE_FOLDER_IN_USE', 'Esa carpeta ya está asignada a otro ámbito.');
      throw error;
    }
    res.json({ carpeta_configurada: true, cuenta_verificada: true });
  });

  router.get('/drive/archivos', auth, async (req, res) => {
    if (!manager(req.auth)) deny();
    if (Object.keys(req.query).some((key) => key !== 'ambito') || (req.query.ambito && !['empresa', 'plataforma'].includes(req.query.ambito)))
      throw new IdentityError(400, 'DRIVE_SCOPE_INVALID', 'El ámbito de Drive no es válido.');
    const companyId = req.auth.company?.id || null;
    if (req.auth.company && req.query.ambito && req.query.ambito !== 'empresa') deny();
    if (!req.auth.company && req.query.ambito === 'empresa') deny();
    const folderRow = await models.DriveCarpeta.findOne({ where: { empresa_id: companyId } });
    if (!folderRow) return res.json({ archivos: [], carpeta_configurada: false });
    const [remote, registered] = await Promise.all([
      drive.list(folderRow.carpeta_id),
      models.DriveArchivo.findAll({ where: { drive_carpeta_id: folderRow.id } }),
    ]);
    const states = new Map(registered.map((row) => [row.drive_file_id, sourceState(row)]));
    res.set('Cache-Control', 'no-store').json({
      carpeta_configurada: true,
      archivos: remote.filter((file) => drive.supports(file)).map((file) => ({
        id: file.id,
        nombre: file.name,
        mime: file.mimeType,
        modificado_en: file.modifiedTime || null,
        estado_sincronizacion: states.get(file.id)?.estado || 'sin_sincronizar',
        documento_id: states.get(file.id)?.documento_id || null,
      })),
    });
  });

  router.post('/drive/sincronizar', protection.protect, auth, limiter(config.driveSyncLimit || 5), validate(z.object({}).strict()), async (req, res) => {
    if (!manager(req.auth)) deny();
    if (!drive.configured()) throw new IdentityError(503, 'DRIVE_NOT_CONFIGURED', 'Falta configurar la cuenta de servicio en el backend.');
    const folderRow = await models.DriveCarpeta.findOne({ where: { empresa_id: req.auth.company?.id || null } });
    if (!folderRow) throw new IdentityError(409, 'DRIVE_FOLDER_MISSING', 'Primero asigná la carpeta de Drive de este ámbito.');
    const records = await models.DriveArchivo.findAll({ where: { drive_carpeta_id: folderRow.id } });
    let listed;
    try {
      listed = await drive.list(folderRow.carpeta_id);
    } catch (error) {
      if (error.code === 'DRIVE_ACCESS_DENIED') {
        for (const record of records) {
          if (record.documento_id) {
            const previous = await models.Documento.findByPk(record.documento_id);
            if (previous && previous.estado !== 'retirado') await documents.retire(req.auth, record.documento_id);
          }
          await record.update({ estado: 'sin_acceso', documento_id: null, sincronizado_en: new Date() });
        }
        throw new IdentityError(409, 'DRIVE_ACCESS_REVOKED', 'Drive ya no permite leer esta carpeta. Se retiró su contenido del índice; revisá el acceso de Lector y sincronizá de nuevo.');
      }
      throw error;
    }
    const remote = listed.filter((file) => drive.supports(file));
    const byId = new Map(records.map((record) => [record.drive_file_id, record]));
    const seen = new Set();
    const result = { nuevos: 0, modificados: 0, eliminados: 0, sin_cambios: 0, omitidos: listed.length - remote.length };
    const now = new Date();

    for (const file of remote) {
      seen.add(file.id);
      let record = byId.get(file.id);
      if (!record) {
        record = await models.DriveArchivo.create({
          drive_carpeta_id: folderRow.id, drive_file_id: file.id, nombre: file.name,
          mime: file.mimeType, modificado_drive_en: file.modifiedTime || null,
          drive_version: file.version || null, drive_md5: file.md5Checksum || null,
          estado: 'nuevo', documento_id: null, sincronizado_en: now,
        });
        result.nuevos++;
        continue;
      }
      if (record.estado === 'eliminado' || record.estado === 'sin_acceso') {
        await record.update({ nombre: file.name, mime: file.mimeType, modificado_drive_en: file.modifiedTime || null, drive_version: file.version || null, drive_md5: file.md5Checksum || null, estado: 'nuevo', documento_id: null, sincronizado_en: now });
        result.nuevos++;
        continue;
      }
      const changed = String(record.modificado_drive_en || '') !== String(file.modifiedTime || '') ||
        String(record.drive_version || '') !== String(file.version || '') ||
        String(record.drive_md5 || '') !== String(file.md5Checksum || '');
      if (!changed) {
        await record.update({ sincronizado_en: now });
        result.sin_cambios++;
        continue;
      }
      if (record.documento_id) {
        const previous = await models.Documento.findByPk(record.documento_id);
        if (previous && previous.estado !== 'retirado') await documents.retire(req.auth, record.documento_id);
      }
      await record.update({
        nombre: file.name, mime: file.mimeType, modificado_drive_en: file.modifiedTime || null,
        drive_version: file.version || null, drive_md5: file.md5Checksum || null,
        estado: 'modificado', documento_id: null, sincronizado_en: now,
      });
      result.modificados++;
    }

    for (const record of records) {
      if (seen.has(record.drive_file_id) || record.estado === 'eliminado') continue;
      if (record.documento_id) {
        const previous = await models.Documento.findByPk(record.documento_id);
        if (previous && previous.estado !== 'retirado') await documents.retire(req.auth, record.documento_id);
      }
      await record.update({ estado: 'eliminado', documento_id: null, sincronizado_en: now });
      result.eliminados++;
    }
    await folderRow.update({ ultima_sincronizacion: now });
    res.set('Cache-Control', 'no-store').json({ sincronizado_en: now, ...result });
  });

  router.post('/drive/importar', protection.protect, auth, limiter(10), validate(z.object({
    archivo_id: fileIdSchema,
    titulo: z.string().trim().min(3).max(180),
    version: z.string().trim().min(1).max(40),
    categoria: z.enum(['ficha', 'guia', 'politica']),
  }).strict()), async (req, res) => {
    if (!manager(req.auth)) deny();
    const folderRow = await models.DriveCarpeta.findOne({ where: { empresa_id: req.auth.company?.id || null } });
    if (!folderRow) deny();
    const file = (await drive.list(folderRow.carpeta_id)).find((candidate) => candidate.id === req.validated.archivo_id);
    if (!file || !drive.supports(file)) deny();
    const prior = await models.DriveArchivo.findOne({ where: { drive_carpeta_id: folderRow.id, drive_file_id: file.id } });
    if (prior?.documento_id && prior.estado === 'importado')
      throw new IdentityError(409, 'DRIVE_FILE_ALREADY_REGISTERED', 'Ese archivo ya está registrado. Sincronizá Drive antes de agregar una nueva versión.');
    const downloaded = await drive.download(file);
    const document = await documents.importFromDrive(
      req.auth,
      { titulo: req.validated.titulo, version: req.validated.version, categoria: req.validated.categoria, ambito: req.auth.company ? 'empresa' : 'global' },
      { originalname: downloaded.name, mimetype: downloaded.mime, size: downloaded.buffer.length, buffer: downloaded.buffer },
    );
    const [record] = await models.DriveArchivo.findOrCreate({
      where: { drive_carpeta_id: folderRow.id, drive_file_id: file.id },
      defaults: {
        drive_carpeta_id: folderRow.id, drive_file_id: file.id, nombre: file.name,
        mime: file.mimeType, modificado_drive_en: file.modifiedTime || null,
        drive_version: file.version || null, drive_md5: file.md5Checksum || null,
        estado: 'importado', documento_id: document.documento.id, sincronizado_en: new Date(),
      },
    });
    if (record.documento_id !== document.documento.id || record.estado !== 'importado')
      await record.update({ documento_id: document.documento.id, estado: 'importado', nombre: file.name, mime: file.mimeType, modificado_drive_en: file.modifiedTime || null, drive_version: file.version || null, drive_md5: file.md5Checksum || null, sincronizado_en: new Date() });
    res.status(201).json(document);
  });

  return router;
};
