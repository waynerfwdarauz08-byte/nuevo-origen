# ADR 0038: Google Drive como origen autorizado del RAG

- Estado: aceptado para desarrollo local.
- Fecha: 2026-12-11.
- Sustituye parcialmente: ADR 0027, que dejaba Drive pendiente; conserva los
  límites de ámbitos, aprobación y recuperación definidos allí.

## Contexto

El responsable decidió que los documentos de referencia de Nuevo Origen y los
documentos de cada empresa deben poder residir en Google Drive y alimentar el
RAG de Nori. La aplicación ya almacena documentos autorizados, crea borradores,
los indexa después de su aprobación y verifica el ámbito al recuperar fragmentos.
La conexión debe conservar ese flujo y no convertir Drive en una fuente que Nori
pueda consultar sin control de permisos.

## Decisión

- Conectar Drive desde el backend con OAuth web y el permiso de solo lectura
  `drive.readonly`. El token de renovación se cifra con AES-256-GCM y su clave
  permanece en el entorno privado del backend.
- El retorno OAuth pasa por el origen del frontend y su proxy `/api`, para
  conservar la cookie de sesión del administrador que inició la autorización.
  En desarrollo, el callback exacto es
  `http://127.0.0.1:5173/api/oauth/drive`.
- Una cuenta administradora de plataforma conecta la unidad autorizada y asigna
  una carpeta global o una carpeta a una empresa activa. La plataforma no lista
  ni importa el contenido de carpetas empresariales.
- La administración empresarial puede listar e importar únicamente su carpeta
  asignada. La pertenencia se resuelve desde la sesión; no se acepta un ID de
  empresa del navegador para consultar o importar contenido privado.
- La importación copia PDF, DOCX o TXT de hasta 5 MiB al almacenamiento privado
  de Nuevo Origen y crea un documento en estado borrador. La administración de
  su ámbito revisa, aprueba las funciones e inicia la indexación. La aprobación
  existente revalida permisos y aplica los controles del RAG.
- La sincronización es manual: una modificación o eliminación en Drive no cambia
  automáticamente la copia importada. Para actualizar, se importa otra versión
  y se retira la anterior siguiendo el procedimiento documental vigente.
- Este alcance no autoriza despliegue, acceso a Drive de producción, lectura o
  escritura de otros archivos, ni el envío de documentos a un proveedor nuevo.
  Nori puede enviar fragmentos autorizados a Groq según ADR 0015 y ADR 0027.

## Consecuencias

La persistencia local requiere tablas técnicas para el token cifrado, desafíos
OAuth de un solo uso y el mapeo único de carpetas. La migración PostgreSQL
`20261211000100-drive-conexion` crea las tablas; `20261211000200-drive-carpeta-global-unica`
impide asignar más de una carpeta global. Se aplican con el migrador local
`npm run db:migrate:postgres`; no se aplican a Supabase ni a otro entorno.

La URI local debe registrarse como URI de redirección autorizada en el cliente
OAuth web de Google. Producción requiere una decisión y configuración separadas
antes de habilitarla, incluyendo el callback HTTPS del sitio publicado, la clave
de cifrado y el tratamiento de datos. La conexión real de cuenta, importación,
aislamiento manual y ejecución productiva siguen pendientes hasta probarse.
