import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const definitions = [
  ['bienvenida', 'Bienvenida tras registro confirmado', '7f61f4c1-bc0a-4de9-9db4-e7896a150001'],
  ['inicio_sesion', 'Aviso tras inicio de sesión confirmado', '7f61f4c1-bc0a-4de9-9db4-e7896a150002'],
  ['invitacion_aceptada', 'Aviso tras aceptación de invitación', '7f61f4c1-bc0a-4de9-9db4-e7896a150003'],
];
for (const [type, name, webhookId] of definitions) {
  const workflow = {
    name,
    nodes: [
      {
        parameters: { httpMethod: 'POST', path: `nuevo-origen-${type.replaceAll('_', '-')}`, responseMode: 'lastNode', options: {} },
        id: `${type}-webhook`, webhookId, name: 'Evento confirmado', type: 'n8n-nodes-base.webhook', typeVersion: 2.1, position: [220, 300],
      },
      {
        parameters: {
          method: 'POST', url: 'http://127.0.0.1:3001/api/workflows/entregar',
          sendBody: true, specifyBody: 'json', jsonBody: '={{ $json.body }}',
          options: { timeout: 30000 },
        },
        id: `${type}-deliver`, name: 'Entregar correo desde backend', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [480, 300],
      },
    ],
    connections: { 'Evento confirmado': { main: [[{ node: 'Entregar correo desde backend', type: 'main', index: 0 }]] } },
    settings: { executionOrder: 'v1', saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none', saveManualExecutions: false },
    active: false,
    pinData: {},
    tags: [],
  };
  fs.writeFileSync(path.join(here, `${type}.json`), JSON.stringify(workflow, null, 2) + '\n');
}
