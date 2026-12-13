# PLAN.md — Plan de implementación

## Estado vigente y orden de cierre — 2026-12-13

Esta sección prevalece sobre las notas fechadas anteriores, que se conservan
como historial y evidencia del estado de cada fecha.

- **n8n:** el responsable confirmó que el profesor pidió precisamente los tres
  workflows de bienvenida, inicio de sesión e invitación aceptada. Reportó que
  los tres están publicados, reciben eventos del sitio, muestran ejecuciones
  verdes y entregan los correos. Se consideran verificados para esa consigna,
  como evidencia manual reportada por el responsable.
- **Drive/RAG:** el responsable reportó sincronización/aprobación de documentos
  ficticios, citas de Nori, invalidación de versiones retiradas y aislamiento
  entre empresas. Registrar el entorno exacto al cerrar las pruebas integrales;
  no reimportar documentos ficticios retirados.
- **Agentes:** están definidos ocho agentes activos según ADR 0036. La guía
  anterior de Nori/RAG se actualizó y la matriz de 40 casos está preparada en
  `docs/agentes/evaluacion-40-casos.md`. La evaluación semántica manual y el
  umbral del anteproyecto siguen pendientes. Una prueba manual de AG-02 encontró
  consejos técnicos no respaldados; el prompt y un bloqueo backend se corrigieron
  localmente y su prueba unitaria pasó 4/4. Falta repetir el caso con el cambio
  desplegado; no se actualizó producción. La pregunta «¿Qué te pregunté justo
  antes?» también heredó por error la respuesta de AG-10; se corrigió localmente
  la clasificación y el recuerdo de la última pregunta ahora se responde desde
  el turno anterior del mismo chat. Falta prueba integrada y verificación tras
  desplegar. La frase «revisa uno de mis materiales» tampoco
  abría la selección de ofertas; se amplió localmente su enrutamiento a AG-02.
  «Revisar los datos de mi oferta Plastico 4K» se había enviado a AG-08, que
  solo consulta borradores; se estrechó esa regla para distinguirla de AG-02.
  Al seleccionar la oferta, la respuesta generativa falló con un error general
  de validación; se añadió un resumen determinista de ficha con los campos
  autorizados y cita. «¿Para qué sirve la sección Materiales?» también se
  orienta ahora directamente a AG-01. Las correcciones locales requieren
  repetición manual tras desplegar; el mensaje general no identifica la causa
  interna exacta del rechazo anterior.
- **Orden acordado:** (1) evaluar agentes; (2) revisar políticas; (3) cerrar API
  y tipo de cambio; (4) realizar pruebas integrales de producción y accesibilidad.
  La revisión final de empresas y documentos ficticios queda para esa última etapa.
- No afirmar que la evaluación de agentes, políticas, tipo de cambio o pruebas
  integrales estén completas hasta contar con evidencia correspondiente.

Actualización 2026-12-11, ADR 0039: se reemplaza OAuth de usuario de ADR 0038
por cuenta de servicio con clave JSON privada en backend. El código incorpora
configuración local, verificación de carpetas compartidas, registro de archivos
por ámbito y sincronización manual de altas, cambios, retiros y pérdida de
acceso. Drive conserva los originales; nuevos o modificados pasan por revisión
y aprobación antes de indexarse. Verificación posterior del 2026-12-11: la
credencial JSON existe en `.local/secrets/`, su ruta está configurada, Google
emitió un token de solo lectura y la carpeta global respondió con un archivo
compatible. PostgreSQL local contiene la tabla y el registro de Drive. Aún falta
ejecutar la sincronización autenticada desde Documentos, probar cambios/retiros
y aislamiento con dos empresas y repetir la cita RAG bajo esta cuenta de
servicio. La sincronización periódica, evaluación RAG y configuración productiva
siguen pendientes. No se tocó Supabase ni Render.

Actualización 2026-12-09, ADR 0036: se prepara localmente el catálogo de
ocho agentes reorganizados, mapa provincial ficticio, consulta Hacienda
sin token y tres workflows n8n con cola SQL. El siguiente
cierre requiere pruebas finales de regresión, revisión visual y documentos
coherentes. No desplegar esta rama mientras el correo de recuperación de
Render siga sin confirmación y los workflows no tengan alojamiento y entrega
real verificados. Política de conservación, texto legal final y corpus
académico siguen pendientes. Ver TASKS.md para evidencia diferenciada.

Fecha base: 2026-11-24
Actualización 2026-12-08: ADR 0035 adopta en desarrollo un motor de embeddings
estático multilingüe de 512 dimensiones para reducir memoria en Render Free.
La evaluación local con Express midió 299 MiB RSS muestreado y 4/4
recuperaciones ficticias; el benchmark de proceso midió 411 MiB de pico;
pruebas focalizadas de documentos pasaron 15/15. El modelo anterior E5 queda
en los ADR y registros históricos. No hay corpus productivo; faltan medición
Linux/Render, recorrido remoto con documento ficticio y evaluación de calidad.
Actualización 2026-12-07: Render y Vercel creados en plan gratuito.
`https://nuevo-origen.vercel.app/` responde por HTTPS; proxy y PostgreSQL
devuelven estado 200/ready. CSRF acepta el origen Vercel y rechaza uno ajeno.
El responsable reportó acceso de cuenta existente y sesión tras recarga, y
después cierre de sesión, acceso con la otra empresa y datos propios visibles.
Correo productivo sigue desactivado; aislamiento empresarial en el sitio,
Google OAuth productivo, capacidad RAG, políticas definitivas y recuperación
productiva permanecen pendientes. Ver TASKS.md.
El cliente web Google tiene el origen Vercel agregado según el responsable;
el selector abrió, sin completar login. La consulta pública confirmó términos
y privacidad como borradores locales de pruebas, sin aprobación final.
El responsable definió el despliegue Hobby como demostración académica con
cuentas controladas y datos ficticios; uso comercial no autorizado por esa
confirmación. Contraseñas/sesiones verificadas solo mediante formatos agregados
de hashes, sin valores; cifrado de campos individuales no se presume.
Actualización posterior: el responsable completó Google Login en Vercel.
Nori quedó operativo tras alinear `GROQ_ZDR_CONFIRMED` en Render con su
confirmación previa en la misma cuenta; prueba manual de saludo y metadatos
recientes de ejecuciones completadas con tokens. No cierra RAG, calidad de
agentes ni estado productivo del consentimiento Google.
Actualización 2026-12-07: proyecto Supabase creado y acceso exclusivo de migración
verificado realmente con TLS y Sequelize (nuevo_origen_migrador). Posteriormente
se aplicaron 11 migraciones: 50 tablas del sistema y 2 técnicas, RLS activo y
acceso directo anon/authenticated retirado. Roles/permisos y catálogos iniciales
cargados sin políticas o cuentas de demostración. Usuario runtime nuevo_origen_app
creado por el responsable y verificado por el agente con TLS y modelos Sequelize;
50 políticas de acceso del servicio backend, permisos DML/secuencias y metadatos
de migración separados. Configuración productiva guardada sin activar en desarrollo.
Correo/recuperación Gmail API validados
manualmente por el responsable; consentimiento productivo pendiente.
Storage privado verificado con secret key. Copia de 50 tablas/380 filas y un
archivo trasladada a Supabase con respaldo cifrado, ensayo de restauración,
integridad del archivo y cotejo de 38 secuencias. Sesiones, tokens y desafíos
temporales invalidados solo en la copia. El origen y la configuración local no
cambiaron; no existe sincronización continua ni despliegue HTTPS. Siguientes
pasos: secretos/orígenes productivos, Render/Vercel y recorrido completo.
Ver evidencia TASKS.md.

Actualización productiva 2026-12-04, ADR 0033: el responsable autoriza preparar
Vercel/Render/Supabase, inicialmente gratuitos, y Gmail API solo envío. Aún no
existen proyectos. Se conserva desarrollo separado. Crear recursos, configurar
secretos/TLS/roles/bucket, aplicar migraciones y verificar recorridos HTTPS antes
de declarar publicación. RAG completo condicionado a capacidad real: inferencia
local de E5 midió pico 504 MiB sin Express. Políticas, corpus, n8n y recuperación
productiva mantienen pendientes. Ver guía de despliegue y TASKS.md.

Estado vigente 2026-12-04: PostgreSQL como único motor de aplicación (ADR 0022). Acceso con Google configurado localmente y presentación revisada según ADR 0031; prueba real exitosa y pantalla negra del selector pendientes de verificar. Ver TASKS.md para evidencia y pendientes. Las evidencias históricas identifican su motor original.
Autorización vigente: ADR 0007–0009 para etapas previas; ADR 0010–0013 para destino PostgreSQL, operación y gobernanza local.
ADR 0022 sustituye la coexistencia de motores: PostgreSQL único, notificaciones
en cabecera, soporte empresarial y preferencias de accesibilidad. Las menciones
MySQL de entregas anteriores describen evidencia histórica, no el entorno actual.
Groq autorizado e integrado localmente según ADR 0015/0017; sin publicación.

## Objetivo

Construir desde cero frontend y backend de una aplicación full stack
con persistencia, permisos, operaciones empresariales e IA real,
conforme al anteproyecto.

## Reglas de ejecución

- Desarrollar con React + Vite + JavaScript/JSX + React Router y
  Node.js + Express + Sequelize, respetando AGENTS.md. PostgreSQL local es el único motor; Supabase continúa pendiente para producción.
- No trasladar, reutilizar ni adaptar código, configuración o dependencias
  del prototipo de AI Studio; inspeccionarlo como referencia visual concreta
  según ADR 0006. Se permite reutilizar sus archivos visuales PNG/JPG.
- La ausencia del prototipo no bloquea la base técnica; la fidelidad visual
  requiere la referencia disponible y evidencia de comparación.
- No dar por implementada una función por tener una pantalla.
- No empezar integraciones antes de definir permisos y datos.
- Mantener trazabilidad entre requisitos, tareas y evidencia.
- Las fechas del anteproyecto son una propuesta histórica;
  comprobar el calendario real antes de prometer entregas.
- No recortar requisitos obligatorios sin decisión del responsable.

## Etapa 0 — Documentación y decisiones

Preparar:
- Governance Pack.
- PLAN.md, TASKS.md y README.md.
- Borradores de políticas.
- Referencias del anteproyecto y marca.

Decisión indicada por el responsable el 2026-11-24:
- Construcción desde cero con JavaScript/JSX; ver ADR 0004 aceptado.
- ADR 0005 aceptado concilia la secuencia del anteproyecto: la base local
  puede comenzar; proveedor, tratamiento de datos y configuración se cierran
  antes de cada integración. Alojamiento productivo antes del despliegue.
- Libro de marca v1.0 vigente; referencias a identidad pendiente en las
  secciones 17.5 y 18.2–18.4 del anteproyecto quedan como antecedentes desactualizados.
- Consignas originales localizadas y consultadas el 2026-11-26; PostgreSQL está
  permitido. ADR 0010 concilia motor, alojamiento y alcance del taller CRM.
  Comparación de proveedores, costos y pruebas públicas siguen pendientes.

Resolver según la etapa que lo requiera (secuencia inicial histórica; PostgreSQL
sustituye la preparación MySQL indicada originalmente):
- Entorno MySQL exclusivo de desarrollo y pruebas antes de verificar la base técnica.
- Proveedor y modelo de IA antes de integrar IA real.
- Para toda integración: tratamiento de datos, ubicación, permisos y configuración
  cerrados antes de conectarla, según ADR 0005.
- Alojamiento, regiones, responsables y canal de privacidad antes de publicación.
- Almacenamiento privado e índice antes de integrar documentos y RAG reales.

Salida:
Documentación coherente; decisiones pendientes identificadas.
No se exige contratar infraestructura para completar esta etapa.

## Etapa 1 — Base técnica

- Seleccionar y verificar versiones de Node y dependencias propias del proyecto.
- Crear frontend y backend desde cero con la estructura de AGENTS.md.
- Construir una página inicial y navegación mínima según el libro de marca.
- Incorporar React Router y capa de servicios.
- Configurar Express y manejo de errores.
- Preparar conexión PostgreSQL.
- Preparar migraciones iniciales de roles, permisos y rol_permiso;
  seeders de los seis roles y su matriz, sin cuentas de acceso de demostración.
- Incorporar las restantes entidades del DER con su módulo en etapas posteriores.
- Configurar variables de entorno.

Salida:
Frontend compilable, API verificable y base de datos inicializable
con instrucciones reproducibles.

### Archivos previstos

- frontend/package.json, package-lock.json, vite.config.js, index.html y .env.example.
- frontend/src/main.jsx, App.jsx, routes/AppRouter.jsx, services/api.js,
  pages/Inicio.jsx, components/LayoutPublico.jsx y styles/global.css.
- frontend/public/ y src/assets/ para recursos oficiales disponibles;
  no reconstruir el logo ni presentar variantes no entregadas como aprobadas.
- backend/package.json, package-lock.json, .env.example y .sequelizerc.
- backend/src/app.js, server.js, config/env.js, config/database.js,
  config/sequelize-cli.cjs, models/index.js, models/Rol.js, models/Permiso.js,
  models/RolPermiso.js, routes/health.routes.js, controllers/health.controller.js,
  services/health.service.js, middlewares/requestId.js, middlewares/notFound.js
  y middlewares/errorHandler.js.
- backend/migrations-postgres/ y seeders/: catálogos iniciales de roles y permisos;
  conservar definiciones históricas usadas por el baseline.
- backend/tests/: salud HTTP, errores seguros y migraciones contra PostgreSQL de pruebas.
- Crear y mantener las carpetas controllers/, schemas/, services/agents/ y prompts/,
  así como docs/agentes/, docs/api/ y workflows/, según la estructura objetivo;
  no crear implementaciones ficticias para llenarlas.
- README.md, TASKS.md y docs/api/openapi.yaml: comandos, evidencia y contrato de salud.

### Alcance y criterios de aceptación

- Instalación limpia y compilación del frontend comprobadas con versiones documentadas.
- React Router permite navegación y recarga de rutas; el frontend consulta la API propia.
- Base visual nueva conforme al libro de marca; comprobar 360, 768 y 1440 px,
  teclado, etiquetas y foco. Integrar el logo solo si está disponible el recurso aprobado.
- Salud de proceso y disponibilidad de PostgreSQL distinguibles; errores HTTP seguros,
  sin SQL, secretos ni stack trace y con requestId.
- Migraciones y seeders inicializan una base vacía de desarrollo/pruebas;
  repetición y reversión documentadas y verificadas solo en base desechable.
- Variables ficticias por aplicación; ningún secreto en frontend ni repositorio.
- Pruebas HTTP e integración PostgreSQL ejecutadas con resultados registrados en TASKS.md.
- No incluye todavía registro, sesión, catálogo operativo, IA ni integraciones;
  todas esas funciones permanecen pendientes.

### Dependencias y decisiones

No hay decisión de lenguaje ni disponibilidad del prototipo pendiente.
Puede iniciarse la estructura sin elegir proveedores externos. Para completar
la verificación de esta etapa se necesita una instancia PostgreSQL de desarrollo
y otra base exclusiva de pruebas, credenciales locales y permisos de migración.
Las versiones y compatibilidad se verificarán al iniciar la construcción.
La falta de recursos gráficos oficiales limita su integración, no la base técnica.
IA, alojamiento productivo, correo, almacenamiento, índice y n8n se decidirán
antes de sus respectivas integraciones o publicación; no se eligen por suposición.

### Resultado observado — 2026-11-24

Implementada la base local. Instalaciones limpias, compilación, siete pruebas
backend con MySQL real, HTTP, proxy, caída 503 y persistencia tras reinicio
verificados; evidencia y versiones en TASKS.md y README.md.
La revisión visual 360/768/1440 px y teclado no pudo ejecutarse porque el
host de navegador de verificación no estuvo disponible. La etapa no se declara
íntegramente aceptada hasta completar esa revisión. En esa verificación el
logo estaba pendiente; posteriormente se incorporó el PNG suministrado (ADR 0006).

## Etapa 2 — Empresas, usuarios y permisos

Entrega actual: registro transaccional, borradores versionados, login, sesión,
logout, perfil propio/empresarial, permisos vigentes y aislamiento entre dos empresas.
Inicio aceptado como base provisional: sin rediseño; no cerrar tareas visuales
ni responsive por esa aceptación. Ver ADR 0007 y evidencia de pruebas en TASKS.md.
Equipo e invitaciones implementados según ADR 0008: entrega manual exclusiva
de desarrollo, sin envío de correo; funciones combinables, desactivación,
auditoría y protección concurrente del último administrador verificadas por API/MySQL.
Recuperación manual segura de desarrollo añadida en ADR 0012; proveedor de correo
y recuperación productiva siguen pendientes. Reactivación conserva funciones
y exige nuevo login, sin recuperar sesiones revocadas.
No reiniciar bases: migraciones aditivas y pruebas solo en nuevo_origen_test.

- Registro de empresa y administrador.
- Aceptaciones de políticas versionadas.
- Inicio y cierre de sesión.
- Recuperación segura de acceso.
- Equipo, invitaciones y funciones combinables.
- Autorización por rol, empresa y recurso.
- Perfiles públicos y privados.

Salida:
Dos empresas independientes con datos y permisos aislados.
La salida se verificó por API y MySQL. El responsable reportó registro, acceso,
edición/persistencia, teclado y responsive 360/768/1440 px de la versión previa
a equipo. Es validación manual reportada, no automatizada ni observada por el agente.
Recorrido manual de las pantallas nuevas y ajustes visuales pendientes.

## Etapa 3 — Materiales y catálogo

Entrega local implementada según ADR 0009. Ofertas y necesidades propias con
propiedades, cantidades exactas, estados, fotografías autorizadas y auditoría.
Catálogos administrables por plataforma; catálogo y perfil empresarial públicos
con proyección de datos. Pruebas API/MySQL y compilación documentadas; revisión
manual reportada por el responsable en materiales. Moderación local añadida
en la etapa de operación; su revisión manual nueva sigue pendiente.
El inicio conserva el diseño provisional. Solicitudes y acuerdos se implementan
en la etapa 4; sin IA ni publicación.

- Categorías, unidades y propiedades.
- Ofertas y necesidades.
- Imágenes y archivos.
- Moderación según alcance.
- Catálogo público y filtros.
- Validación de cantidades y estados.

Salida:
Una empresa publica y otra encuentra el material.
Los cambios permanecen al recargar.

## Etapa 4 — Operación entre empresas

Mejora autorizada 2026-11-27 (ADR 0014): mensajería como módulo propio, con bandeja
y conversación por solicitud vinculada al acuerdo; idempotencia de envío,
cursores, actualización periódica y navegación privada común. No añade un chat
general ajeno a RF-11. Revisar visualmente las pantallas afectadas antes de cerrar
accesibilidad/responsive; los informes manuales anteriores no cubren este marco.

Implementada localmente por ADR 0011: pruebas API/MySQL, reservas concurrentes,
intercambio, entregas parciales/idempotentes, uso bilateral, cancelación y revisión
de casos. Indicadores por periodo y tendencias, seguimiento por etapas y avisos
de interfaz persistidos. Recorrido manual de pantallas nuevas pendiente.

- Solicitudes.
- Conversación y seguimiento.
- Acuerdos y reservas.
- Entregas parciales o completas.
- Confirmación de aprovechamiento.
- Discrepancias y cancelaciones.
- Auditoría de operaciones relevantes.

Salida:
Flujo comprobado:
oferta → solicitud → acuerdo → entrega → confirmación.

Verificar concurrencia y consistencia de cantidades.

## Etapa 5 — IA y documentos

ADR 0018 transforma el Centro de IA en el chat privado de Nori, con preguntas
y respuestas persistidas, memoria acotada desde SQL y mascota SVG original.
Conserva seis asistentes habilitados; no cierra RAG ni evaluación semántica.

Proveedor/modelo: Groq/openai/gpt-oss-120b (ADR 0015/0017). Clave configurada
localmente; retención cero confirmada por el responsable, no verificada por API.
AG-01/02/03/06/07/08 con herramientas y llamadas reales de prueba; Centro de IA
privado, cuotas, trazabilidad y reintentos. AG-04/05 requieren corpus autorizado
y RAG. Faltan evaluación de 40 casos, visión/embeddings cuando corresponda y
controles productivos. No declarar la etapa completa.

- Implementar los ocho agentes definidos en el anteproyecto.
- Integración configurable desde backend.
- Herramientas limitadas y salidas validadas.
- Documentos e índice RAG.
- Filtros empresariales antes de recuperar contexto.
- Fuentes verificables y respuesta sin evidencia.
- Retiro e invalidación de documentos.
- Historial, costos, límites y manejo de fallos.

Salida:
Casos de prueba por agente, con permisos y fuentes comprobados.

## Etapa 6 — Automatizaciones y gobernanza funcional

Entrega local parcial (ADR 0012–0013): consentimientos, exportación acotada,
recepción/revisión de derechos, recuperación manual de desarrollo, cuentas
globales, borradores y auditoría. Eliminación efectiva, correo, programación
de limpieza, respaldo/restauración y servicios externos siguen pendientes.

- Tres workflows n8n del anteproyecto.
- Sincronización autorizada de Google Drive.
- Correo y notificaciones.
- Reintentos controlados e idempotencia.
- Exportación de datos propios.
- Rectificación y solicitudes de eliminación.
- Conservación y tratamiento de respaldos.
- Reportes derivados de operaciones reales.

Salida:
Integraciones ejecutadas y controles de gobernanza probados.

## Etapa 7 — Validación y publicación

Ensayo local PostgreSQL y recuperación ejecutado según ADR 0016 y
`docs/gobernanza/ensayo-recuperacion-2026-11-27.md`. Coincidieron tablas, registros
y archivo del respaldo. El corte local se completó según ADR 0022: PostgreSQL
activo y origen anterior detenido. Supabase real, backups externos programados
y publicación continúan pendientes; no reemplazar datos existentes.

Destino elegido: frontend Vercel, Express Render y PostgreSQL Supabase. Los
servicios productivos existentes se desplegaron el 2026-12-07; no sincronizan
automáticamente los cambios locales. Antes de cada actualización: revisar
migraciones, regresión y recuperación. Ver
`docs/gobernanza/preparacion-produccion.md` para bloqueos de configuración,
accesos, almacenamiento y tratamiento de datos. No instalar o conectar un
CRM externo sin identificarlo; el taller aporta seguimiento por etapas.

- Revisar criterios RF, RNF e historias del anteproyecto.
- Probar permisos positivos y negativos.
- Revisar accesibilidad y responsive.
- Verificar migraciones, respaldo y restauración.
- Revisar dependencias y secretos.
- Completar documentación de instalación y API.
- Validar políticas frente al sistema y normativa aplicable.
- Preparar despliegue.
- Publicar con autorización.

Actualización 2026-12-11, ADR 0040 (verificación inicial, supersedida por el
estado vigente y la evidencia más reciente de TASKS.md): el responsable autorizó
publicar los cambios actuales en Supabase, Render y Vercel. La primera lectura
encontró cuatro tablas Drive ausentes; la conexión TLS, el rol runtime y el
bucket respondieron. Después se aplicaron las migraciones y el responsable
reportó que cargó el JSON de cuenta de servicio, asignó la carpeta global y
sincronizó archivos de prueba. Esto no verifica todavía el corpus final ni
carpetas privadas productivas.

Salida:
URL operativa y evidencias reproducibles.
No presentar simulaciones como integraciones reales.

## Notificaciones, soporte y accesibilidad — ADR 0022

ADR 0024: bloqueo compartido del desplazamiento de fondo, modo oscuro,
español/inglés, espaciado/enlaces y voz local por acción explícita. Catálogo de
interfaz y fechas localizadas, sin alterar documentos o contratos de negocio.
Verificar voces locales disponibles; no usar síntesis remota por defecto.
ADR 0025: botón de lectura visible, acceso contextual al seleccionar texto,
reproductor compartido y paletas alternativas con estados identificables sin color.
Verificar exclusión de campos/ocultos, teclado y contraste de controles revisados;
validación humana de pronunciación, daltonismo y accesibilidad integral pendiente.
ADR 0026 sustituye el botón grande por icono en cabecera y añade perfiles de visión
del color con paletas iniciales ajustables, sin diagnóstico ni cambios de backend.

ADR 0027 confirma documentación de Nuevo Origen y corpus privado de cada empresa:
Groq genera respuestas a partir de fragmentos autorizados; E5 ejecuta embeddings
en el backend. Interfaz por ámbitos, aprobación y permisos actuales en cada
recuperación. Corpus real, evaluación semántica y recursos productivos pendientes.

Actualización ADR 0023: las notificaciones se consultan exclusivamente en un
cuadro desplegable junto a la campanita, sin modal central ni módulo separado.
Conserva lectura, contador rojo e historial paginado dentro del mismo cuadro.

Entrega local con evidencia en TASKS.md: campanita con contador rojo y avisos
privados; soporte empresarial con atención de plataforma e historial; preferencias
de lectura públicas. Criterios: persistencia, aislamiento, permisos vigentes,
transacciones, cierre/reapertura, teclado y ausencia de desbordamiento en las
pantallas revisadas. Validación manual integral, lector y contraste medido siguen
pendientes; no certificar accesibilidad completa por disponer de un selector.
Correo, adjuntos y SLA de soporte son entregas posteriores, sin envíos simulados.

## Primera meta operativa

Ampliación local ADR 0028: administración de avisos generales con borrador,
vista previa, confirmación, fecha real de publicación y vencimiento opcional.
Las cuentas reciben el contenido en su campanita, sin módulo de lectura propio.
Entrega idempotente al consultar, incluso para registros posteriores mientras
el aviso esté vigente; retiro y expiración filtrados antes de contar/listar.
Persistencia aditiva y pruebas de permisos, concurrencia, rollback, lectura
individual y responsive. Sin correo, anuncios públicos o publicación programada.

Actualización 2026-12-02: continuar exclusivamente en entornos locales. ADR
0019/0020/0021 amplían Nori, documentos/RAG con E5-small local y supervisión de IA.
No hay proyectos externos creados. La carga humana y aprobación de corpus real,
el banco semántico de cuarenta casos, automatizaciones n8n e integraciones siguen
etapas verificables separadas. La eliminación definitiva queda pendiente por
decisión del responsable hasta contar con política de conservación aprobada.
No convertir casos unitarios de clasificación en evidencia de calidad del LLM.

Inicio aceptado como base provisional por el responsable. Continuar las etapas
autorizadas conservando el diseño; ajustes visuales del ADR 0006 siguen pendientes.
Construcción técnica desde cero con el prototipo de AI Studio como referencia visual; sin reutilización de su código.
Comparación por archivos documentada en ADR 0006; aceptación visual pendiente
a 360/768/1440 px, navegación, menú móvil, diálogos, foco y fuentes cargadas.
No trasladar el inspector ni presentar las seis tarjetas ficticias como ofertas reales.

Registrar dos empresas.
Publicar una oferta con la primera.
Buscarla con la segunda.
Recargar y comprobar persistencia.
Verificar que ninguna accede a información privada de la otra.

## Cierre local — ADR 0029, 2026-12-04

Prioridad actual: historial paginado y ampliación de exportación propia, con
pruebas de aislamiento y permisos. IA, RAG y workflows se retoman después por
instrucción del responsable. No se habilita producción ni eliminación definitiva.
Exportación integral de originales e historial IA permanece pendiente; la
descarga comunica su alcance real. Ver TASKS.md para evidencia de esta entrega.

## Acceso con Google — ADR 0030

Autorizado como alternativa al acceso actual. Cliente web OAuth creado según
confirmación del responsable y configuración local presente; acceso real exitoso
pendiente de verificar. Vinculación explícita con contraseña, registro empresarial
transaccional y sesiones/permisos propios. IA/RAG/workflows continúan después.

## Controles y recuperación — ADR 0032

Unificar variantes de botones y contraste/foco en claro/oscuro, conservando marca
y módulos. Preparar recuperación con SMTP configurable y cola cifrada; proveedor,
remitente y entrega real pendientes. No habilitar envíos por suposición ni cambiar
Google/Groq. Ver TASKS.md para pruebas y revisión humana pendiente.

Actualización 2026-12-13: la revisión manual de Nori en Vercel confirmó orientación del módulo Materiales y resumen citado de la oferta Plastico 4K. Se encontró una falla en la variante «¿Qué me acabás de preguntar?» tras una respuesta del especialista de materiales; el clasificador local ya la envía a memoria de AG-01 y una prueba asegura que responda usando el turno anterior sin llamar al proveedor. Verificación local focalizada: 5/5. No publicar hasta completar la revisión actual y volver a probar esta corrección desplegada.

Actualización de la revisión de AG-10 — 2026-12-13: la comparación real de cartón encontró una oferta autorizada para una necesidad activa, con enlaces a ambas fichas. La redacción generativa invirtió el peso de cantidad y coincidencias y afirmó condiciones de seguridad que no estaban calculadas. El backend ahora devuelve un resumen determinista desde la comparación, muestra las limitaciones y no calcula porcentaje si hay propiedades explícitas desconocidas. Pruebas focalizadas 7/7; regresión backend 125 aprobadas, 18 omitidas por exigir PostgreSQL. Corrección local sin publicar.

Actualización de revisión manual adicional de Nori — 2026-12-13: en Vercel,
AG-06 informó correctamente que la solicitud propia #2 estaba «enviada», pero
añadió próximos pasos no respaldados (como contactar a un especialista asignado).
AG-08 devolvió «no encontré registros» al intentar revisar Plastico 4K, aunque
esa oferta existe y ya está publicada; el mensaje no explicó que el revisor solo
acepta borradores. Una consulta general de materiales y funcionamiento también
terminó con el error genérico. La pregunta sobre documentos privados se abstuvo
porque esta empresa no tenía documentos aprobados, resultado esperado. Se
corrigió localmente AG-01 con orientación breve, AG-02 con resumen factual para
caracterización, AG-06 con resumen de estados persistidos y AG-08 con una
explicación explícita para una publicación ya activa. `node --test
tests/agent-routing.test.js`: 8/8 aprobadas. `npm test`: 128 aprobadas,
18 omitidas por requerir PostgreSQL, 0 fallidas. Pendiente repetición manual
tras desplegar; no se publicó.

Revalidación manual en producción del commit `be6a9c9` — 2026-12-13: AG-01
respondió la orientación general y recordó correctamente la pregunta inmediata;
AG-02 resumió los datos de Plastico 4K con enlace; AG-06 mostró la solicitud #2
como «enviada» sin inventar plazos; AG-08 explicó que la oferta ya estaba
publicada; AG-10 devolvió un ajuste 100% con fórmula correcta en la respuesta.
La tarjeta comparativa aún mostraba los pesos invertidos y AG-02 no enumeraba
datos ausentes cuando se preguntó. Ambos ajustes se hicieron localmente; pruebas
focalizadas 11/11. Falta publicarlos y repetir ambas preguntas en producción.
AG-09 se probó en producción con una cuenta de administración de plataforma:
informó 6 empresas activas, 10 usuarios activos, 4 ofertas publicadas,
2 solicitudes y 2 casos de soporte abiertos. Una segunda consulta confirmó los
10 usuarios activos; ambas respuestas citaron el resumen agregado de plataforma.
Al preguntar por los límites de acceso a documentos privados, Nori se abstuvo
porque no había documentos aprobados y no expuso contenido empresarial. Queda
por verificar que explique claramente la regla cuando disponga de documentación
global aprobada.

Despliegue y repetición — 2026-12-13: el commit `bff1af2` aparece Live en
Render y exitoso en Vercel. Se generaron respuestas nuevas en la cuenta
empresarial y se confirmó la fórmula 40/60 tanto en el texto como en la tarjeta,
la enumeración de propiedades adicionales ausentes, la memoria inmediata, el
estado de solicitud, la explicación de una oferta ya publicada, la orientación
general, Soporte y la abstención del RAG privado sin documentos aprobados. AG-09
se probó en producción desde la cuenta administrativa: las estadísticas
agregadas coincidieron en dos consultas y citaron el resumen de plataforma. La
pregunta sobre límites de documentos privados recibió una abstención segura por
falta de documentos aprobados; queda pendiente una explicación directa usando
documentación global aprobada.
