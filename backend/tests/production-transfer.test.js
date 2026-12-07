const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { prepareSnapshot, buildPlan, transferFiles } = require('../scripts/transfer-production');
test('traslado: metadatos existentes no se duplican y secuencias no retroceden ni pierden BIGINT', () => {
  const { missingSeeders, sequenceNeedsAdjustment } = require('../scripts/transfer-production');
  assert.deepEqual(missingSeeders(['roles.js', 'catalogos.js', 'politicas.js'], ['roles.js', 'catalogos.js']), ['politicas.js']);
  assert.deepEqual(missingSeeders(['roles.js'], ['roles.js']), []);
  assert.throws(() => missingSeeders(['roles.js'], ['ajeno.js']), /MIGRATION_MISMATCH/);
  assert.equal(sequenceNeedsAdjustment('10', '9', true), false);
  assert.equal(sequenceNeedsAdjustment('10', '10', false), true);
  assert.equal(sequenceNeedsAdjustment('9007199254740992', '9007199254740993', true), true);
  assert.equal(sequenceNeedsAdjustment('1', null, false), false);
});
test('traslado: revoca accesos solo en la copia y evita reenvios de correo, conservando perfiles', () => {
  const original = { creado_en: '2026-12-07T00:00:00.000Z', tablas: {
    usuarios: { rows: [{ id: '1', password_hash: 'hash-ficticio' }] }, sesiones: { rows: [{ revocada_en: null }] },
    tokens_accion: { rows: [{ revocado_en: null, usado_en: null }] }, invitaciones: { rows: [{ estado: 'pendiente' }] },
    desafios_google: { rows: [{ usada_en: null }] }, correos_recuperacion: { rows: [{ estado: 'pendiente', contenido_cifrado: 'ficticio', bloqueado_hasta: 'ficticio' }] },
  } };
  const { snapshot, changed } = prepareSnapshot(original);
  assert.equal(original.tablas.sesiones.rows[0].revocada_en, null);
  assert.deepEqual(snapshot.tablas.usuarios.rows, original.tablas.usuarios.rows);
  assert.equal(snapshot.tablas.sesiones.rows[0].revocada_en, original.creado_en);
  assert.equal(snapshot.tablas.correos_recuperacion.rows[0].estado, 'descartado');
  assert.equal(snapshot.tablas.correos_recuperacion.rows[0].contenido_cifrado, null);
  assert.deepEqual(Object.values(changed), [1, 1, 1, 1, 1]);
  assert.equal(snapshot.tablas.usuarios.count, 1);
});
const table = (rows, hash) => ({ rows, count: rows.length, hash, columns: { id: {} } });
test('traslado: reutiliza referencias identicas y rechaza destino ocupado diferente', () => {
  const source = { migraciones: ['a'], tablas: { roles: table([{ id: 1 }], 'same'), usuarios: table([{ id: 1 }], 'user') } };
  const destination = { migraciones: ['a'], tablas: { roles: table([{ id: 1 }], 'same'), usuarios: table([], 'empty') } };
  assert.deepEqual(buildPlan(source, destination), { imported: ['usuarios'], reused: ['roles'], conflicts: [] });
  destination.tablas.usuarios = table([{ id: 9 }], 'other');
  assert.deepEqual(buildPlan(source, destination).conflicts, ['usuarios']);
  assert.throws(() => buildPlan(source, { ...destination, migraciones: ['b'] }), /MIGRATION_MISMATCH/);
});
test('traslado: carga sin sobrescribir, verifica SHA y deniega URL publica; no elimina objetos', async () => {
  const data = Buffer.from('archivo-ficticio-solo-en-prueba-aislada'), name = '12345678-1234-1234-1234-123456789abc.txt';
  const hash = createHash('sha256').update(data).digest('hex');
  const snapshot = { archivos: [{ folder: 'documents', name, hash, bytes: data.length, data: data.toString('base64') }], tablas: { documentos: { rows: [{ clave_objeto: name, hash, mime: 'text/plain' }] } } };
  let puts = 0;
  const storage = { put: async () => { puts++; }, read: async () => data };
  assert.equal(await transferFiles(snapshot, storage, async () => new Response(null, { status: 404 }), { url: 'https://example.supabase.co', bucket: 'privado' }), 1);
  assert.equal(puts, 1);
  const conflict = { put: async () => { throw Error('exists'); }, read: async () => Buffer.from('otro') };
  await assert.rejects(transferFiles(snapshot, conflict, async () => new Response(), { url: 'https://example.supabase.co', bucket: 'privado' }), /REMOTE_FILE_CONFLICT/);
  await assert.rejects(transferFiles(snapshot, storage, async () => new Response(), { url: 'https://example.supabase.co', bucket: 'privado' }), /PUBLIC_DOWNLOAD_NOT_DENIED/);
});
