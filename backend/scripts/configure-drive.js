const fs = require('node:fs/promises');
const path = require('node:path');
const readline = require('node:readline');
const dotenv = require('dotenv');
const { updateEnv } = require('./configure-groq');

async function configure() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error('TTY_REQUIRED');
  const envFile = path.resolve(__dirname, '../.env');
  const initial = await fs.readFile(envFile, 'utf8');
  const current = dotenv.parse(initial);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true, historySize: 0 });
  const ask = (question) => new Promise((resolve) => rl.question(question, (answer) => resolve(answer.trim().replace(/^"|"$/g, ''))));
  let createdTarget = false;
  const target = path.resolve(__dirname, '../../.local/secrets/drive-service-account.json');
  try {
    console.log('Configuración local de la cuenta de servicio Drive. No se enviará ningún archivo a Google.');
    console.log('Pegá la ruta del archivo JSON descargado de Google Cloud. La clave no se imprimirá.');
    const source = path.resolve(await ask('Ruta completa del JSON: '));
    const stat = await fs.stat(source);
    if (!stat.isFile() || stat.size < 100 || stat.size > 64 * 1024) throw Error('INVALID_JSON');
    const raw = await fs.readFile(source, 'utf8');
    const credentials = JSON.parse(raw);
    if (credentials.type !== 'service_account' || !credentials.project_id || !credentials.client_email || !credentials.private_key?.includes('PRIVATE KEY'))
      throw Error('INVALID_JSON');
    await fs.mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
    const previous = await fs.readFile(target).catch(() => null);
    if (previous && previous.equals(Buffer.from(raw))) {
      console.log('La credencial ya está guardada en .local/secrets; no se reescribió.');
    } else {
      if (previous) {
        const replace = await ask('Ya existe una credencial local. ¿Reemplazarla? Escribí SI para confirmar: ');
        if (replace !== 'SI') throw Error('CANCELLED');
      }
      await fs.writeFile(target, raw, { mode: 0o600 });
      createdTarget = !previous;
      await fs.chmod(target, 0o600).catch(() => {});
    }
    const contentNow = await fs.readFile(envFile, 'utf8');
    if (contentNow !== initial) throw Error('ENV_CHANGED');
    const relative = path.relative(path.resolve(__dirname, '..'), target).replace(/\\/g, '/');
    await fs.writeFile(envFile, updateEnv(initial, {
      DRIVE_SERVICE_ACCOUNT_KEY_FILE: relative,
      DRIVE_CLIENT_ID: '',
      DRIVE_CLIENT_SECRET: '',
      DRIVE_REDIRECT_URI: '',
      DRIVE_TOKEN_ENCRYPTION_KEY: '',
    }), { mode: 0o600 });
    console.log('Cuenta de servicio configurada localmente. El JSON quedó en .local/secrets (excluido de Git).');
    console.log(`Correo de la cuenta para compartir carpetas: ${credentials.client_email}`);
    console.log('No se comprobó aún el acceso real a Drive; eso se verifica desde la aplicación al asignar una carpeta.');
  } catch (error) {
    if (createdTarget) await fs.unlink(target).catch(() => {});
    if (error.message === 'INVALID_JSON') console.error('El archivo no parece ser una credencial JSON válida de cuenta de servicio; no se guardó.');
    else if (error.message === 'ENV_CHANGED') console.error('backend/.env cambió mientras se configuraba; no se actualizó. Volvé a ejecutar el comando.');
    else if (error.message !== 'CANCELLED') console.error('No se completó la configuración. No compartas el archivo JSON ni su contenido.');
    process.exitCode = 1;
  } finally {
    rl.close();
  }
}

if (require.main === module) configure();
module.exports = { configure };
