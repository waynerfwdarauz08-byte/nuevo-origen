const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createDriveService, DRIVE_SCOPE, MAX_BYTES, MAX_FILES } = require('../src/services/drive.service');

function credentialFile(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'nuevo-origen-drive-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'service-account.json');
  fs.writeFileSync(file, JSON.stringify({
    type: 'service_account',
    project_id: 'test-project',
    client_email: 'drive-test@example.invalid',
    private_key: 'test-private-key',
  }));
  return file;
}

function jsonResponse(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function authFactory(calls = []) {
  return (keyFile, scopes) => {
    calls.push({ keyFile, scopes });
    return { getClient: async () => ({ getAccessToken: async () => ({ token: 'mock-access-token' }) }) };
  };
}

test('autentica con cuenta de servicio de solo lectura, verifica carpeta y pagina archivos', async (t) => {
  const keyFile = credentialFile(t);
  const calls = [];
  const requests = [];
  const fetcher = async (url, options) => {
    requests.push({ url: new URL(url), options });
    const parsed = new URL(url);
    if (parsed.pathname.endsWith('/files/folder_test_123')) {
      return jsonResponse({ id: 'folder_test_123', name: 'Documentos de prueba', mimeType: 'application/vnd.google-apps.folder' });
    }
    const pageToken = parsed.searchParams.get('pageToken');
    return jsonResponse(pageToken
      ? { files: [{ id: 'file_two_123', name: 'guia.txt', mimeType: 'text/plain' }] }
      : { files: [{ id: 'file_one_123', name: 'reglas.pdf', mimeType: 'application/pdf' }], nextPageToken: 'page-two' });
  };
  const service = createDriveService({ serviceAccountKeyFile: keyFile }, fetcher, authFactory(calls));

  assert.equal(service.configured(), true);
  assert.equal(service.accountEmail(), 'drive-test@example.invalid');
  assert.deepEqual(await service.verifyFolder('folder_test_123'), { id: 'folder_test_123', nombre: 'Documentos de prueba' });
  assert.deepEqual(await service.list('folder_test_123'), [
    { id: 'file_one_123', name: 'reglas.pdf', mimeType: 'application/pdf' },
    { id: 'file_two_123', name: 'guia.txt', mimeType: 'text/plain' },
  ]);
  assert.deepEqual(calls[0].scopes, [DRIVE_SCOPE]);
  assert.equal(requests.every(({ options }) => options.headers.Authorization === 'Bearer mock-access-token'), true);
  assert.equal(requests.filter(({ url }) => url.pathname.endsWith('/files')).length, 2);
  assert.equal(MAX_FILES, 100);
});

test('valida el tipo de carpeta, extensiones y descarga limitada de Google Drive', async (t) => {
  const keyFile = credentialFile(t);
  const fetcher = async (url) => {
    const parsed = new URL(url);
    if (parsed.pathname.endsWith('/files/folder_test_123'))
      return jsonResponse({ id: 'folder_test_123', name: 'No es una carpeta', mimeType: 'text/plain' });
    if (parsed.pathname.endsWith('/files/google_doc_123/export'))
      return { ok: true, headers: { get: () => '4' }, arrayBuffer: async () => Buffer.from('%PDF') };
    return { ok: true, headers: { get: () => String(MAX_BYTES + 1) }, arrayBuffer: async () => Buffer.alloc(MAX_BYTES + 1) };
  };
  const service = createDriveService({ serviceAccountKeyFile: keyFile }, fetcher, authFactory());

  await assert.rejects(service.verifyFolder('folder_test_123'), { code: 'DRIVE_FOLDER_INVALID' });
  assert.equal(service.supports({ name: 'guia.docx', mimeType: 'application/octet-stream' }), true);
  assert.equal(service.supports({ name: 'tabla.xlsx', mimeType: 'application/octet-stream' }), false);
  const exported = await service.download({ id: 'google_doc_123', name: 'Documento', mimeType: 'application/vnd.google-apps.document' });
  assert.equal(exported.mime, 'application/pdf');
  assert.equal(exported.name, 'Documento.pdf');
  assert.equal(exported.buffer.toString(), '%PDF');
  await assert.rejects(service.download({ id: 'file_test_123', name: 'grande.txt', mimeType: 'text/plain' }), { code: 'DRIVE_FILE_LIMIT' });
  await assert.rejects(service.download({ id: 'file_test_123', name: 'archivo.exe', mimeType: 'application/octet-stream' }), { code: 'DRIVE_FILE_INVALID' });
});

test('rechaza configuración ausente, credencial inválida, IDs inválidos y paginación excesiva', async (t) => {
  const missing = createDriveService({});
  assert.equal(missing.configured(), false);
  assert.equal(missing.accountEmail(), null);
  await assert.rejects(missing.verifyFolder('folder_test_123'), { code: 'DRIVE_NOT_CONFIGURED' });
  await assert.rejects(missing.verifyFolder('bad'), { code: 'DRIVE_FOLDER_INVALID' });
  await assert.rejects(missing.download({ id: 'bad', name: 'guia.txt', mimeType: 'text/plain' }), { code: 'DRIVE_FILE_INVALID' });

  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'nuevo-origen-drive-invalid-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const invalidFile = path.join(directory, 'invalid.json');
  fs.writeFileSync(invalidFile, JSON.stringify({ type: 'user', client_email: 'bad' }));
  const invalid = createDriveService({ serviceAccountKeyFile: invalidFile });
  assert.equal(invalid.configured(), false);

  const keyFile = credentialFile(t);
  const tooMany = createDriveService({ serviceAccountKeyFile: keyFile }, async (url) => {
    const parsed = new URL(url);
    if (parsed.pathname.endsWith('/files/folder_test_123'))
      return jsonResponse({ id: 'folder_test_123', name: 'Carpeta', mimeType: 'application/vnd.google-apps.folder' });
    return jsonResponse({ files: Array.from({ length: MAX_FILES }, (_, index) => ({ id: `file_${index}`, name: `${index}.txt`, mimeType: 'text/plain' })), nextPageToken: 'another-page' });
  }, authFactory());
  await assert.rejects(tooMany.list('folder_test_123'), { code: 'DRIVE_FOLDER_LIMIT' });
});
