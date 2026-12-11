# ADR 0039: Cuenta de servicio y sincronización de Google Drive

- Estado: aceptado por instrucción del responsable y conforme al anteproyecto.
- Fecha: 2026-12-11.
- Sustituye parcialmente ADR 0038: reemplaza OAuth de usuario y la importación
  como flujo único. ADR 0038 se conserva como historial; sus controles de
  ámbitos y aprobación siguen vigentes.

## Contexto

El anteproyecto, sección 11.3, define una cuenta de servicio con lectura mínima,
carpetas autorizadas y credenciales privadas en el backend. La persona
responsable creó una cuenta de servicio y compartió con ella una carpeta como
Lector. ADR 0038 había preparado OAuth interactivo de una cuenta humana e
importación manual, que no cumple ese mecanismo ni detecta cambios/eliminaciones
en Drive.

## Decisión

- El backend autentica Google Drive API mediante una cuenta de servicio y el
  alcance `drive.readonly`. No solicita consentimiento de una cuenta personal,
  no usa callback web, Client ID OAuth ni refresh token.
- En desarrollo, la clave JSON se copia a `.local/secrets/`, excluido de Git.
  El backend recibe únicamente su ruta privada en
  `DRIVE_SERVICE_ACCOUNT_KEY_FILE`. Producción requiere configurar la clave como
  archivo secreto del servicio antes de habilitar Drive; no se publica ni se
  copia a Vercel.
- La cuenta de servicio no recibe roles IAM del proyecto. Cada carpeta que el
  backend deba leer se comparte explícitamente con su correo como Lector. No se
  habilita delegación de dominio. Las carpetas globales y empresariales se
  asignan a ámbitos distintos en PostgreSQL; el backend deriva la empresa de la
  sesión y nunca acepta un ámbito empresarial libre para leer archivos.
- Drive es la biblioteca y fuente de las versiones originales. Nuevo Origen
  conserva metadatos y texto extraído en PostgreSQL, vectores para recuperación
  y una copia privada del archivo para revisión/cita y consistencia de versión.
  La carga de documentos nuevos se realiza en Drive; la interfaz no ofrece carga
  local directa.
- La acción **Sincronizar ahora** compara archivos compatibles directamente
  contenidos en la carpeta asignada. Registra novedades, detecta cambios y
  retiros y guarda fecha de sincronización. Un cambio invalida los fragmentos de
  la versión anterior; una eliminación o pérdida de acceso también retira los
  fragmentos antes de responder a una sincronización posterior. Si la carpeta
  pierde acceso, su corpus se retira del índice en el siguiente intento de
  sincronización.
- Los archivos nuevos o modificados se seleccionan desde Drive, se extraen y
  crean como borradores. La administración de su ámbito debe clasificarlos,
  asignar roles permitidos y aprobarlos antes de indexar. No se publica ni se
  aprueba automáticamente contenido de Drive. Se aceptan PDF, DOCX, TXT y
  Google Docs exportados a PDF; no se procesa OCR ni Google Sheets.
- La sincronización es manual en esta etapa local; no hay notificaciones push ni
  tarea periódica. La última sincronización queda visible. Fallos de Drive no
  deben interpretarse como una sincronización exitosa.
- Se conserva el índice vectorial actual con modelo/versión registrados. La
  propuesta Qdrant del anteproyecto no se considera implementada por esta
  decisión; su adopción y capacidad productiva quedan pendientes de conciliación.

## Persistencia y migraciones

La migración `20261211000300-drive-sincronizacion` agrega la fecha de última
sincronización y el registro por archivo de Drive, con su versión, metadatos,
estado y documento asociado. Las tablas OAuth creadas por ADR 0038 se conservan
sin uso retroactivo ni borrado automático de posibles datos. La migración nueva
es aditiva y solo se aplicará en PostgreSQL local mediante
`npm run db:migrate:postgres`; no se ejecuta en Supabase ni Render.

## Consecuencias y pendientes

La comprobación real requiere que la persona configure localmente el JSON con
`npm run drive:configure`, confirme el correo de la cuenta de servicio, asigne
una carpeta compartida y ejecute la sincronización. Siguen pendientes la prueba
con una cuenta Drive real, importación/aprobación, cambios y eliminaciones,
aislamiento entre empresas, actualización periódica, despliegue productivo,
RLS, evaluación semántica y verificación de capacidad del índice.

Google recomienda cuentas de servicio para acceso servidor-a-servidor y
compartir archivos/carpeta concretos cuando se necesita acceso a recursos
específicos, sin delegación amplia. La clave privada debe guardarse en el
backend como secreto.
