# Preparación productiva

## Actualización de liberación — 2026-12-11, ADR 0040

El responsable autorizó desplegar los cambios actuales en Supabase, Render y
Vercel. La comprobación remota de solo lectura verificó TLS del rol runtime y
el bucket privado; el esquema está pendiente porque faltan las tablas
`drive_archivos`, `drive_carpetas`, `drive_conexiones` y `drive_desafios`.
La migración `20261211000400-drive-rls` habilita RLS en esas tablas y concede
DML solo a `nuevo_origen_app`. Antes de ejecutar migraciones debe confirmarse
que el registro productivo y los permisos del migrador están vigentes. No se
habían aplicado cambios al momento de redactar esta actualización inicial.

Ejecución 2026-12-11: las migraciones Drive `20261211000100` a `00400` se
aplicaron en Supabase. El verificador encontró RLS desactivado en tres tablas
anteriores (`cantones`, `provincias`, `eventos_automatizacion`), sin permisos
DML para `anon` ni `authenticated`. La migración aditiva `20261211000500`
habilita RLS, conserva el acceso del backend y revoca el acceso público directo;
el despliegue quedó autorizado tras la verificación posterior.

Resultado final 2026-12-11: cinco migraciones aditivas aplicadas; el chequeo
remoto confirmó las 57 tablas, RLS y denegación de DML a `anon` y
`authenticated`, además de TLS, rol runtime limitado y bucket privado. El
commit `e1111c0` quedó en `main`. Después del push, Render respondió
`ready`/`database: up` y Vercel HTTP 200. No se inspeccionó el SHA en los paneles.
Drive sigue sin activarse en producción: falta el archivo secreto de la cuenta
de servicio en Render y asignar carpetas productivas. No se copiaron documentos
ni asignaciones locales.

Publicar código y esquema no configura Drive: cargar la cuenta de servicio como
archivo secreto de Render, mantenerla fuera de Vercel/Git y configurar en la
aplicación las carpetas globales/empresariales de producción. No copiar los
documentos de prueba ni los IDs de carpetas de la base local. Después, probar
recuperación, aislamiento y citas en la URL publicada antes de declarar activa
la integración.

Base 2026-12-04, ADR 0033. Actualización 2026-12-07: Supabase creado; 11
migraciones y seeders de roles/catálogos aplicados. 50 tablas del sistema y
2 técnicas con RLS activo, sin acceso DML de anon/authenticated. Conexión de
migraciones verificada; usuario runtime nuevo_origen_app creado y verificado
con TLS y modelos Sequelize. DML/secuencias en 50 tablas, RLS con políticas
exclusivas del servicio backend y metadatos de migración inaccesibles al runtime.
Las políticas del servicio no sustituyen las comprobaciones de empresa/permisos
en cada petición API. DB_USER/DB_PASSWORD productivos guardados, sin cambiar .env.
El 2026-12-07 se restauró un respaldo cifrado en una base local separada y se
trasladó una copia a Supabase: 50 tablas/380 filas, 6 usuarios, 3 empresas y un
archivo privado con hash y tamaño comprobados. El acceso público directo al
archivo fue denegado y se cotejaron 38 secuencias. Las sesiones, tokens y
desafíos Google de la copia quedaron invalidados. Origen local intacto; no hay
sincronización continua. Antes del corte, repetir cotejo si hubo escrituras
locales. Render y Vercel ya están desplegados en HTTPS. Página y proxy
respondieron 200; `ready` informó PostgreSQL disponible. El primer intento de
actualizar `APP_ORIGINS` falló por formato inválido. Tras corregirlo, Render
volvió a Live: el origen Vercel pasó CSRF y uno ajeno fue rechazado. El
responsable reportó acceso con cuenta existente y sesión vigente tras recarga;
al cambiar a la segunda empresa vio solo los datos de esta.
Correo productivo continúa desactivado; revisión exhaustiva de permisos, RAG y
recuperación productiva de respaldos siguen pendientes. Ver TASKS.md.
El cliente web Google de acceso ya tiene el origen Vercel y el responsable
completó Google Login. El endpoint
de políticas devuelve ambos documentos como borradores locales de pruebas.
No habilitar onboarding comercial como si esos textos estuvieran aprobados.
Nori mostró indisponibilidad porque Render conservaba
`GROQ_ZDR_CONFIRMED=false`; se comprobó que la clave es la misma de la prueba
local con confirmación del operador y, tras alinear el indicador, el
responsable obtuvo respuesta. SQL registró ejecuciones recientes completas
con uso de tokens, sin revisar contenido. RAG y consentimiento Google
productivo siguen pendientes.
El responsable definió el despliegue actual como demostración académica con
datos ficticios. Los términos de Vercel Hobby limitan el plan a uso personal o
no comercial y contemplan tratamiento de contenido para entrenamiento de IA:
https://vercel.com/legal/terms. No introducir datos privados reales bajo esta
configuración por suposición. Supabase declara cifrado en reposo y TLS; eso no
equivale a cifrado de cada columna por Nuevo Origen:
https://supabase.com/security.
Nunca compartir credenciales, .env o enlaces OAuth en chat/Git.

## Orden para crear y configurar recursos

1. Crear **nuevo-origen** en Supabase Free, exclusivo de esta aplicación. Elegir
   región y guardar contraseña en un gestor privado. Compartir solo nombre y
   URL pública para continuar la guía. No reemplazar bases ocupadas.
2. Obtener conexión directa o pooler **de sesión 5432** y certificado CA. Exigir
   TLS también del pooler a PostgreSQL. No usar 6543 ni desactivar certificados.
3. Copiar `backend/deployment/.env.example` a `backend/.env.production`, ignorado
   por Git. Completar valores privados y secretos nuevos sin cambiar backend/.env.
   `MIGRATION_DB_*` es exclusivo del operador, nunca del servicio Render.
4. Respaldar antes de trasladar datos. Desde backend,
   ejecutar `npm run production:migrate`, que carga `.env.production` explícito
   con NODE_ENV=production. El CLI toma el rol de
   migración separado. No ejecutar seeders indiscriminadamente: revisar datos
   ficticios, políticas borrador y bootstrap antes. Políticas requieren aprobación.
5. Desde backend ejecutar `npm run production:security-sql`. Revisar y aplicar
   como operador el SQL generado en `.local/production-security.sql` al esquema
   exclusivo ya migrado. Generar **no ejecuta** SQL. Dar LOGIN y contraseña privada
   a `nuevo_origen_app`, sin propiedad de tablas ni privilegios administrativos.
   Verificar también SequelizeMeta, SequelizeData y futuras tablas.
   El usuario migrador ya creado no tiene CREATEROLE ni grant option del esquema:
   crear el usuario runtime y otorgar USAGE desde el operador del panel. Aplicar
   permisos de tablas/políticas como su propietario migrador, sin ampliar sus
   privilegios administrativos. El SQL del migrador no se repite si ya existe.
6. Crear bucket **privado** `nuevo-origen-privado`. Solo backend recibe la clave
   secreta de servidor; jamás VITE_. Transferencia de archivos locales y respaldo
   y restauración productiva del bucket siguen pendientes. El archivo local
   existente sí fue copiado y leído con integridad; no borrar originales.
   Para conectar una Secret key actual, usar `npm run storage:configure` desde
   backend; pide la clave oculta y verifica el bucket antes de guardar.
   Ver [guía de Storage](configurar-storage-supabase.md). Nunca enviar sb_secret_
   como Authorization Bearer; el adaptador utiliza apikey para estas claves.
7. Completar Gmail API como indica la sección siguiente. Ejecutar desde backend
   `npm run production:check`. Agregar `-- --connect` solo cuando existan recursos:
   consulta TLS/roles/tablas/RLS/bucket sin escrituras. No acredita despliegue.
8. Crear Web Service **nuevo-origen-api** Render Free, Node, raíz backend,
   build `npm ci && npm run rag:setup`, inicio `npm start`, health `/api/health`.
   Configurar variables productivas privadas sin MIGRATION_DB_*. El directorio
   EMBEDDINGS_MODEL_DIR debe ser el mismo en build y runtime. `rag:setup` descarga
   públicamente la revisión autorizada; runtime offline. Elegir región antes.
   Para el primer arranque, dejar `APP_ORIGINS` vacío: ADR 0034 admite solo
   `RENDER_EXTERNAL_URL` exacta proporcionada por Render. Esto permite salud
   inicial, no acceso empresarial ni correo. No trasladar `MIGRATION_DB_*`.
   El archivo local `.local/render-import.env` contiene solo variables del
   servicio runtime y está ignorado por Git. Importarlo por la opción privada
   «Import from .env» de Render; no pegar su contenido en chats. En la primera
   fase `MAIL_ENABLED=false` hasta disponer de Vercel y verificar los enlaces.
   La prueba local del archivo mostró DB, cookies y Storage configurados; correo
   pendiente de forma intencional. No equivale a prueba de Render.
9. Con URL real del backend, desde frontend:

   ```powershell
   $env:API_BACKEND_ORIGIN = 'https://URL-REAL.onrender.com'
   npm run deploy:configure
   ```

   Revisar y versionar vercel.json generado, sin secretos. Importar frontend en
   Vercel: raíz frontend, Vite, build npm run build, salida dist. Variables de
   **servidor** API_BACKEND_ORIGIN y PROXY_SHARED_SECRET, sin VITE_. El secreto
   coincide con Render. Configurar APP_ORIGINS al origen Vercel exacto y autorizar
   ese origen en Google login. No permitir previews arbitrarias.
   Las dos variables están preparadas localmente en `.local/vercel-import.env`,
   ignorado por Git. Cargarlas como variables privadas de Vercel para producción,
   sin pegar valores en chats. Confirmar el dominio real antes de habilitar el
   correo y las rutas de usuarios.
10. Comprobar recorrido HTTPS: registro con políticas aprobadas, acceso Google
    real, cookies Secure/HttpOnly/SameSite, CSRF, expiración/revocación, aislamiento,
    límites tras reinicio, archivos hasta 5 MiB, permisos de descarga, conservación
    tras redeploy, correo y restauración. Pendiente, no evidencia anticipada.

## Gmail API: autorización del remitente

1. Habilitar **Gmail API** en Google Cloud. Crear cliente OAuth web separado para
   envío; no reemplazar el cliente de acceso Google de empresas.
2. Registrar redirect exacto `http://127.0.0.1:8765/oauth/gmail`. Es callback local
   para autorizar al operador, no URL del frontend productivo.
3. Consentimiento con único scope `https://www.googleapis.com/auth/gmail.send`.
   No lectura/gestión. Cumplir proceso productivo/verificación de Google. En
   aplicaciones externas Testing estos refresh tokens vencen a los siete días;
   una variable local no cambia ese estado. No sortear avisos de seguridad.
4. Desde backend ejecutar `npm run gmail:configure`. Ingresar ID, secreto oculto
   y Gmail remitente: **no la contraseña Gmail ni contraseña de aplicación SMTP**.
   Abrir el enlace privado en navegador y autorizar únicamente el remitente.
   Guarda backend/.env sin mostrar claves; no envía mensajes.
5. Reiniciar backend, ejecutar `npm run mail:check`. Para producción copiar por
   canal privado GMAIL_*, SMTP_FROM, MAIL_TRANSPORT=gmail_api y MAIL_OUTBOX_KEY
   al entorno correcto. No cambiar la clave de la cola con trabajos pendientes
   sin plan de recuperación. El comando comprueba autorización, no entrega.
6. Solicitar recuperación propia, revisar recepción/spam, restablecimiento,
   token de uso único y cierre de sesiones. Repetir en dominio desplegado.
   Prever reautorización/revocación y monitoreo sin cuerpos ni secretos.

## Límites y pendientes

- Render Free duerme tras 15 minutos sin tráfico; el worker se detiene mientras
  duerme y el siguiente acceso arranca en frío. Disco efímero; SMTP 25/465/587
  bloqueado. No prometer disponibilidad continua.
- `npm run rag:benchmark`: inferencia offline ficticia de 384 dimensiones midió
  5980 ms, RSS 503 MiB y pico 504 MiB en Windows. No es medición de Linux/Render ni
  prueba de concurrencia; con API/parsers completos no acredita caber en 512 MB.
  El perfil de memoria compacto medido después dio 4298 ms y 508 MiB RSS/pico;
  tampoco acredita caber. No habilitar RAG productivo por esa comparación.
  Resolver alojamiento/capacidad del RAG antes de habilitarlo. No cambiar proveedor
  o modelo sin decisión. Corpus aprobado, calidad y workflows siguen pendientes.
- Actualización 2026-12-08, ADR 0035: las cifras anteriores corresponden al
  modelo E5 histórico. El motor vigente usa embeddings estáticos de 512
  dimensiones y `rag:setup` descarga la revisión y comprueba sus hashes. En
  Windows, Express y tres consultas ficticias alcanzaron 407 MiB de pico de
  proceso. El build de Render y una respuesta HTTP 200 del backend no prueban
  inferencia RAG en la instancia; verificar allí carga e indexación ficticias,
  memoria, aislamiento y retiro antes de cargar documentos reales.
  La ruta técnica `/api/health/ready` puede informar `process_memory_mib` con
  RSS actual y pico del proceso Node, sin contenido privado. Este dato ayuda a
  comprobar margen en Render; no equivale a la métrica total del contenedor.
- Supabase Free tiene cuotas/pausas: revisar capacidad y respaldo independiente.
  El respaldo local histórico no acredita recuperación productiva de DB/bucket.
- Vercel Hobby es personal no comercial: confirmar encaje académico; no presentar
  operación comercial gratuita como cubierta automáticamente.
- La cola envía recuperación; no acredita correo de invitaciones/notificaciones.
- Políticas definitivas, conservación, monitoreo y restauración son pendientes
  reales, no tareas completadas por documentarlas. No hay purgas autorizadas.

Fuentes oficiales:
[Render Free](https://render.com/docs/free),
[SMTP Render](https://render.com/articles/can-i-send-email-over-smtp-from-render),
[Vercel middleware](https://vercel.com/docs/routing-middleware),
[Vercel Hobby](https://vercel.com/docs/plans/hobby),
[TLS Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement),
[conexión PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres),
[Storage privado](https://supabase.com/docs/guides/storage/buckets/fundamentals),
[Gmail send](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/send),
[OAuth y vigencia](https://developers.google.com/identity/protocols/oauth2/).
