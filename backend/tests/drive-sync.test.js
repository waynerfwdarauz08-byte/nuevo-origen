const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { randomUUID, randomBytes } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

test('Drive sync: aisla ámbitos y retira índices al cambiar, borrar o perder acceso', { skip: process.env.RUN_SQL_TESTS !== '1' }, async () => {
  process.env.NODE_ENV = 'test';
  const env = require('../src/config/env').readConfig();
  assert.equal(env.database.database, 'nuevo_origen_test');
  const cli = path.resolve('node_modules/sequelize-cli/lib/sequelize');
  for (const command of ['db:migrate', 'db:seed:all'])
    execFileSync(process.execPath, [cli, command, '--env', 'test'], { env: process.env, stdio: 'pipe' });

  const m = require('../src/models');
  const [driveRls] = await m.sequelize.query(
    "SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname IN ('drive_conexiones','drive_desafios','drive_carpetas','drive_archivos') AND c.relrowsecurity",
  );
  assert.equal(driveRls.length, 4, 'RLS must be enabled on every Drive table');
  const tag = randomUUID();
  const origin = 'http://127.0.0.1:5173';
  const folderA = `drive_folder_A_${tag}`;
  const folderB = `drive_folder_B_${tag}`;
  const fileA = {
    id: `drive_file_A_${tag}`, name: 'CODIGO-A.txt', mimeType: 'text/plain',
    modifiedTime: '2026-12-11T10:00:00.000Z', version: '1', md5Checksum: 'a'.repeat(32),
  };
  const fileB = {
    id: `drive_file_B_${tag}`, name: 'CODIGO-B.txt', mimeType: 'text/plain',
    modifiedTime: '2026-12-11T10:00:00.000Z', version: '1', md5Checksum: 'b'.repeat(32),
  };
  const remote = new Map([[folderA, [fileA]], [folderB, [fileB]]]);
  const inaccessible = new Set();
  const documentText = ('Ficha ficticia para pruebas aisladas. El material debe estar limpio, seco y sin contaminantes. ' +
    'El código de prueba no representa información comercial real. ').repeat(4);
  const driveService = {
    configured: () => true,
    accountEmail: () => 'drive-test@example.invalid',
    verifyFolder: async (id) => ({ id, nombre: 'Carpeta ficticia' }),
    list: async (id) => {
      if (inaccessible.has(id)) {
        const error = new Error('mock access revoked');
        error.code = 'DRIVE_ACCESS_DENIED';
        throw error;
      }
      return (remote.get(id) || []).map((file) => ({ ...file }));
    },
    supports: (file) => file.name.toLowerCase().endsWith('.txt'),
    download: async (file) => ({ buffer: Buffer.from(documentText), mime: 'text/plain', name: file.name }),
  };
  const security = {
    ...require('../src/config/security').readSecurity({ JWT_SECRET: randomBytes(48).toString('hex') }),
    registerLimit: 100, loginLimit: 100, ipLimit: 300, driveSyncLimit: 20,
  };
  const app = require('../src/app').createApp({ models: m, database: m.sequelize, security, driveService });
  const policies = (await request(app).get('/api/politicas')).body.politicas.map((p) => ({ tipo: p.tipo, version: p.version, aceptada: true }));

  async function post(agent, url, body) {
    const csrfToken = (await agent.get('/api/auth/csrf')).body.csrfToken;
    return agent.post('/api' + url).set('Origin', origin).set('X-CSRF-Token', csrfToken).send(body);
  }
  async function postStatus(agent, url, body, status) {
    const response = await post(agent, url, body);
    assert.equal(response.status, status, JSON.stringify(response.body));
    return response;
  }
  async function register(name) {
    const agent = request.agent(app);
    const email = `drive-sync-${name}-${tag}@example.test`;
    const result = await post(agent, '/auth/registro', {
      empresa: { nombre: `Empresa ficticia Drive ${name} ${tag}`, sector: 'Pruebas', correo_contacto: email, ubicacion_publica: 'Cantón ficticio' },
      usuario: { nombre: 'Administración ficticia', correo: email, password: 'PasswordFicticio_12345' },
      aceptaciones: policies, comunicaciones_opcionales: false,
    });
    assert.equal(result.status, 201, JSON.stringify(result.body));
    return { agent, userId: result.body.usuario.id, companyId: result.body.empresa.id };
  }

  try {
    const a = await register('A');
    const b = await register('B');
    await m.DriveCarpeta.create({ empresa_id: a.companyId, carpeta_id: folderA, configurada_por: a.userId });
    await m.DriveCarpeta.create({ empresa_id: b.companyId, carpeta_id: folderB, configurada_por: b.userId });

    const filesA = await a.agent.get('/api/drive/archivos').expect(200);
    const filesB = await b.agent.get('/api/drive/archivos').expect(200);
    assert.deepEqual(filesA.body.archivos.map((f) => f.nombre), ['CODIGO-A.txt']);
    assert.deepEqual(filesB.body.archivos.map((f) => f.nombre), ['CODIGO-B.txt']);

    const syncA = await postStatus(a.agent, '/drive/sincronizar', {}, 200);
    const syncB = await postStatus(b.agent, '/drive/sincronizar', {}, 200);
    assert.equal(syncA.body.nuevos, 1);
    assert.equal(syncB.body.nuevos, 1);

    const imported = await post(a.agent, '/drive/importar', {
      archivo_id: fileA.id, titulo: 'Documento privado A', version: '1.0', categoria: 'ficha',
    });
    assert.equal(imported.status, 201, JSON.stringify(imported.body));
    const documentId = imported.body.documento.id;
    await b.agent.get(`/api/documentos/${documentId}/archivo`).expect(404);
    const approved = await post(a.agent, `/documentos/${documentId}/aprobar`, { roles: ['administrador_empresa'] });
    assert.equal(approved.status, 200, JSON.stringify(approved.body));
    assert.ok(approved.body.fragmentos > 0);

    remote.set(folderA, [{ ...fileA, version: '2', modifiedTime: '2026-12-11T11:00:00.000Z', md5Checksum: 'c'.repeat(32) }]);
    const changed = await postStatus(a.agent, '/drive/sincronizar', {}, 200);
    assert.equal(changed.body.modificados, 1);
    assert.equal((await m.Documento.findByPk(documentId)).estado, 'retirado');
    assert.equal(await m.FragmentoDocumento.count({ where: { documento_id: documentId } }), 0);

    const reimported = await post(a.agent, '/drive/importar', {
      archivo_id: fileA.id, titulo: 'Documento privado A', version: '2.0', categoria: 'ficha',
    });
    assert.equal(reimported.status, 201, JSON.stringify(reimported.body));
    const secondId = reimported.body.documento.id;
    const secondApproval = await post(a.agent, `/documentos/${secondId}/aprobar`, { roles: ['administrador_empresa'] });
    assert.equal(secondApproval.status, 200, JSON.stringify(secondApproval.body));

    remote.set(folderA, []);
    const deleted = await postStatus(a.agent, '/drive/sincronizar', {}, 200);
    assert.equal(deleted.body.eliminados, 1);
    assert.equal((await m.Documento.findByPk(secondId)).estado, 'retirado');
    assert.equal(await m.FragmentoDocumento.count({ where: { documento_id: secondId } }), 0);

    remote.set(folderA, [{ ...fileA, version: '3', modifiedTime: '2026-12-11T12:00:00.000Z', md5Checksum: 'd'.repeat(32) }]);
    const restored = await postStatus(a.agent, '/drive/sincronizar', {}, 200);
    assert.equal(restored.body.nuevos, 1);
    const third = await post(a.agent, '/drive/importar', {
      archivo_id: fileA.id, titulo: 'Documento privado A', version: '3.0', categoria: 'ficha',
    });
    assert.equal(third.status, 201, JSON.stringify(third.body));
    const thirdId = third.body.documento.id;
    assert.equal((await post(a.agent, `/documentos/${thirdId}/aprobar`, { roles: ['administrador_empresa'] })).status, 200);

    inaccessible.add(folderA);
    const accessRevoked = await postStatus(a.agent, '/drive/sincronizar', {}, 409);
    assert.equal(accessRevoked.body.error.code, 'DRIVE_ACCESS_REVOKED');
    assert.equal((await m.Documento.findByPk(thirdId)).estado, 'retirado');
    assert.equal(await m.FragmentoDocumento.count({ where: { documento_id: thirdId } }), 0);
    const rowsA = await m.DriveArchivo.findAll({ where: { drive_carpeta_id: (await m.DriveCarpeta.findOne({ where: { empresa_id: a.companyId } })).id }, raw: true });
    assert.equal(rowsA[0].estado, 'sin_acceso');
    assert.equal(rowsA[0].documento_id, null);
    assert.deepEqual((await b.agent.get('/api/drive/archivos').expect(200)).body.archivos.map((f) => f.nombre), ['CODIGO-B.txt']);
  } finally {
    await m.sequelize.close();
  }
});
