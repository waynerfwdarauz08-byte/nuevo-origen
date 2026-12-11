# ADR 0040: Despliegue del backend, frontend y esquema Drive en producción

- Estado: aceptado por instrucción del responsable.
- Fecha: 2026-12-11.
- Sustituye parcialmente ADR 0039: elimina la prohibición de desplegar el
  código y esquema Drive a producción, sin declarar configurada la integración.

## Contexto

El responsable autorizó subir los cambios actuales a Supabase, Render y Vercel.
ADR 0039 había limitado Drive a desarrollo local hasta cerrar la configuración
productiva. El chequeo de lectura realizado antes de esta decisión verificó TLS,
el rol de aplicación y el bucket privado, pero señaló cuatro tablas ausentes.

## Decisión

- Publicar los cambios de backend y frontend en sus servicios existentes y
  aplicar migraciones PostgreSQL aditivas. No trasladar automáticamente datos,
  asignaciones de carpetas ni documentos de prueba desde la base local.
- Las tablas Drive nuevas deben tener RLS habilitado y acceso de tabla denegado
  a `PUBLIC`, `anon` y `authenticated`. Solo `nuevo_origen_app` recibe DML,
  mediante política del backend; la autorización de usuarios/empresas sigue en
  Express y no se delega al navegador.
- No copiar la clave JSON a Git, Vercel, variables `VITE_*` ni PostgreSQL. Drive
  en producción permanece deshabilitado hasta cargar la clave como archivo
  secreto de Render, compartir las carpetas productivas como Lector y asignar
  cada ámbito mediante la administración autorizada.
- La instancia productiva no recibe los documentos ficticios usados en las
  pruebas locales. La habilitación de Drive requiere confirmar la cuenta de
  servicio, ámbitos global/empresariales, RLS, citas y aislamiento en la URL
  publicada. No habilitar sincronización periódica.
- El despliegue del código no acredita capacidad de embeddings en Render,
  calidad de Groq, entrega de correo, restauración de respaldos ni aceptación
  legal de políticas. Esas verificaciones conservan sus estados separados.

## Consecuencias

Las migraciones `20261211000400-drive-rls` y
`20261211000500-proteger-tablas-territoriales-y-workflows` protegen las tablas
Drive nuevas y tres tablas preexistentes cuyo RLS desactivado detectó el
verificador. Conceden acceso al rol del backend, sin habilitar DML público. La publicación
del código y la aplicación de migraciones no importan documentos. Hasta cargar
el archivo secreto en Render y asignar carpetas, la interfaz productiva debe
indicar que Drive no está configurado y no procesar documentos.

No reescribir ADR 0038 ni 0039. Esta decisión solo modifica el bloqueo de
despliegue; los controles de solo lectura, aprobación, aislamiento y sincronía
manual se conservan.
