const fs = require('node:fs');
const path = require('node:path');
const { GoogleAuth } = require('google-auth-library');
const { IdentityError } = require('./identity.service');

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
const MAX_FILES = 100;
const MAX_BYTES = 5 * 1024 * 1024;
const fail = (code, message) => { throw new IdentityError(503, code, message); };

function createDriveService(config = {}, fetcher = fetch, authFactory = (keyFile, scopes) => new GoogleAuth({ keyFile, scopes })) {
  const rawPath = config.serviceAccountKeyFile || '';
  const keyFile = rawPath ? path.resolve(rawPath) : '';
  let authClient;

  function credentials() {
    if (!keyFile) fail('DRIVE_NOT_CONFIGURED', 'Falta configurar la cuenta de servicio de Drive.');
    let value;
    try { value = JSON.parse(fs.readFileSync(keyFile, 'utf8')); }
    catch { fail('DRIVE_NOT_CONFIGURED', 'No se puede leer la credencial privada de Drive.'); }
    if (value.type !== 'service_account' || !value.client_email || !value.private_key || !value.project_id)
      fail('DRIVE_CREDENTIAL_INVALID', 'La credencial configurada no es una cuenta de servicio válida.');
    return value;
  }

  function configured() {
    try { credentials(); return true; } catch { return false; }
  }

  function accountEmail() {
    try { return credentials().client_email; } catch { return null; }
  }

  async function accessToken() {
    credentials();
    if (!authClient) {
      const auth = authFactory(keyFile, [DRIVE_SCOPE]);
      authClient = await auth.getClient();
    }
    try {
      const result = await authClient.getAccessToken();
      const token = typeof result === 'string' ? result : result?.token;
      if (!token) fail('DRIVE_AUTH_FAILED', 'Google no emitió un token de acceso para Drive.');
      return token;
    } catch {
      fail('DRIVE_AUTH_FAILED', 'No se pudo autenticar la cuenta de servicio con Google Drive.');
    }
  }

  async function driveGet(resource, query = '') {
    const token = await accessToken();
    const response = await fetcher(`https://www.googleapis.com/drive/v3/${resource}${query ? `?${query}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      if (response.status === 404 || response.status === 403)
        fail('DRIVE_ACCESS_DENIED', 'La cuenta de servicio no tiene acceso de lectura a esa carpeta o archivo.');
      fail('DRIVE_READ_FAILED', 'Google Drive no pudo completar la lectura.');
    }
    return response;
  }

  async function limitedBody(response) {
    const declared = Number(response.headers?.get?.('content-length') || 0);
    if (declared > MAX_BYTES) fail('DRIVE_FILE_LIMIT', 'El archivo supera 5 MiB.');
    if (response.body?.getReader) {
      const reader = response.body.getReader();
      const chunks = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BYTES) {
          await reader.cancel();
          fail('DRIVE_FILE_LIMIT', 'El archivo supera 5 MiB.');
        }
        chunks.push(Buffer.from(value));
      }
      return Buffer.concat(chunks, total);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > MAX_BYTES) fail('DRIVE_FILE_LIMIT', 'El archivo supera 5 MiB.');
    return bytes;
  }

  return {
    configured,
    accountEmail,
    async verifyFolder(folderId) {
      if (!/^[a-zA-Z0-9_-]{10,100}$/.test(folderId)) fail('DRIVE_FOLDER_INVALID', 'Carpeta de Drive no válida.');
      const query = new URLSearchParams({ fields: 'id,name,mimeType,trashed', supportsAllDrives: 'true' });
      const folder = await (await driveGet(`files/${encodeURIComponent(folderId)}`, query.toString())).json();
      if (folder.trashed || folder.mimeType !== 'application/vnd.google-apps.folder')
        fail('DRIVE_FOLDER_INVALID', 'El ID no corresponde a una carpeta activa de Drive.');
      return { id: folder.id, nombre: folder.name };
    },
    async list(folderId) {
      await this.verifyFolder(folderId);
      const files = [];
      let pageToken;
      do {
        const query = new URLSearchParams({
          q: `'${folderId}' in parents and trashed = false`,
          fields: 'nextPageToken,files(id,name,mimeType,modifiedTime,size,md5Checksum,version,webViewLink)',
          pageSize: '100',
          supportsAllDrives: 'true',
          includeItemsFromAllDrives: 'true',
        });
        if (pageToken) query.set('pageToken', pageToken);
        const page = await (await driveGet('files', query.toString())).json();
        files.push(...(page.files || []));
        if (files.length > MAX_FILES || (page.nextPageToken && files.length >= MAX_FILES))
          fail('DRIVE_FOLDER_LIMIT', 'La carpeta supera 100 archivos. Dividila en carpetas más pequeñas.');
        pageToken = page.nextPageToken;
      } while (pageToken);
      return files;
    },
    supports(file) {
      const ext = path.extname(file.name || '').toLowerCase();
      return ['.pdf', '.docx', '.txt'].includes(ext) || file.mimeType === 'application/vnd.google-apps.document';
    },
    async download(file) {
      if (!file || !/^[a-zA-Z0-9_-]{10,255}$/.test(file.id || '')) fail('DRIVE_FILE_INVALID', 'Archivo de Drive no válido.');
      const googleDoc = file.mimeType === 'application/vnd.google-apps.document';
      const extension = googleDoc ? '.pdf' : path.extname(file.name).toLowerCase();
      const mime = googleDoc ? 'application/pdf' : ({ '.pdf': 'application/pdf', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.txt': 'text/plain' })[extension];
      if (!mime) fail('DRIVE_FILE_INVALID', 'Solo se admiten PDF, Word, texto y Documentos de Google.');
      const query = googleDoc ? new URLSearchParams({ mimeType: 'application/pdf' }).toString() : 'alt=media';
      const resource = googleDoc
        ? `files/${encodeURIComponent(file.id)}/export`
        : `files/${encodeURIComponent(file.id)}`;
      const buffer = await limitedBody(await driveGet(resource, query));
      return { buffer, mime, name: googleDoc ? `${file.name}.pdf` : file.name };
    },
  };
}

module.exports = { createDriveService, DRIVE_SCOPE, MAX_FILES, MAX_BYTES };
