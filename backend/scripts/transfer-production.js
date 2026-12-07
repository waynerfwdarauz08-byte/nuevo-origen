const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const dotenv = require('dotenv');
const { Sequelize } = require('sequelize');
const recovery = require('../src/services/recovery.service');
const root = path.resolve(__dirname, '../..');
let phase = 'initial';
const hashRows = rows => createHash('sha256').update(rows.map(recovery.canonical).sort().join('\n')).digest('hex');
function prepareSnapshot(original) {
  const copy = structuredClone(original);
  const at = new Date(original.creado_en).toISOString();
  const changed = { sesiones: 0, tokens: 0, invitaciones: 0, desafios_google: 0, correos_pendientes: 0 };
  for (const row of copy.tablas.sesiones?.rows || []) if (!row.revocada_en) { row.revocada_en = at; changed.sesiones++; }
  for (const row of copy.tablas.tokens_accion?.rows || []) if (!row.revocado_en && !row.usado_en) { row.revocado_en = at; changed.tokens++; }
  for (const row of copy.tablas.invitaciones?.rows || []) if (row.estado === 'pendiente') { row.estado = 'revocada'; changed.invitaciones++; }
  for (const row of copy.tablas.desafios_google?.rows || []) if (!row.usada_en) { row.usada_en = at; changed.desafios_google++; }
  for (const row of copy.tablas.correos_recuperacion?.rows || []) if (['pendiente', 'procesando'].includes(row.estado)) {
    row.estado = 'descartado'; row.contenido_cifrado = null; row.bloqueado_hasta = null; row.ultimo_error = 'ENV_MIGRATION'; changed.correos_pendientes++;
  }
  for (const table of Object.values(copy.tablas)) { table.count = table.rows.length; table.hash = hashRows(table.rows); }
  return { snapshot: copy, changed };
}
function initialConfiguration(table) {
  const row = table.rows[0];
  return table.count === 1 && row.id === 1 && row.usuario_dia === 20 && row.empresa_dia === 100 &&
    recovery.canonical(row.agentes_activos) === recovery.canonical(Array.from({ length: 8 }, (_, i) => 'AG-0' + (i + 1)));
}
function buildPlan(source, destination) {
  const names = Object.keys(source.tablas).sort();
  if (recovery.canonical(names) !== recovery.canonical(Object.keys(destination.tablas).sort())) throw Error('SCHEMA_MISMATCH');
  if (recovery.canonical(source.migraciones) !== recovery.canonical(destination.migraciones)) throw Error('MIGRATION_MISMATCH');
  const imported = [], reused = [], conflicts = [];
  for (const name of names) {
    const from = source.tablas[name], to = destination.tablas[name];
    if (recovery.canonical(Object.keys(from.columns).sort()) !== recovery.canonical(Object.keys(to.columns).sort())) throw Error('SCHEMA_MISMATCH');
    if (from.hash === to.hash && from.count === to.count) { reused.push(name); continue; }
    if (!to.count || (name === 'configuracion_ia' && initialConfiguration(to))) imported.push(name);
    else conflicts.push(name);
  }
  return { imported, reused, conflicts };
}
function missingSeeders(source, destination) {
  if (destination.some(name => !source.includes(name))) throw Error('MIGRATION_MISMATCH');
  return source.filter(name => !destination.includes(name));
}
function sequenceNeedsAdjustment(last, maximum, called) {
  return maximum != null && (BigInt(last) < BigInt(maximum) || (BigInt(last) === BigInt(maximum) && !called));
}
async function verifySequences(db, snapshot) {
  let checked = 0, adjusted = 0;
  const q = db.getQueryInterface();
  for (const [name, table] of Object.entries(snapshot.tablas)) {
    if (!table.columns.id?.primary) continue;
    const [sequences] = await db.query('SELECT pg_get_serial_sequence(:table,:field) AS sequence', { replacements: { table: name, field: 'id' } });
    const sequence = sequences[0]?.sequence;
    if (!sequence) continue;
    if (!/^(?:public\.)?[a-z][a-z0-9_]*$/.test(sequence)) throw Error('SCHEMA_MISMATCH');
    const [current] = await db.query('SELECT last_value::text AS value,is_called FROM ' + sequence);
    const [maximum] = await db.query('SELECT MAX(id)::text AS value FROM ' + q.queryGenerator.quoteTable(name));
    if (sequenceNeedsAdjustment(current[0].value, maximum[0].value, current[0].is_called)) {
      await db.query('SELECT setval(CAST(:sequence AS regclass),CAST(:value AS bigint),true)', { replacements: { sequence, value: maximum[0].value } });
      adjusted++;
    }
    checked++;
  }
  return { secuencias_revisadas: checked, secuencias_ajustadas: adjusted };
}
async function transferFiles(snapshot, storage, fetcher, config) {
  let verified = 0;
  for (const file of snapshot.archivos) {
    const bytes = Buffer.from(file.data, 'base64');
    const row = [...(snapshot.tablas.archivos?.rows || []), ...(snapshot.tablas.documentos?.rows || [])].find(r => r.clave_objeto === file.name);
    if (!row || !['uploads', 'documents'].includes(file.folder) || !/^[a-f0-9-]{36}\.(webp|pdf|docx|txt)$/.test(file.name) ||
      bytes.length !== file.bytes || createHash('sha256').update(bytes).digest('hex') !== file.hash || (row.hash_sha256 || row.hash) !== file.hash) throw Error('FILE_INTEGRITY');
    const area = file.folder === 'uploads' ? 'photos' : 'documents';
    try { await storage.put(area, file.name, bytes, row.mime); }
    catch {
      const existing = await storage.read(area, file.name);
      if (createHash('sha256').update(existing).digest('hex') !== file.hash) throw Error('REMOTE_FILE_CONFLICT');
    }
    const downloaded = await storage.read(area, file.name);
    if (downloaded.length !== file.bytes || createHash('sha256').update(downloaded).digest('hex') !== file.hash) throw Error('FILE_INTEGRITY');
    const anonymous = await fetcher(config.url + '/storage/v1/object/public/' + config.bucket + '/' + area + '/' + file.name, { redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (![400, 401, 403, 404].includes(anonymous.status)) throw Error('PUBLIC_DOWNLOAD_NOT_DENIED');
    verified++;
  }
  return verified;
}
async function main() {
  const args = process.argv.slice(2), apply = args.includes('--apply');
  const backup = args.find(a => a.endsWith('.enc'));
  const projectIndex = args.indexOf('--project'), project = args[projectIndex + 1];
  if (!backup || projectIndex < 0 || !/^[a-z0-9]{20}$/.test(project || '')) throw Error('ARGUMENTS');
  const sourceEnv = dotenv.parse(await fs.readFile(path.join(root, 'backend/.env')));
  const targetEnv = dotenv.parse(await fs.readFile(path.join(root, 'backend/.env.production')));
  const readConfig = require('../src/config/env').readConfig;
  const localConfig = readConfig(sourceEnv), targetConfig = readConfig(targetEnv, { migration: true });
  if (localConfig.mode !== 'development' || localConfig.database.host !== '127.0.0.1' || localConfig.database.port !== 5433 || /test|restore_/i.test(localConfig.database.database) ||
      targetConfig.mode !== 'production' || targetConfig.database.username !== 'nuevo_origen_migrador.' + project || targetConfig.database.port !== 5432) throw Error('TARGET_MISMATCH');
  const original = await recovery.load(path.resolve(root, backup));
  if (original.motor !== 'postgres' || Object.keys(original.tablas).length !== 50) throw Error('SCHEMA_MISMATCH');
  const source = new Sequelize(localConfig.database), target = new Sequelize(targetConfig.database);
  try {
    phase = 'source_check';
    const currentSource = await recovery.compare(source, original);
    if (!currentSource.coinciden) throw Error('SOURCE_CHANGED');
    phase = 'destination_check';
    const destination = await recovery.capture(target, { files: false });
    if (recovery.canonical(original.sources) !== recovery.canonical(destination.sources)) throw Error('MIGRATION_MISMATCH');
    const { snapshot, changed } = prepareSnapshot(original);
    const plan = buildPlan(snapshot, destination);
    const seedersToRegister = missingSeeders(snapshot.seeders, destination.seeders);
    if (plan.conflicts.length) throw Error('DESTINATION_CONFLICT');
    const report = { fecha: new Date().toISOString(), proyecto: project, modo: apply ? 'aplicar' : 'plan', tablas: 50, filas_origen: Object.values(original.tablas).reduce((n,t) => n + t.count, 0), tablas_a_importar: plan.imported.length, tablas_coincidentes: plan.reused.length, archivos: original.archivos.length, cambios_acceso_solo_copia: changed, datos_trasladados: false };
    if (apply) {
      const storageConfig = require('../src/config/object-storage').readObjectStorage(targetEnv);
      if (new URL(storageConfig.url).hostname !== project + '.supabase.co' || storageConfig.provider !== 'supabase') throw Error('TARGET_MISMATCH');
      const storage = require('../src/services/object-storage.service').createObjectStorage(storageConfig);
      phase = 'storage_check';
      await storage.verify();
      phase = 'destination_backup';
      report.respaldo_destino = path.relative(root, await recovery.save(destination));
      phase = 'files';
      report.archivos_copiados_y_verificados = await transferFiles(snapshot, storage, fetch, storageConfig);
      const subset = { ...snapshot, seeders: seedersToRegister, tablas: Object.fromEntries(plan.imported.map(name => [name, snapshot.tablas[name]])) };
      phase = 'rows';
      if (plan.imported.length || seedersToRegister.length) await recovery.insert(target, subset, { bootstrapConfiguration: true });
      phase = 'sequences';
      Object.assign(report, await verifySequences(target, snapshot));
      phase = 'comparison';
      const compared = await recovery.compare(target, snapshot);
      if (!compared.coinciden) throw Error('COPY_COMPARISON_FAILED');
      report.datos_trasladados = true;
      report.tablas_comparadas = compared.tablas_comparadas;
      report.coincidencia_copia_segura = true;
      report.usuarios = snapshot.tablas.usuarios.count;
      report.empresas = snapshot.tablas.empresas.count;
      report.origen_conservado = true;
      report.pagina_local_sin_cambiar = true;
      report.sincronizacion_continua = false;
    }
    await fs.writeFile(path.join(root, '.local/supabase-transfer-' + (apply ? 'result' : 'preview') + '.json'), JSON.stringify(report, null, 2), { mode: 0o600 });
    console.log(JSON.stringify(report));
  } finally { await target.close(); await source.close(); }
}
if (require.main === module) main().catch(async error => {
  const dbCode = error.original?.code || error.parent?.code || error.code;
  const safe = /^[A-Z0-9_]{3,45}$/.test(dbCode || '') ? dbCode : 'TRANSFER_FAILED';
  await fs.writeFile(path.join(root, '.local/supabase-transfer-error.json'), JSON.stringify({ fecha: new Date().toISOString(), fase: phase, codigo: safe, tipo: error.name }, null, 2), { mode: 0o600 }).catch(() => {});
  console.error('Fase: ' + phase + '. Codigo: ' + safe + '.');
  const messages = { ARGUMENTS: 'Indicar respaldo .enc y --project; --apply solo despues de revisar el plan.', SOURCE_CHANGED: 'La base local cambio desde el respaldo. Crear y verificar otro respaldo antes de copiar.', DESTINATION_CONFLICT: 'El destino contiene registros diferentes. No se sobrescriben.', TARGET_MISMATCH: 'Origen o destino no coincide con los entornos autorizados.', SCHEMA_MISMATCH: 'Esquemas diferentes: detener sin sobrescribir.', MIGRATION_MISMATCH: 'Migraciones diferentes: detener sin copiar.', REMOTE_FILE_CONFLICT: 'Existe un archivo remoto distinto: no se sobrescribe.', COPY_COMPARISON_FAILED: 'La comparacion final no coincide. Conservar respaldos y revisar antes de activar.', FILE_INTEGRITY: 'La integridad de un archivo no coincide. No se activa la copia.', PUBLIC_DOWNLOAD_NOT_DENIED: 'No se acredito denegacion de descarga publica; detener.' };
  console.error(messages[error.message] || 'Traslado no completado. Originales conservados; no compartir credenciales ni errores SQL privados.');
  process.exitCode = 1;
});
module.exports = { prepareSnapshot, buildPlan, transferFiles, missingSeeders, sequenceNeedsAdjustment };
