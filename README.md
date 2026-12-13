# Nuevo Origen

## Estado de cierre — actualización 2026-12-13

Orden acordado: terminar n8n, después RAG, agentes, políticas, API y tipo de
cambio; al final, pruebas integrales de producción y accesibilidad. Las secciones
con fechas anteriores describen el estado de esas fechas, no sustituyen la
evidencia consolidada de [TASKS.md](TASKS.md).

El responsable reportó que el workflow productivo de inicio de sesión aparece
verde en n8n y que recibió el correo. Falta confirmar en la instancia publicada
los flujos de bienvenida e invitación aceptada. Los archivos de
`workflows/*.json` son plantillas locales: apuntan a `127.0.0.1` y no se deben
importar directamente a n8n Cloud. La invitación inicial por correo es una ruta
separada que ahora se conecta a Gmail API; requiere despliegue y comprobación
desde Vercel. Los flujos elegidos para la demo difieren de los procesos del
anteproyecto; su equivalencia académica aún debe confirmarse con el profesor.
Ver [workflows/README.md](workflows/README.md).

Los eventos locales antiguos 1–18 y el evento 21 siguen pendientes; no se
procesaron. No representan fallos actuales de la instancia productiva.

## Google Drive para RAG — estado actual

Drive es la biblioteca de originales del RAG. El backend usa una cuenta de
servicio configurada con JSON privado, sincroniza archivos desde carpetas
compartidas y registra borradores para revisión antes de indexar. Los cambios,
retiros o pérdida de acceso se reflejan al pulsar **Sincronizar ahora**; no hay
sincronización periódica. El responsable reportó que cargó en Render el secreto
de la cuenta de servicio y asignó la carpeta global; sincronizó archivos
ficticios y retiró uno de prueba. No se ha incorporado el corpus definitivo ni
se validaron las carpetas privadas productivas. Ver [guía de
configuración local](docs/gobernanza/configurar-drive-rag-local.md), [contrato
API](docs/api/drive.yaml), [ADR 0038](docs/adr/0038-google-drive-para-rag.md)
y [ADR 0039](docs/adr/0039-cuenta-servicio-y-sincronizacion-drive.md).

La integración local con Google Drive fue probada con documentos ficticios:
sincronización, aprobación, cita, cambio de versión, retiro e aislamiento entre
empresas. Esta evidencia local no acredita que Drive ya esté configurado en
producción.

Desde `backend/`, ejecutar `npm run drive:configure` e indicar la ruta del JSON
descargado. El secreto se copia a `.local/secrets/`, excluido de Git; el backend
usa `DRIVE_SERVICE_ACCOUNT_KEY_FILE` en `.env`. Luego ejecutar
`npm run postgres:resume`, `npm run db:migrate:postgres` y `npm run dev`. En
otra terminal, desde `frontend/`, ejecutar `npm run dev`. No compartir el JSON,
subirlo a GitHub o Vercel, ni copiarlo al frontend.

Plataforma B2B de aprovechamiento de materiales. Frontend React + Vite +
JavaScript/JSX, backend Express y persistencia **exclusivamente PostgreSQL con
Sequelize**. Construcción técnica desde cero con el prototipo de AI Studio como
referencia visual; sin reutilización de su código.

## Estadísticas y mapa privado — cambios locales

La ruta `/mi-espacio/mapa` conserva el panel lateral; `/mapa` sigue siendo la
vista pública. El panel se contrae o expande con un botón y recuerda esta
preferencia visual en el navegador. `/mi-espacio/estadisticas` consulta datos
persistidos de la empresa de la sesión o agregados de plataforma autorizados:
publicaciones por estado, actividad mensual, acuerdos y entregas. «Ofertas de
venta con entrega» no implica pago comprobado. Las cifras nunca suman cantidades
de unidades de material incompatibles. No requiere migración adicional.

## Cambios locales en preparación — 2026-12-08

ADR 0036 reorganiza los ocho agentes activos: Nori coordina el especialista
unificado de materiales y los de documentos, seguimiento, moderación,
administración de plataforma, comparación de materiales y soporte. Los
identificadores históricos AG-03, AG-04 y AG-07 no aceptan consultas nuevas.
La comparación usa ofertas publicadas y una fórmula orientativa visible;
no certifica aptitud de materiales.

El mapa público usa OpenStreetMap con ubicaciones provinciales aproximadas de empresas
activas con ofertas publicadas. En administración, «Mapa de empresas» muestra
todas las empresas activas, incluso sin oferta o provincia reconocible, y resume
cantidades por provincia. Nunca muestra la dirección privada ni enlaza un perfil
público inexistente. Durante el registro se elige la provincia pública y se marca
un punto en el mapa, con alternativa de coordenadas por teclado; la dirección
escrita y el punto exacto se guardan como datos privados de la empresa. Para la
base local existente, aplicar `npm run db:migrate:postgres` desde `backend/`
antes de usar el nuevo registro. Las empresas anteriores conservan coordenadas
nulas hasta que se actualicen. El modo oscuro tiene superficies y variantes de
botones revisadas localmente; la aceptación visual integral sigue pendiente.
La referencia USD vigente se consulta desde el backend mediante la API pública
de Hacienda, sin token. Ver [configuración de Hacienda](docs/gobernanza/configurar-hacienda.md).

Los tres [workflows n8n](workflows/README.md) se prepararon para una instancia
local aislada. El backend registra sus eventos en PostgreSQL; el trabajador
se ejecuta por separado y no está desplegado. Las políticas y términos
actualizados en `docs/politicas/` son borradores editoriales, pendientes de
revisión y publicación versionada. El correo de recuperación en Render sigue
deshabilitado según la última comprobación del endpoint público; el acceso
con Google no lo sustituye. Nada de esta entrega está publicado aún.

## Estado productivo — 2026-12-07

Supabase: 50 tablas del sistema, roles/permisos y catálogos iniciales aplicados;
usuario backend separado y conexión Sequelize/TLS verificada. Storage privado
configurado con clave del servidor. Se trasladó una copia verificable de los
datos locales: 50 tablas, 380 filas (6 usuarios y 3 empresas) y un archivo
privado. El respaldo cifrado se restauró previamente en otra base local;
las 50 tablas y 38 secuencias del destino se verificaron. Sesiones y enlaces
temporales de la copia se invalidaron. El origen y la página local siguen sin
cambiar; no hay sincronización continua. Backend Render y frontend Vercel
están desplegados en HTTPS. La página, el proxy y la preparación PostgreSQL
respondieron 200; una cuenta existente pudo entrar y conservar la sesión al
recargar; al cambiar a la segunda empresa vio solo sus datos, según
validaciones manuales del responsable.

Para configurar Storage desde backend: `npm run storage:configure`. Ingreso
oculto, nunca pegar claves aquí ni en VITE_*. Ver [guía de Storage](docs/gobernanza/configurar-storage-supabase.md).
Carga/descarga del archivo trasladado e integridad por hash verificadas;
descarga anónima denegada. Siguen pendientes la revisión exhaustiva de permisos
empresariales por recurso, recuperación productiva de base y bucket, políticas definitivas,
configuración restante, correo productivo y capacidad RAG. El correo de Render
permanece desactivado; las políticas trasladadas son borradores.
El dominio Vercel fue autorizado manualmente en el cliente Google de acceso y
el responsable completó Google Login. El endpoint público de políticas
confirma términos y privacidad como borradores locales. Nori respondió tras
activar en Render la confirmación de
retención cero ya registrada para la misma cuenta Groq. Los metadatos SQL
recientes registran turnos y ejecuciones completados con uso de tokens; RAG y
calidad de los ocho agentes siguen sin validación productiva.

## Antecedente de preparación — 2026-12-04

ADR 0033 prepara TLS PostgreSQL verificado, rol separado, archivos privados en
Supabase, proxy Vercel, límites persistentes y Gmail API de solo envío. No hay
proyectos creados ni despliegue realizado. El SMTP local existente se conserva.
Ver [guía de producción](docs/gobernanza/despliegue-produccion.md) para crear
recursos y [TASKS.md](TASKS.md) para evidencia. El RAG midió un pico local de
504 MiB sin API completa: capacidad en Render Free pendiente de resolver.

Desde backend: `npm run gmail:configure` autoriza el remitente (sin envío);
`npm run mail:check` verifica autorización; `npm run production:check` informa
faltantes sin conexiones; `npm run production:check -- --connect` añade lectura
remota explícita. `npm run production:migrate` requiere `.env.production`
privado completo y destino exclusivo; no usarlo contra la base de desarrollo.
Nunca compartir secretos por chat ni guardarlos en variables VITE_.

## Antecedente de traslado local — 2026-12-03

La base de desarrollo fue trasladada a PostgreSQL local en 127.0.0.1:5433.
Se compararon 43 tablas, 325 registros y un archivo antes de activar la copia.
Las contraseñas de las cuentas se conservaron; las sesiones, tokens de acción
e invitaciones pendientes de la copia se revocaron por seguridad.
MySQL dejó de ser un motor de la aplicación: controlador y comandos retirados,
instancia aislada detenida. Sus datos anteriores se conservaron inactivos para
recuperación; no se modificó MySQL80 ni se borraron bases ajenas.

En esa fecha no había despliegue público. La situación posterior de
Supabase, Render y Vercel está arriba; Drive y workflows n8n productivos
siguen pendientes de configuración y verificación.
Las políticas locales continúan como borradores.

RAG con Groq: **Documentos de mi empresa** y **Documentación de Nuevo Origen**
comparten infraestructura y conservan permisos separados. Cargar no aprueba;
la administración del ámbito autoriza funciones e indexación. Al responder,
Groq puede recibir los fragmentos necesarios. El modelo estático multilingüe
de ADR 0035 genera embeddings en el backend; `rag:setup` prepara sus pesos en
el servidor. La capacidad y el recorrido documental en Render siguen pendientes
de verificación. Ver ADR 0027/0035 y `docs/agentes/rag-local.md`.

Para revisar los ámbitos, entrar como administración empresarial y abrir
**Documentos → Documentos de mi empresa**. Cargar un archivo de prueba marcado
como borrador, seleccionar funciones y aprobarlo después de revisar el contenido.
Preguntar a Nori por ese documento y comprobar sus citas. Desde una segunda empresa
no debe aparecer ni poder descargarse. **Documentación de Nuevo Origen** muestra
solo los documentos globales autorizados; la empresa no puede modificarlos.
La administración de plataforma carga/aprueba esos globales desde su propia cuenta.
Retirar una versión debe impedir nuevas recuperaciones y ocultar respuestas que
dependan de ella. No usar políticas reales como definitivas sin revisión previa.

La evaluación ficticia con Groq detectó respuestas técnicas no respaldadas en
AG-04. Se reforzó su bloqueo; siguen pendientes calidad/abstención y los cuarenta
casos con corpus aprobado. Respuestas rechazadas se muestran como error recuperable,
nunca como recomendaciones validadas. No confundir conexión con calidad de IA.

## Regresiones de esta entrega

Desde `frontend/`: `npm test` y `npm run build`. Desde `backend/`:
`npm run test:postgres` (exclusivamente `nuevo_origen_test`). Las regresiones
incluyen autorización concurrente, búsqueda sin distinguir mayúsculas, respuestas
HTTP no JSON, traducciones de notificaciones y reutilización de vector por consulta
sin omitir revalidaciones de documentos.

Suite de navegador opcional con API ficticia (no sustituye pruebas SQL): requiere
Microsoft Edge y Playwright 1.65.2 en `.local/visual-tools/node_modules/playwright`.
Si falta esa herramienta, desde la raíz se puede preparar por separado con
`npm install --prefix .local/visual-tools --no-save playwright@1.65.2`.
No instala dependencias en la aplicación ni descarga Edge. En una terminal dentro
de `frontend/`: `npm run dev -- --port 5174 --strictPort`; en otra, misma carpeta:
`npm run test:browser`. Probar únicamente el frontend temporal, detenerlo con Ctrl+C.
Artefactos en `.local/browser-regressions/`, ignorados por Git. Para otra ubicación
de Playwright usar `PLAYWRIGHT_MODULE`; `TEST_FRONTEND_URL` solo admite localhost.

Los recursos originales de marca e imágenes se conservan. Las versiones WebP y
480/960 px se regeneran desde la raíz con
`node backend/scripts/optimize-visual-assets.js`; logo derivado sin pérdida.
La interfaz conserva composición y selecciona imágenes según pantalla. Las páginas
se cargan por ruta y muestran estado de carga y opción de recarga ante fallo.

## Iniciar en esta computadora

### Avisos generales

La administración global encuentra **Avisos generales** en su menú privado:
http://127.0.0.1:5173/mi-espacio/avisos-plataforma . Empresas y moderación no
pueden gestionarlos. Todos los usuarios autenticados los reciben en la campanita.

1. Escribir título/mensaje y vencimiento opcional; guardar como borrador.
2. Abrir **Revisar y publicar**. Comprobar la vista previa y marcar confirmación;
   **Publicar para todos** lo publica inmediatamente. Sin esa confirmación no sale.
3. Entrar con dos cuentas empresariales y abrir la campanita. El contenido aparece
   allí; marcar leído en una no modifica la lectura de la otra. Recargar conserva
   esa marca. La actualización usa la consulta periódica existente o abrir el cuadro.
4. Retirar desde administración indicando motivo. En la siguiente consulta deja
   de aparecer y contarse para todos. El vencimiento produce el mismo filtrado.

Mientras está vigente también llega a nuevas cuentas. Los publicados son
inmutables: para corregirlos, retirar y crear otro. No se envían correos, no se
muestran a visitantes y no hay programación de publicaciones futuras.

Migración aditiva `20261203000200-avisos-plataforma.js`, aplicada localmente a
desarrollo y pruebas; conservar historial. Contrato: `docs/api/avisos.yaml`.
Desde `frontend/`, con Vite temporal 5174 y herramientas de navegador descritas
arriba: `npm run test:announcements:browser`. Usa Express real y exclusivamente
PostgreSQL `nuevo_origen_test`; crea cuentas/avisos ficticios y los retira al acabar.
Ejecutarla después de la regresión SQL, no simultáneamente con otros escenarios
que dependan de contar avisos globales. No usa cuentas de desarrollo ni Groq.

### Servidores locales

Desde tres terminales de PowerShell:

1. PostgreSQL aislado:

```powershell
cd "C:\Users\FWD8D\OneDrive\Desktop\Nuevo Origen\backend"
npm run postgres:resume
```

2. Backend:

```powershell
cd "C:\Users\FWD8D\OneDrive\Desktop\Nuevo Origen\backend"
npm run dev
```

3. Frontend:

```powershell
cd "C:\Users\FWD8D\OneDrive\Desktop\Nuevo Origen\frontend"
npm run dev
```

- Inicio: http://127.0.0.1:5173
- Acceso: http://127.0.0.1:5173/acceso
- Soporte: http://127.0.0.1:5173/mi-espacio/soporte
- Nori: http://127.0.0.1:5173/mi-espacio/ia
- Documentos: http://127.0.0.1:5173/mi-espacio/documentos
- Estado de proceso: http://127.0.0.1:3001/api/health
- Conexión PostgreSQL: http://127.0.0.1:3001/api/health/ready

Usar 127.0.0.1 de forma consistente. Vite redirige /api al backend.
Detener frontend/backend con Ctrl+C en sus terminales. PostgreSQL se detiene
desde backend con `npm run postgres:stop`; conserva los datos.

## Instalación nueva y esquema

Node >=22.12.0. Instalar dependencias con `npm ci` en backend y frontend.
Preparar una instancia PostgreSQL exclusiva, con usuarios/bases separados para
desarrollo y pruebas. La instalación local automatizada requiere los binarios
oficiales de PostgreSQL en `.local/postgresql/bin/` (incluidos initdb y pg_ctl);
no se descargan automáticamente ni se instala un servicio Windows.

Con esos binarios, desde backend:

```powershell
npm run postgres:setup
npm run db:configure
npm run auth:configure
npm run db:migrate
npm run db:seed
```

`db:configure` carga las credenciales de la instancia aislada en backend/.env sin
mostrarlas. En una instalación administrada manualmente, completar .env desde
.env.example con credenciales propias de PostgreSQL. Nunca subir .env a Git.
No repetir configuraciones iniciales sobre bases ajenas.
Los scripts postgres:* usan la instancia registrada en .local/postgres-local.json.

Las migraciones vigentes se ejecutan desde backend/migrations-postgres/.
backend/migrations/ conserva definiciones históricas utilizadas por el baseline
PostgreSQL; no son un segundo motor activo ni deben borrarse o modificarse.
La migración 20261203000100-soporte.js agrega casos y respuestas sin purgar datos.
`db:undo` no es un mecanismo de recuperación de datos de negocio.

## Notificaciones

Campanita en cabecera para personas autenticadas, con contador rojo de no leídas.
Abre un cuadro desplegable junto a la campanita, sin oscurecer la página,
con avisos privados, enlaces al recurso y lectura explícita.
Consulta cada 15 segundos mientras la pestaña está visible; no usa WebSockets.
Todo el historial se consulta con paginación dentro del mismo cuadro, sin módulo
independiente. La URL anterior redirige al espacio privado con el cuadro abierto.
Se cierra con otro clic en la campanita, clic afuera, Cerrar o Escape. Abrirlo
no marca automáticamente todo como leído. No se envía correo.

## Soporte

Los integrantes activos consultan los casos de su empresa. Administración de
plataforma con plataforma.configurar atiende todos; moderación no hereda acceso.

Crear un caso con asunto, categoría y descripción. Las respuestas se guardan en
el historial. Plataforma puede indicar atención y resolución; la empresa puede
cerrar o reabrir. Un caso cerrado no admite respuestas hasta su reapertura.
Cambios y avisos se guardan en transacción con auditoría sin el texto privado.
No incluir contraseñas ni claves. Sin adjuntos, correo o tiempos prometidos.

## Accesibilidad

Control en cabecera disponible con o sin sesión: texto normal/grande/muy grande,
mayor contraste, modo oscuro, espaciado, enlaces resaltados, reducción de
movimiento, español/inglés y restablecimiento.
Solo estas preferencias visuales se guardan en localStorage.
Las ventanas permiten Escape y devuelven el foco al botón de apertura.
Mientras notificaciones o accesibilidad estén abiertas, el fondo permanece en
su posición y el contenido del cuadro conserva desplazamiento independiente.
La preferencia de movimiento del sistema también se respeta.

El idioma cambia textos propios de la interfaz y fechas. Los datos empresariales,
mensajes, respuestas de Nori, catálogos editables y documentos conservan su idioma
original. Las políticas no se traducen ni se aceptan nuevamente por cambiar idioma.
Los mensajes dinámicos sin traducción explícita conservan el texto original.

«Lectura en voz alta» lee la selección o el contenido principal visible.
El **icono de altavoz** de la cabecera permite escuchar sin abrir preferencias.
Tiene etiqueta accesible «Escuchar esta página» y permite pausar/continuar cuando
hay una lectura activa. En el espacio privado prioriza la sección
actual y evita repetir el menú lateral. Al seleccionar un fragmento aparece
**Escuchar selección** junto al texto. Seleccionar no
inicia audio ni cambia el foco; el botón admite activación con teclado.
Elegir voz local y velocidad; leer, pausar, continuar y detener. Al cambiar ruta o
idioma se cancela la lectura. No lee contraseñas ni valores de campos, no pide
micrófono, no envía texto a otro servicio y nunca empieza automáticamente.
Si no aparece una voz local del idioma, instalarla en el sistema y reabrir el
navegador. En la prueba de Edge se detectó voz local es-MX; no se detectó una
inglesa local. La disponibilidad y calidad de otras voces requieren revisión.

Para facilitar la distinción visual hay paletas azul/naranja, violeta/turquesa
y neutra, además de foco reforzado. Los estados muestran texto y símbolos, con
bordes distintos: no dependen únicamente de rojo/verde. No se aplican filtros
a fotos o al logo ni se presentan las paletas como corrección clínica del daltonismo.
El selector de perfiles identifica protanopia, deuteranopia, tritanopia y
acromatopsia. Aplica una paleta inicial ajustable; cambiarla manualmente pasa a
Personalizado. El perfil es una preferencia local, no un diagnóstico guardado
en la cuenta. Restablecer preferencias vuelve a Sin perfil y colores de marca.
Las opciones se agrupan por lectura, idioma y ayudas visuales y se restablecen
con el mismo botón de preferencias.
Esto no acredita conformidad WCAG completa ni sustituye lector de pantalla,
contraste medido y revisión integral de todos los recorridos.

## Verificación

Desde backend: `npm run test:postgres`. Exclusivamente nuevo_origen_test.
Desde frontend: `npm test` y `npm run build`.
No ejecutar pruebas sobre desarrollo ni producción.
Resultados y límites vigentes en TASKS.md y
docs/gobernanza/entrega-postgresql-utilidades-2026-12-03.md.

## Respaldo y recuperación

Desde backend: `npm run recovery:backup`, cifrado AES-256-GCM local.
Guardar también de forma segura y separada la clave de recuperación.
`npm run recovery:restore-postgres -- .local/backups/ARCHIVO.enc` restaura en una
base PostgreSQL NUEVA, compara filas y archivos y revoca accesos en la copia.
Nunca sobrescribe una base existente ni activa automáticamente el destino.
Los archivos recuperados quedan en .local/restored-files/; configurarlos y
verificarlos expresamente antes de un cambio de servicio.
Un respaldo local no sustituye un plan productivo externo con restauraciones.

## IA y documentos

Proveedor autorizado Groq/openai/gpt-oss-120b; claves solo en backend.
`npm run groq:configure` y `npm run groq:check` desde backend. Confirmar retención
cero en la cuenta real antes de enviar contexto privado; una variable no la activa.
No compartir claves por chat ni Git.

Nori coordina siete especialistas (ocho agentes en total), recomienda y genera
borradores sin publicar ni aceptar operaciones por cuenta propia.
Documentos PDF con texto, DOCX y TXT privados; aprobación por funciones antes de
consulta. Modelo estático local: `npm run rag:setup` prepara el modelo público autorizado,
después la inferencia es local. Ver docs/agentes/rag-local.md.
Corpus real aprobado, calibración semántica de cuarenta casos y Drive pendientes.
No presentar fixtures técnicos como documentación aprobada o calidad demostrada.

## Referencias

AGENTS.md, PLAN.md, TASKS.md, docs/adr/, docs/api/openapi.yaml y docs/referencias/.
Los ADR aceptados y las evidencias anteriores se conservan como historia.
El README anterior está archivado en
docs/gobernanza/README-historico-antes-postgresql.md; sus comandos MySQL ya no
son instrucciones vigentes.

### Historial y exportación propia (ADR 0029)

En el detalle de una solicitud, el historial muestra 50 eventos y permite
**Cargar más**, sin el antiguo límite de 200. Cada consulta verifica permisos.
En **Mi cuenta → Exportar mis datos**, confirmar la contraseña actual: el JSON
incluye mensajes propios con acceso vigente y metadatos de documentos propios,
además de perfil, aceptaciones, consentimientos y solicitudes de derechos.
No incluye mensajes ajenos, originales de archivos ni historial de IA. Los
originales se descargan desde Documentos según permisos; exportación integral pendiente.
No hay nuevas variables, dependencias o migraciones para esta ampliación.

### Acceso con Google (ADR 0030)

Integración preparada; cliente OAuth creado según confirmación del responsable
y configuración local presente. Acceso real exitoso todavía pendiente de verificar.
Se conserva el acceso con contraseña. GOOGLE_CLIENT_ID vacío mantiene Google
desactivado; no se necesitan secretos de cliente ni contraseñas de Gmail.

Desde backend, después de crear un cliente OAuth web propio:

```powershell
npm run google:configure
npm run dev
```

El comando pide el ID público y lo guarda solo en backend/.env. La guía completa
de consola, orígenes y comprobaciones está en
[configurar acceso con Google](docs/gobernanza/configurar-acceso-google.md).
Las cuentas existentes vinculan Google desde el perfil con contraseña actual;
no se asocian automáticamente por correo. Las nuevas completan empresa,
contraseña propia y aceptaciones. Las invitaciones mantienen su flujo actual.

Migración aditiva PostgreSQL: `20261204000100-acceso-google.js`, tablas
identidades_google y desafios_google. Aplicar con `npm run db:migrate:postgres`
en la instancia local preparada; no ejecutar reinicios ni sync(force).
Pruebas opcionales de UI: `npm run test:google:browser` desde frontend, con Vite
en 5174 y Playwright disponible según las otras suites. Usa SDK/API ficticios;
no acredita acceso real con Google. No se ha desplegado esta integración.

ADR 0031 simplifica la presentación a un botón oficial visible al entrar, sin
preparación manual ni segundo botón. Reiniciar frontend para aplicar el ajuste
de COOP local. La pantalla negra reportada en el selector real sigue pendiente
de comprobar; las pruebas del SDK ficticio no acreditan su resolución.

### Recuperar contraseña y controles compartidos (ADR 0032)

La recuperación está en `/recuperacion` y la nueva contraseña en el enlace
privado `/restablecer#token=...`. Sin servicio configurado se muestran alternativas
disponibles, sin simular correos. Google y el envío de correo son configuraciones
independientes; no se eligió un proveedor SMTP.

Cuando tengas servidor, puerto TLS, credenciales y remitente autorizado, desde backend:

```powershell
npm run mail:configure
npm run mail:check
npm run dev
```

Detener antes el backend que ya esté corriendo. Configuración con credencial
oculta y clave de cifrado local en .env, sin valores en Git. mail:check no envía
mensajes. Worker integrado al backend solo con correo habilitado; prueba real de
bandeja de entrada pendiente. Guía:
[configurar recuperación por correo](docs/gobernanza/configurar-correo-recuperacion.md).
Migración aditiva `20261204000200-correo-recuperacion.js`, sin reinicios de bases.

Los controles comparten variantes principal, secundaria/outline y peligro, foco
y espaciado táctil. Acceso/restablecimiento permiten mostrar u ocultar contraseña.
Prueba de UI desde frontend: `npm run test:recovery:browser` (Vite 5174 y Playwright
preparados como en las otras suites). Usa API ficticia, no acredita envío real
ni revisión manual de todas las pantallas.
