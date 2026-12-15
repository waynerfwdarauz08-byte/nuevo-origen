# TASKS.md — Seguimiento de Nuevo Origen

## Corrección de dos respuestas de Nori reportadas — 2026-12-15

- [x] La pregunta por las etapas desde publicar una oferta hasta confirmar el
  aprovechamiento ahora se enruta al RAG; antes caía en revisión de publicaciones
  por la palabra «publica» y el modelo inventó un flujo de contratación.
- [x] La recuperación para esa consulta se restringe a guías globales. Una
  respuesta determinista solo enumera el recorrido si los fragmentos recuperados
  respaldan la secuencia; si falta evidencia suficiente, Nori se abstiene.
- [x] Las preguntas que nombran la política de privacidad buscan únicamente
  fragmentos vigentes de una política global cuyo título identifica privacidad.
  Si no hay una fuente aprobada, Nori informa que no puede confirmarlo y no
  atribuye información de una guía operativa a la política.
- [x] La respuesta sobre cambiar permisos o resolver soporte se mantiene sin
  cambios: limita la acción de Nori y remite a las funciones autorizadas en la
  página.
- [x] Pruebas locales focalizadas: enrutamiento, filtros de ámbito y afirmaciones
  del flujo, 30/30 aprobadas. No se consultó Groq ni el corpus productivo.
- [ ] Falta repetir las dos preguntas en producción con la guía global y la
  política de privacidad aprobadas y vigentes; no desplegado en esta corrección.

## Ajuste tras repetir las consultas en producción — 2026-12-15

- [x] La prueba confirmó que las guías globales productivas están separadas:
  publicación/revisión y recepción/entrega. El guard anterior exigía una única
  frase de una guía general que no estaba en ese corpus y por eso se abstuvo.
- [x] La respuesta de etapas ahora combina evidencia de publicación, propuesta,
  aceptación bilateral, entrega/recepción y confirmación de uso. Cita cada
  fragmento de guía que respalda el recorrido y se abstiene si falta una etapa.
- [x] La consulta de privacidad confirmó que la política sí está publicada en
  la plataforma, aunque no en el corpus Drive. Si Drive no la contiene, Nori
  consulta solo la fila global vigente con estado publicada en PostgreSQL y cita
  la ventana pública de privacidad. Si no existen ambas fuentes, se abstiene.
- [ ] Falta repetir estas respuestas en producción después de publicar la nueva
  corrección. Las pruebas locales no consultan los registros de Supabase ni
  sustituyen la verificación con la cuenta de administración.

## Presentación de políticas oficiales — 2026-12-15

- [x] El responsable confirmó la aprobación formal de las políticas. El Centro
  Legal, la ventana de lectura, el registro y las invitaciones presentan ahora
  las políticas como oficiales y vigentes, en español e inglés.
- [x] El endpoint de políticas comunica que son oficiales y que se registra la
  versión aceptada y la fecha.
- [ ] Los identificadores/versiones persistidos y el contenido almacenado no se
  reescribieron, para conservar el historial de aceptación. Si el contenido que
  ya está guardado incluye todavía una etiqueta antigua de demostración, crear
  una nueva versión oficial y registrar su aceptación antes de retirarla.
- [ ] Publicar los cambios locales y confirmar el Centro Legal en producción.

## Enrutamiento de preguntas de Nori — 2026-12-15

- [x] Las preguntas de una empresa sobre cantidad, unidad y otros campos de su
  propia necesidad se enrutan como consulta de ficha y responden desde el DTO
  autorizado de esa necesidad, con cita a la ficha.
- [x] Si el nombre de una necesidad u oferta propia aparece de forma inequívoca
  en la pregunta, se resuelve esa ficha; si solo hay una necesidad propia y la
  pregunta es singular, se puede usar directamente. Si hay varias opciones
  ambiguas, Nori solicita elegir una.
- [x] Las preguntas nuevas ya no conservan automáticamente el especialista
  anterior. Solo se mantiene el contexto para una selección explícita o una
  continuación referencial clara.
- [x] Nori responde de forma determinista que no publica ofertas ni acepta
  acuerdos por la empresa, evitando instrucciones de interfaz no verificadas.
- [x] La revisión encontró dos textos del módulo Documentos sin traducción al
  inglés; se agregaron sus traducciones. La prueba del cliente API ahora
  comprueba que un error de permisos conserve código/estado y no exponga el
  mensaje interno del servidor.
- [x] Verificación local: backend 163 casos (145 aprobados, 18 omitidos por
  requerir base/modelo/configuración externa); frontend 16/16; build de Vite
  correcto.
- [ ] Despliegue pendiente. La verificación local no garantiza respuestas
  correctas para cualquier pregunta ni sustituye los casos académicos o la
  revisión funcional en producción.

## Correcciones de respuestas de Nori — 2026-12-14

- [x] Segunda corrección de RAG por respuestas a políticas: la recuperación
  ahora combina similitud vectorial con coincidencias de título, sección y
  contenido, con prioridad adicional cuando la persona nombra explícitamente
  una política. La autorización por ámbito sigue ocurriendo antes de cargar y
  ordenar fragmentos.
- [x] AG-05 ahora debe contestar directamente desde la política nombrada y no
  sustituirla por una guía relacionada; si esa fuente no fue recuperada o no
  responde, debe reconocerlo. Se incrementó el identificador de prompt a
  `+20261214.3`.
- [x] La definición de «aprovechable» tiene una respuesta directa determinista
  únicamente si un fragmento vigente, autorizado y clasificado como política
  contiene la declaración y su límite de certificación. No usa guías como si
  fueran políticas.
- [x] Suite backend completa: 143 aprobadas, 0 fallidas y 18 omitidas porque
  requieren PostgreSQL/modelo local o configuración externa. Las pruebas
  focalizadas incluyen prioridad para las cinco políticas evaluadas y respuesta
  extractiva respaldada para la declaración «aprovechable».
- [ ] Pendiente desplegar y repetir las consultas con el corpus global de Drive
  vigente. Estas pruebas no accedieron a Drive ni a Groq productivo y no prueban
  que las ocho políticas estén indexadas en ese corpus.

- [x] La pregunta sobre plástico de composición desconocida para envases de
  alimentos ahora se clasifica hacia la abstención determinista de AG-02, sin
  pedir seleccionar una oferta ni terminar en un error genérico.
- [x] Las preguntas «¿Qué otra cosa podés ayudarme a hacer?» y «Describí los
  datos registrados de esta oferta» ya no heredan por defecto el especialista
  anterior. La respuesta general de Nori enumera capacidades concretas; el
  resumen de ficha separa declaraciones, datos faltantes y conclusiones que no
  se pueden obtener.
- [x] AG-05 distingue un uso final del material de las modalidades comerciales
  venta/donación/intercambio. Si los fragmentos aprobados no indican un uso
  concreto, devuelve una abstención con citas a los fragmentos recuperados.
- [x] Pruebas focalizadas locales: 22/22 en `agent-routing.test.js` y
  `technical-claims.test.js`; `node --check` pasó en los tres módulos backend
  modificados.
- [x] La primera tanda de correcciones de Nori se publicó en `aa4eff0`; la
  recuperación híbrida y el ajuste de AG-05 documentados arriba son cambios
  posteriores y siguen pendientes de despliegue.

## Cierre de políticas y Hacienda — 2026-12-14

- [x] Ampliados los ocho textos académicos conforme a las extensiones pedidas:
  términos 5.223; privacidad 3.355; cookies 1.625; uso aceptable 2.022;
  inteligencia artificial 2.338; seguridad 1.565; acuerdos 2.121; publicación
  de materiales 1.776 palabras (conteo aproximado por bloques de texto).
- [x] Añadidas reglas de operación coherentes con el sistema actual: ámbitos y
  permisos del RAG, revisión humana, reservas, versiones de acuerdos, límites
  de las declaraciones de materiales, privacidad y respuesta a incidentes.
- [x] Actualizados los identificadores de demostración: términos y privacidad
  `demo-20261214-v4`; seis políticas informativas `demo-20261214-v2`.
  Se conservan las aceptaciones anteriores; la nueva migración agrega las
  versiones vigentes sin borrar registros históricos.
- [x] En navegador local, un 503 simulado mostró el aviso dentro de `role=alert`
  y no mostró una conversión; la página de ensayo y el mock ya se retiraron.
- [x] Suite Hacienda: 6 casos pasaron. Compilación de Vite: pasó.
- [x] Corregida localmente la codificación UTF-8 de términos y privacidad;
  commit `98b90e6` enviado a `main`.
- [x] Confirmado el despliegue `98b90e6` en Render/Vercel y la respuesta pública
  de términos y privacidad con caracteres UTF-8 correctos.
- [x] Aplicada en Supabase la migración `20261214000100-publicar-politicas-demo-v4`.
  La consulta posterior confirmó términos y privacidad en `demo-20261214-v4`,
  ambas publicadas y vigentes. `db:migrate:status` confirmó las migraciones al día.
- [ ] Verificar las ocho ventanas y etiquetas de versión en Render y Vercel
  después del despliegue corregido y la migración.
- [ ] Los textos siguen siendo académicos, con entidades ficticias y sin
  revisión jurídica profesional; deben revisarse antes de usarlos con datos u
  operaciones reales.

## Estado consolidado y orden vigente — 2026-12-13

### Revisión de políticas y Hacienda — 2026-12-14

- [x] Vercel muestra las ocho políticas del paquete académico y sus ubicaciones
  previstas. La versión de términos y privacidad es `demo-20261210-v3`; las otras
  seis usan `demo-20261210`. El backend ahora entrega cada versión real y el
  Centro Legal la muestra en las tarjetas.
- [x] Aceptación persistida: solo términos y privacidad, registrada durante
  registro/aceptación de invitación con versión y fecha. Las otras seis son
  documentos informativos; sus ventanas ya no muestran un botón “Acepto” que
  aparentara registrar aceptación.
- [ ] Los ocho documentos siguen siendo demostraciones académicas y no han
  recibido revisión jurídica. Términos (aprox. 1.080 palabras) y privacidad
  (aprox. 750) continúan bajo la extensión solicitada previamente; las otras
  seis también requieren una revisión de extensión y contenido antes del cierre.
- [x] Oferta USD verificada manualmente en Vercel el 2026-12-14: USD 15,00/m
  mostró compra ₡439,93 y venta ₡445,67, ambas fechadas 2026-12-14; equivalente
  informativo a la tasa de venta: ₡6.685,05/m.
- [x] Código de fallo de Hacienda revisado: HTTP no disponible, timeout y
  respuesta inválida producen error visible, sin conversión con una cotización
  supuesta ni uso silencioso de tasa vencida. Pendiente ejecutar suite y compilar
  los cambios locales de presentación/versionado; no desplegado.

Esta sección reúne el estado actual. Los bloques fechados más abajo se
conservan como evidencia histórica; una casilla pendiente antigua no invalida
una verificación posterior descrita aquí.

### Corpus académico local para Drive — 2026-12-14

- [x] Se creó `documentos rag/` con una carpeta global `doc-nuevo-origen/` y
  carpetas privadas separadas `doc-arena-sa/`, `doc-solymar-sa/` y
  `doc-sugar-mood/`, de acuerdo con las empresas identificadas en el proyecto.
- [x] La carpeta global contiene guías diferenciadas de publicación,
  caracterización, unidades, venta, donación, intercambio, entrega,
  materiales fuera de alcance, Nori/RAG y marcos jurídicos académicos de
  privacidad y gestión de materiales; cada carpeta empresarial contiene una
  ficha ficticia extensa propia, con datos sintéticos y preguntas de
  recuperación.
- [x] Los textos identifican su versión, ámbito, estado ficticio y límites.
  Los marcos académicos citan la Ley 8968, el Decreto 37554-JP, la Ley 8839
  y el Decreto 37567-S-MINAET-H como referencias oficiales; no se presentan
  como asesoría legal ni políticas publicadas.
- [x] El responsable reportó haber subido los 12 documentos globales a Drive,
  que la sincronización los detectó como nuevos y que aprobó los 12 en el
  ámbito global. La misma sincronización reportó un archivo eliminado cuyo
  nombre no se identificó; no se repuso ni se aprobó de nuevo.
- [ ] No se comprobaron desde esta sesión las citas posteriores a la aprobación.
  Las primeras preguntas de validación se desviaron del RAG y el ajuste de
  enrutamiento sigue sin desplegarse.
- [ ] Las carpetas y fichas privadas de Arena, Sol&Mar y SUGAR MOOD aún no se
  han subido, asignado ni probado por ámbito.
- [ ] No se verificó que la lista de tres empresas coincida con una lectura
  actual de la base de producción; se usaron los nombres conocidos en este
  proyecto. No se creó carpeta para Pecas S.A. porque el responsable reportó
  que no existe en la base vigente.
- [x] Al probar el corpus global, seis preguntas sobre guías, unidades,
  seguridad, límites de Nori y leyes no llegaron de forma consistente al RAG:
  el enrutamiento confundía conocimiento documental con revisión de registros.
  Se añadió clasificación explícita hacia AG-05 y la prueba local
  `node --test tests/agent-routing.test.js` pasó 14/14.
- [ ] El ajuste de enrutamiento es local y aún no se desplegó. Falta publicar
  ese cambio y repetir en el ámbito global las consultas con citas; no cambiar
  ni volver a importar los documentos de Drive para corregir este problema.

- **n8n:** el responsable reportó que los tres workflows que pidió el profesor
  (bienvenida, inicio de sesión e invitación aceptada) están publicados, reciben
  eventos del sitio, terminan en verde y entregan sus correos. Esta es evidencia
  manual reportada por el responsable; satisface los tres workflows acordados.
- **Invitaciones por correo:** se habilitó el envío productivo mediante Gmail API
  ya configurada; el token no se devuelve al navegador y se revoca la invitación
  si el proveedor rechaza el mensaje. El cambio quedó en `b6fef82`; el responsable
  después confirmó manualmente que la invitación llegó y la ejecución n8n quedó
  verde. Sin migración de base de datos.
- **RAG con Drive:** el responsable reportó configuración de cuenta de servicio,
  sincronización y aprobación de documentos ficticios, citas de Nori, detección
  de cambios/retiros e aislamiento de documentos entre empresas. Es evidencia
  manual; registrar el entorno exacto y repetir controles de ámbito en la revisión
  integral final. No reimportar los documentos ficticios retirados.
- **Agentes IA:** el código expone ocho agentes activos conforme a ADR 0036:
  AG-01/02/05/06/08/09/10/11. Se actualizaron las guías de Nori/RAG y se creó
  `docs/agentes/evaluacion-40-casos.md`. La revisión semántica de los 40 casos
  sigue pendiente; no afirmar calidad académica por pruebas de permisos o una
  respuesta correcta aislada. En AG-02 se observó una respuesta que recomendó
  análisis/mediciones/normativa sin respaldo. Prompt y guard backend corregidos
  localmente; `tests/technical-claims.test.js` pasó 4/4. Falta repetir en la
  aplicación con este cambio desplegado; no se publicó desde esta corrección.

- **n8n local verificado (evidencia del 2026-12-12):** los tres flujos elegidos —bienvenida, inicio de
  sesión e invitación aceptada— están publicados en la instancia local del
  responsable. El backend inicia un despachador que envía a n8n solo eventos
  nuevos posteriores al máximo ID que existía al arrancar. El responsable
  confirmó que la página dispara ejecuciones visibles en n8n y que los tres
  correos llegan sin ejecutar el worker manual.
- Se probaron los eventos 19 (bienvenida), 20 (inicio de sesión) y 22
  (invitación aceptada); la recepción de cada correo fue confirmada por el
  responsable. Los eventos históricos 1–18 y el evento 21 siguen pendientes;
  no procesarlos ni eliminarlos por suposición.
- `npm run workflows:pending` lista IDs/tipos sin datos de destinatarios y
  `--event-id=<ID>` permite procesar un evento elegido manualmente. La suite SQL
  automatizada de n8n no se ejecutó en esta sesión; no se apuntó a otra base.
- **Siguiente orden acordado:** evaluar los agentes; después revisar políticas,
  API y tipo de cambio; al final realizar pruebas integrales de producción y
  accesibilidad. Las empresas y documentos ficticios se revisan en esa etapa.
- No declarar completa la evaluación de agentes, la revisión final de políticas,
  integración real del tipo de cambio, ni las pruebas integrales y accesibilidad
  hasta contar con evidencia correspondiente.

## Evaluación de Nori y agentes — 2026-12-14

- [x] Pruebas de integración con PostgreSQL aislado y recursos ficticios: 84/84
  aprobadas en Nori, agentes, administración de IA, Drive, materiales,
  operaciones y soporte.
- [x] Pruebas sin SQL: 72/72 aprobadas en enrutamiento, memoria, AG-10 y límites
  técnicos de AG-02/RAG.
- [x] Corregidas las expectativas de prueba que aún dependían de carga local de
  documentos, de llamadas innecesarias al proveedor para respuestas
  deterministas y de una afirmación incorrecta sobre concurrencia.
- [ ] No marcar aún como cerrada la evaluación académica de 40 respuestas: los
  proveedores de pruebas son controlados; faltan las comprobaciones semánticas
  con Groq/corpus/cuentas definitivos en el entorno publicado, en particular
  AG-01 privacidad y orientación, AG-02 abstención, AG-05 citas y límites de
  AG-09. La matriz y los resultados están en
  `docs/agentes/evaluacion-40-casos.md`.
- No se publicó código ni se modificaron Vercel, Render o Supabase durante esta
  evaluación.

## Drive como origen del RAG — cuenta de servicio, ADR 0039

- [x] Escribir autenticación backend con cuenta de servicio `drive.readonly`; se
  retiró de la interfaz el flujo OAuth de usuario.
- [x] Añadir configuración local que valida la JSON y la copia a
  `.local/secrets/` (excluido de Git), sin mostrar la clave privada.
- [x] Añadir asignación de carpetas compartidas, listado restringido al ámbito
  de sesión y endpoint manual para detectar altas, cambios, retiros y pérdida de
  acceso a una carpeta.
- [x] Añadir persistencia por archivo y fecha de sincronización en la migración
  aditiva `20261211000300-drive-sincronizacion`.
- [x] Cambiar Documentos para describir Drive como biblioteca y quitar la carga
  local directa de la página y del endpoint. Borradores aún requieren categoría,
  revisión y aprobación antes de indexarse.
- [x] PostgreSQL local contiene la tabla y registro de Drive creados por la
  migración de sincronización; la consulta sobre la carpeta y archivos confirmó
  que el esquema está disponible en el entorno local.
- [x] La credencial local existe en `.local/secrets/`, su ruta está configurada
  y Google emitió un token de acceso de solo lectura. La carpeta global respondió
  y Drive devolvió un archivo compatible; no se imprimieron datos del archivo.
- [ ] Actualizar/ejecutar pruebas de cuenta de servicio, sincronización, cambios,
  eliminaciones, pérdida de permiso y aislamiento entre empresas.
- [ ] Completar la sincronización manual desde Documentos y repetir el recorrido
  Drive → borrador → aprobación → índice → cita de Nori con esta cuenta de servicio.
- [ ] Sincronización periódica, OCR/Sheets, RLS y producción siguen pendientes;
  no se cambió Supabase ni Render.

El bloque ADR 0038 más abajo conserva evidencia histórica del conector OAuth.
Sus pruebas no acreditan este cambio ADR 0039 y no se volvieron a ejecutar.

## Histórico ADR 0038 — conector OAuth reemplazado por ADR 0039

- [x] Crear persistencia PostgreSQL local para token cifrado, desafíos OAuth y
  asociación de carpetas; aplicar migraciones `20261211000100` y `20261211000200`
  en `nuevo_origen_development`. No se ejecutaron migraciones productivas.
- [x] Corregir OAuth para exigir la misma sesión de administración de plataforma
  que inició el desafío de un solo uso. El callback local usa el proxy del
  frontend: `http://127.0.0.1:5173/api/oauth/drive`.
- [x] Añadir interfaz de conexión y asignación global/por empresa en Documentos;
  importar PDF/DOCX/TXT como borrador. La plataforma asigna las carpetas, y la
  administración empresarial solo lista e importa la carpeta de su empresa.
- [x] Límites de archivos de 5 MiB y carpetas de 100 archivos; rechazo de
  carpetas duplicadas y acceso cruzado por ámbito en rutas.
- [x] `node --test tests/drive.test.js`: 2/2 pruebas aprobadas para cifrado,
  OAuth de servicio, listado, IDs inválidos, límite de archivo, paginación y
  configuración ausente.
- [x] `npm run db:migrate:postgres`: migración de carpeta global única aplicada.
  `npm run postgres:resume` y `/api/health` verificados localmente; la instancia
  requiere ejecutar `pg_ctl` con permisos de proceso no restringidos por Windows.
- [x] RegresiÃ³n backend sin SQL: 115 aprobadas, 17 omitidas por requerir PostgreSQL;
  frontend: 16/16 y `npm run build` aprobado. `git diff --check` sin errores.
- [ ] `npm run test:postgres`: 258 aprobadas; una prueba existente falla porque
  espera otra versiÃ³n de las polÃ­ticas de borrador (`polÃ­ticas identificadas como
  borradores, con dos tipos y versiÃ³n`). El resultado no valida Drive contra una
  cuenta Google real y queda separado de las pruebas exitosas del conector.
- [ ] Registrar en Google OAuth la URI exacta `http://127.0.0.1:5173/api/oauth/drive`.
- [ ] Autorizar una cuenta Drive de prueba y completar el recorrido real OAuth.
- [ ] Asignar carpetas ficticias, importar, revisar, aprobar e indexar documentos.
- [ ] Comprobar que una segunda empresa no puede listar, importar o citar el
  corpus de la primera. No se declara aislamiento manual verificado todavía.
- [ ] Ejecutar regresión backend/frontend y revisión responsive/teclado de la
  interfaz agregada.
- [ ] Preparación productiva separada: callback Vercel, secreto y cifrado de
  backend, migración productiva autorizada, verificación RLS y prueba de capacidad.


## Hacienda, ubicaciones y ficha de venta — 2026-12-10

- [x] API pública de Hacienda `/indicadores/tc/dolar` conectada desde backend.
- [x] Caché de cuatro horas, timeout y errores diferenciados; consulta informativa.
- [x] Registro con provincia y cantón dependientes mediante API JSON de ubicaciones.
- [x] Ficha de venta reorganizada con empresa, advertencia y tipo de cambio separados.
- [x] Compilación Vite exitosa y pruebas frontend 16/16.
- [ ] Verificación visual manual a 360, 768 y 1440 px para la ficha modificada.
- [ ] Confirmar mapa y estadísticas con datos persistidos antes de marcarlos validados.

## Hacienda y catálogo territorial — 2026-12-10

- [x] Hacienda queda como integración activa de tipo de cambio; se añadió
  `hacienda.service.js`, caché, errores cerrados y pruebas 6/6.
- [x] Se añadió migración aditiva para provincias, cantones y claves en empresas,
  junto con sincronización explícita del catálogo desde la API externa.
- [x] La migración se aplicó en la instancia local PostgreSQL mediante la ruta
  configurada `migrations-postgres`; el catálogo territorial se sincronizó.
- [ ] Se conserva un archivo histórico duplicado en `migrations/`, que no usa el
  runner configurado. No eliminarlo hasta clasificar formalmente esa carpeta.
- [x] `production:check` ejecutado en modo solo configuración: PostgreSQL/TLS,
  cookies/orígenes, Storage privado y Gmail API aparecen configurados.
- [ ] No se ejecutó conexión productiva, migración productiva ni verificación de
  respaldo; quedan bloqueadas hasta revisar el historial de SequelizeMeta.
- [ ] BCCR, imágenes JPG/PNG y políticas antiguas se conservan como historial;
  no se eliminó ningún archivo.

## Estadísticas y mapa dentro del espacio privado — 2026-12-09

- [x] `/mi-espacio/mapa` mantiene el panel lateral; `/mapa` público permanece. El menú privado se contrae y expande, guarda una preferencia visual y el mapa ajusta su tamaño al cambio de ancho.
- [x] `/mi-espacio/estadisticas` calcula desde PostgreSQL publicaciones y necesidades por estado, actividad mensual, acuerdos no cancelados, entregas realizadas, aprovechamientos y ofertas de venta distintas con entrega. Empresa solo consulta su ámbito; plataforma recibe agregados autorizados. No se afirma cobro ni suma de unidades incompatibles.
- [x] Pruebas de servicio: 2/2; operaciones SQL reales en `nuevo_origen_test`: 21/21, incluido aislamiento entre tres empresas y entrega de venta. Frontend: 16/16 y compilación Vite correcta.
- [x] Capturas Edge con datos ficticios a 360/768/1440 px de estadísticas empresariales y globales; sin errores de página ni desplazamiento horizontal. El menú se contrajo y expandió en las seis vistas. El mapa privado conservó el panel lateral en los tres anchos. Esto verifica maquetación con fixtures, no la presentación con cuentas reales.
- [ ] Comprobación manual del responsable con empresa y administración reales: cifras, navegación, tema oscuro, foco, teclado y gráficos a 360/768/1440 px. Los pagos no se verifican en la aplicación.

## Mapa de empresas y ubicación en registro — 2026-12-09

- [x] Vista administrativa con total de empresas activas, provincia con mayor cantidad, distribución por las siete provincias y recuento sin provincia reconocida; datos derivados del endpoint administrativo y barras con cifras en texto. El listado incluye las empresas sin provincia, pero el mapa omite sus puntos.
- [x] Registro con provincia pública seleccionada, dirección privada y punto privado elegido en OpenStreetMap o mediante coordenadas por teclado. Modelo y migración PostgreSQL aditiva con coordenadas opcionales para empresas existentes; validación de par y límites en backend. El endpoint público sigue mostrando únicamente puntos provinciales.
- [x] Migración `20261209000100-ubicacion-privada-empresas` aplicada en PostgreSQL local de desarrollo. Compilación Vite correcta; frontend 16/16, backend sin SQL 105 correctas y 17 omitidas, SQL exclusivo 250/250. Identidad repetida después de añadir comprobación de coordenadas: 16/16. Pruebas de mapa y esquema: 5/5.
- [x] Capturas Edge locales con respuestas ficticias de registro y mapa administrativo a 360, 768 y 1440 px: sin error de página ni desbordamiento horizontal; teselas de OpenStreetMap visibles en estas capturas. Es evidencia de maquetación, no de sesión ni registro real.
- [ ] Recorrido real de registro y persistencia contra PostgreSQL local, pruebas manuales a 360/768/1440 px, teclado y carga de teselas con red. La compilación y las pruebas unitarias no acreditan estas comprobaciones.
- [ ] Revisar y aprobar el borrador de privacidad para el dato nuevo de ubicación antes de utilizar información real. La dirección y el punto son privados por control de acceso, sin afirmar cifrado de campo en la aplicación.

## Mapa administrativo y tema oscuro — 2026-12-09

### Actividad de Nori y Documentos — corrección localizada

- [x] Sustituidos los fondos claros fijos de tarjetas, carga, permisos y
  avisos por superficies y texto legibles en tema oscuro. Las listas de agentes
  se presentan en dos columnas desde 700 px.
- [x] El formulario de Actividad muestra los ocho códigos vigentes
  AG-01/02/05/06/08/09/10/11; ya no ofrece los AG-03/04/07 retirados.
- [x] Capturas Edge con sesión y datos ficticios de ambas pantallas a
  360/768/1440 px, con paneles abiertos: sin desbordamiento horizontal ni
  errores de consola observados. Frontend 16/16 y compilación Vite correctos.
- [ ] Revisión visual manual del responsable con documentos y actividad reales,
  incluidos foco, teclado y estados de error. Las capturas ficticias no
  acreditan aceptación visual ni una modificación real de configuración.

- [x] Enlace al mapa añadido al menú privado y al inicio de administración.
  El mapa público conserva su alcance; la vista administrativa consulta solo
  empresas activas con provincia pública, incluidas las que aún no publicaron
  ofertas. Las direcciones privadas no se devuelven. Prueba de proyección de
  ambos alcances: 2/2. Edge con sesión ficticia abrió `/mapa` desde el menú
  administrativo a 360/768/1440 px y mostró una empresa sin oferta (3/3).
  Falta recorrido manual con la cuenta real de plataforma.
- [x] Tema oscuro: jerarquía de superficies, botones principales/secundarios,
  estados hover, campos y foco ajustados. Capturas Edge con datos ficticios
  inspeccionadas para acceso, recuperación, catálogo, mapa y perfil de
  administración a 360/768/1440 px según la pantalla; sin desbordamiento
  horizontal en esas muestras. Frontend 16/16 y compilación Vite correctos.
- [ ] Aceptación visual del responsable en todas las pantallas privadas y
  comprobación manual de teclado, contraste medido y lector de pantalla.
  Las capturas con sesión ficticia no acreditan ese recorrido real. Las teselas
  de OpenStreetMap no cargaron en una captura automatizada; verificar el mapa
  con red en el navegador del responsable.

## Memoria de Nori — ADR 0037, 2026-12-09

- [x] El backend recupera hasta ocho turnos completados del mismo chat,
  incluidas aclaraciones, con límite de 18 000 bytes. Revalida acceso y fuentes
  antes de incorporar cada turno; la conversación no sustituye evidencia actual.
- [x] «¿Qué hablamos antes?» vuelve a AG-01 aunque el turno previo pertenezca
  a otro especialista. Prueba con tres aclaraciones consecutivas, consulta de
  recuerdo y saludo tras indicadores: 65/65 pruebas focalizadas con PostgreSQL
  exclusivo y clasificación determinista.
- [ ] Revisar con Groq real, en el navegador local, continuidad y calidad durante
  una conversación larga, referencias ambiguas y fuentes retiradas. No prometer
  memoria ilimitada ni equivalencia con otro asistente.
- [x] Regresión completa posterior: 246/246 pruebas PostgreSQL, 0 fallos,
  el 2026-12-09. Son pruebas automatizadas, no revisión humana de calidad.
- [x] El responsable confirmó manualmente el 2026-12-09 que la memoria de Nori
  ya funciona en su chat local tras repetir el recorrido sugerido. Es una
  validación manual reportada por el responsable; no cubre conversaciones largas,
  otras cuentas ni evaluación semántica integral.

## Reorganización y requisitos del parcial — ADR 0036, 2026-12-09

### Incidencias reportadas en el chat local de Nori — 2026-12-09

- [x] Corregida la clasificación de preguntas sobre ofertas frente a necesidades
  y de ayuda para publicar; cinco frases reportadas por el responsable pasan
  la clasificación determinista. La ayuda general de Nori y la indicación
  de crear un caso de soporte ya no requieren una respuesta generativa.
- [x] Si falta una necesidad activa para comparar, Nori explica el requisito
  en vez de mostrar un fallo genérico. Las limitaciones vacías no se dibujan
  como viñetas; los fallos persistidos muestran su causa pública conocida.
  Pruebas focalizadas: 51/51 de clasificación, 32/32 de agentes y chat con
  PostgreSQL exclusivo, 16/16 de frontend; compilación Vite correcta.
- [ ] Repetir manualmente en el chat local las preguntas originales con registros
  autorizados concretos; revisar la calidad de la respuesta de Groq y confirmar
  que no afirme compatibilidad sin candidatos citados. La prueba reportada por
  el responsable falló y no se da por resuelta mediante pruebas unitarias.
- [ ] Diagnosticar con el código de error de un nuevo intento cualquier fallo de
  consulta documental o de seguimiento. No se atribuye causa a Groq o al RAG
  sin evidencia del intento nuevo.
- [x] Segunda incidencia reportada por el responsable: una pregunta general
  heredaba el especialista anterior y la puntuación inicial impedía reconocerla.
  El clasificador ahora la asigna a AG-01 y normaliza signos para la ayuda.
  Las tres frases exactas reportadas se probaron en un mismo chat con
  PostgreSQL exclusivo: orientación, privacidad de necesidades ajenas y soporte.
  Resultado focalizado final: 65/65 pruebas de Nori y clasificación. Falta que el
  responsable repita el recorrido en su navegador local tras reiniciar backend.

- [x] Catálogo local de ocho agentes activos: Nori AG-01; AG-02 unifica
  caracterización, compatibilidad y aprovechamiento; AG-05/06/08 continúan;
  AG-09 administra consultas autorizadas de plataforma; AG-10 compara
  alternativas reales con fórmula y fuentes; AG-11 consulta soporte propio.
  AG-03/04/07 se conservan solo en historial. Suite focalizada de agentes
  20/20 y regresión PostgreSQL completa 239/239 el 2026-12-09; no acreditan calidad de los
  ocho especialistas con un corpus académico revisado.
- [x] Mapa público local con OpenStreetMap + Leaflet y puntos provinciales
  aproximados solo para empresas activas con oferta publicada. Prueba de
  proyección SQL/servicio con datos controlados; Edge headless comprobó
  teselas, marcador y ausencia de desbordamiento a 360/768/1440 px. No
  demuestra cobertura de empresas sin provincia pública reconocible.
- [x] Consulta BCCR preparada en backend: indicadores 317/318, fecha,
  referencia informativa, caché de una hora y fallo 503 sin token o dato.
  Pruebas con respuestas controladas 2/2; **no se consultó la API real**.
- [x] Cola SQL aditiva de tres eventos de correo y tres exportaciones n8n.
  Prueba SQL aislada: reversión, firma inválida, entrega aceptada por
  transporte ficticio y no duplicación en el recorrido normal 1/1.
  Ver «Verificación local de n8n — 2026-12-11» para la ejecución posterior
  con receptor ficticio aislado. No se envió correo real ni se activó el
  trabajador de la aplicación.
- [x] Migraciones PostgreSQL aditivas `20261208000100` y `20261208000200`
  aplicadas a desarrollo local el 2026-12-09; seeder de permisos ejecutado.
  La suite completa 239/239 utilizó la base exclusiva de pruebas. No se
  aplicaron estas migraciones al Supabase publicado.
- [x] Traducciones faltantes corregidas; frontend 16/16 y compilación Vite
  verificados tras el último ajuste visual de Leaflet. Capturas locales
  de acceso, recuperación y mapa en claro/oscuro a tres anchos, con datos
  ficticios para el mapa. No certificar WCAG ni revisión manual integral.
- [x] Borradores editoriales de privacidad y términos actualizados en
  `docs/politicas/`, sin cambiar la versión vigente de base de datos.
- [ ] Token REST BCCR y consulta real 317/318; ver guía en gobernanza.
- [ ] Correo de recuperación productivo: el último endpoint público observado
  indicó `correo_disponible=false`; la consulta nueva agotó tiempo, por lo
  que se debe confirmar el estado de Render y la entrega real antes de mostrar
  el formulario como disponible.
- [ ] Envíos reales y estados de los tres eventos de n8n con cuentas de prueba;
  alojamiento de n8n, HTTPS y configuración de secretos separados de Render.
- [ ] Revisión humana/legal de textos, responsable y contacto, plazos de
  conservación y eliminación definitiva; no presentar borradores como finales.
- [ ] Banco de 40 casos con corpus aprobado, revisión de respuestas de todos
  los agentes y límites de los porcentajes de comparación.
- [ ] Inspección visual manual de todas las pantallas, teclado, lector de
  pantalla y contraste medido del tema oscuro. Falta repetir la captura del
  mapa y del resto de pantallas con usuarios reales de prueba.


## Motor documental ligero — ADR 0035, 2026-12-08

- [x] Modelo estático multilingüe fijado por revisión y hashes; pesos INT8 de
  512 dimensiones, tokenizador propio, inferencia sin red en backend. `rag:setup`
  verificó descarga local, integridad y recuperación de un fragmento ficticio.
- [x] Medición exploratoria Windows con Express: 299 MiB de RSS con 4/4
  recuperaciones ficticias, frente a 549–553 MiB de E5. No extrapolar la cifra
  a Render Free ni tomar cuatro casos como evaluación general de calidad.
- [x] `npm run rag:benchmark` con Express y una inferencia ficticia: 316 MiB
  de RSS final y 411 MiB de pico de proceso en Windows. Conserva margen
  nominal frente a 512 MiB, sin demostrar aún capacidad en Linux/Render.
- [x] Evaluación exploratoria de recuperación con 8 fragmentos y 40 consultas
  ficticias: 34/40 correctas en primer lugar y 40/40 dentro de los cinco
  fragmentos recuperados. Seis errores de ordenamiento permanecen. No es el
  banco académico de 40 respuestas ni prueba la calidad de Groq o documentos
  reales.
- [x] Pruebas focalizadas con PostgreSQL exclusivo de pruebas: 15/15 pasaron,
  incluidos borrador, aprobación e índice nuevo, permisos, aislamiento,
  citas, retiro e historial. No se usó producción.
- [x] Suite completa `npm run test:postgres`: 227/227 pasaron, cero fallos u
  omisiones. Descarga limpia en directorio temporal mediante `rag:setup` pasó
  integridad SHA-256 y consulta ficticia. `rag:retrieval-check` pasó su umbral
  técnico; no convierte 40 consultas de recuperación en 40 respuestas evaluadas.
- [x] Una evaluación RAG con proveedor Groq real en la base exclusiva de
  pruebas completó AG-05 con un documento ficticio citado. No acredita los
  ocho agentes ni calidad semántica general.
- [x] Commit `d2d968e` subido a `main` sin forzar historial. GitHub informó
  Vercel exitoso; el responsable reportó Render `Live` para ese commit.
  Comprobación HTTP posterior por el agente: página inicial y acceso en
  Vercel 200, `/api/health/ready` en Render 200 y base `up`.
- [x] Prueba manual reportada por el responsable en Render/Vercel: cargó y
  aprobó una guía ficticia de una empresa; Nori respondió citando ese documento.
  Comprobación agregada posterior del agente en Supabase: 1 documento vigente
  y 1 fragmento. `/api/health/ready` siguió en 200 con base `up`. Esto no mide
  el pico de memoria de Render ni valida respuestas de corpus real.
- [x] El responsable reportó manualmente que la otra empresa no veía la guía
  ficticia y que, tras retirarla, Nori dejó de citarla en un chat nuevo.
  Comprobación agregada posterior del agente: 1 documento retirado, 0 vigentes
  y 0 fragmentos. No se leyó contenido ni se atribuyó a prueba automatizada.
- [x] La ruta técnica `/api/health/ready` ahora informa RSS actual y máximo
  histórico del proceso Node en MiB. Pruebas de salud 4/4 pasaron. Es una
  medición del proceso, no de todos los procesos del contenedor Render.
- [x] Segunda carga ficticia reportada por el responsable. Lectura técnica
  posterior en Render: `/api/health/ready` HTTP 200, PostgreSQL `up`, RSS
  actual 275 MiB y pico del proceso Node 410 MiB, 102 MiB bajo el límite
  nominal de 512 MiB. Lectura agregada de Supabase: 2 versiones ficticias,
  1 vigente, 1 retirada y 1 fragmento. No se leyó contenido. La medición
  del proceso no cubre todo el contenedor ni carga concurrente.
- [ ] Retirar la segunda guía ficticia al concluir la medición; carga
  concurrente, corpus real revisado y evaluación semántica de respuestas
  siguen pendientes antes de declarar el RAG completo.
- [ ] Banco de calidad/abstención de cuarenta casos y revisión humana de
  documentos reales antes de cargarlos. Índices E5 anteriores requieren
  reindexación controlada; no mezclar vectores de modelos distintos.

## Configuración RAG previa a los archivos — 2026-12-08

- [x] Evaluación exploratoria autorizada de un modelo multilingüe más pequeño,
  `hotchpotch/bekko-embedding-v1-a8m` revisión
  `c721113d59a1d91b447450324f51c4b3332c924a`, sin cambiar el modelo activo.
  Encontró 4/4 fragmentos ficticios, incluido un caso inglés/español, pero con
  Express alcanzó 557 MiB de RSS muestreado y 528 MiB al final en Windows.
  No resuelve el límite de 512 MiB de Render Free ni acredita calidad general.
  Se inspeccionó también una variante estática con pesos de 26 MB; su
  tokenizador no es compatible directamente con la API usada, por lo que no
  se adoptó ni se presentó como evaluada funcionalmente.
- [x] Pruebas focalizadas contra PostgreSQL exclusivo de pruebas: 10/10
  comprobaciones pasaron en `documents.test.js` y `documents-parser.test.js`.
  Incluyeron borrador sin indexación, aprobación con E5 real, aislamiento entre
  dos empresas, funciones excluidas, citas, retiro e historial. Son datos
  ficticios; no se cargaron documentos al despliegue.
- [x] Se confirmó en código la separación del corpus global y el privado por
  empresa, y Storage privado configurado para el despliegue. Esto no acredita
  una carga documental productiva.
- [ ] Verificar el motor elegido junto al backend en la instancia Render Free. La medición
  local en Windows alcanzó 553 MiB (perfil normal) y 549 MiB (compacto) con
  Express y tres inferencias ficticias; Render Free dispone de 512 MiB en
  ejecución. El éxito de `rag:setup` durante build no demuestra capacidad al
  atender solicitudes. No se habilitó un corpus productivo ni se subieron
  archivos reales.
- [x] Selección local de alternativa bajo ADR 0035 tras autorización del
  responsable. La capacidad remota sigue pendiente antes de cargar documentos.

## Despliegue HTTPS inicial — 2026-12-07

- [x] Acceso con Google en Vercel completado y funcionando según nueva
  validación manual reportada por el responsable. No es prueba automatizada;
  estado de publicación/verificación del consentimiento Google sigue pendiente.
- [x] Nori: aviso de indisponibilidad localizado en
  `GROQ_ZDR_CONFIRMED=false` del entorno Render. Se comparó en privado que usa
  la misma clave Groq probada localmente y que la confirmación del operador era
  `true` allí; el responsable cambió solo el indicador en Render y reportó que
  Nori respondió a «hola». Consulta agregada posterior en Supabase, sin leer
  contenido: 3 turnos recientes completados y 5 ejecuciones recientes
  completadas con uso de tokens del modelo autorizado. Esto no acredita RAG,
  ocho agentes completos ni calidad semántica.

- [x] El responsable confirmó que este despliegue Vercel Hobby es solo una
  demostración académica con cuentas controladas y datos ficticios. Conteo
  agregado de cuentas: 6, de las cuales 2 usan dominios reservados de prueba
  y 4 usan otros dominios; no se imprimieron direcciones. Esta confirmación
  humana no acredita revisión individual de cada dato ni autoriza uso comercial.
- [x] Comprobación agregada de Supabase sin mostrar valores: 6/6 contraseñas
  con formato bcrypt coste 12 y 20/20 sesiones con hash SHA-256 de longitud
  esperada. Código productivo: cookie `__Host-` con HttpOnly, Secure,
  SameSite=Lax; validación SQL de sesión, vencimiento y revocación.
  Se observó la cookie CSRF remota con esos atributos, pero no se inspeccionó
  directamente una cookie de sesión en el navegador productivo.
- [ ] Cifrado individual de campos sensibles: no implementado de forma
  general. Supabase cifra datos en reposo y TLS protege tránsito; una cuenta
  SQL autorizada puede ver campos legibles. Evaluar clasificación de datos,
  necesidad de cifrado por campo y gestión de claves antes de uso real.

- [x] Vercel Hobby creado por el responsable con raíz `frontend`, preset Vite y
  variables del proxy limitadas a Production. Página
  `https://nuevo-origen.vercel.app/`: HTTP 200 y TLS verificado.
- [x] Render Free `https://nuevo-origen-api.onrender.com` en Live. Un primer
  despliegue tras editar `APP_ORIGINS` falló por formato inválido; el responsable
  corrigió el valor y reportó Live. Verificación posterior por el agente:
  `/api/health/ready` vía Vercel HTTP 200, `database: up`; origen Vercel en
  `/api/auth/csrf` HTTP 200 y origen ajeno HTTP 403. Cookie CSRF observada con
  atributos `HttpOnly`, `Secure`, `SameSite`, `Path` y `Max-Age`, sin registrar
  su valor. La ruta pública de configuración Google respondió HTTP 200.
- [x] El responsable reportó manualmente que entró con una cuenta existente en
  Vercel y la sesión permaneció tras recargar. No es prueba automatizada ni
  verifica por sí sola aislamiento entre empresas.
- [x] El responsable reportó manualmente cierre de sesión, acceso con la otra
  empresa y visualización exclusiva de los datos de esa empresa. No es prueba
  automatizada ni cubre todas las rutas y recursos privados.
- [x] Perfil privado sin sesión desde Vercel: HTTP 401, comprobación del agente.
- [x] El responsable agregó manualmente `https://nuevo-origen.vercel.app` a
  los orígenes JavaScript del cliente web Google de acceso y reportó que el
  selector abre y permite llegar a la entrada de credenciales. No completó
  el acceso por no disponer de la contraseña de esa cuenta; no marcar login
  Google productivo como probado.
- [x] `/api/politicas` público consultado desde Vercel: HTTP 200; términos y
  privacidad mantienen estado `borrador`, versión local de pruebas y aviso
  explícito de que no son documentos definitivos. No se aprobaron políticas.
- [ ] Completar revisión de permisos por recurso, navegación y operaciones en
  navegador; el cambio manual de empresa no cubre todos los casos.
- [ ] Correo Gmail API productivo: Render sigue con `MAIL_ENABLED=false`;
  verificar enlaces y entrega real antes de activarlo. El dominio Vercel ya
  está autorizado para Google Login y hubo acceso manual exitoso, pero el
  estado productivo del consentimiento Google sigue pendiente.
- [ ] RAG E5 en los recursos de Render Free, políticas definitivas, corpus
  aprobado, respaldos y recuperación productiva, disponibilidad y monitoreo.
  No declarar el sistema completo por el despliegue HTTPS inicial.

## Traslado verificado a Supabase — 2026-12-07

- [x] ADR 0034: arranque inicial en Render con URL HTTPS asignada por la
  plataforma, validada de forma estricta; `APP_ORIGINS` explícito prevalece.
  No habilita aún el frontend ni confirma entrega de correo.
- [x] Configuración privada local preparada con secretos productivos nuevos y
  credenciales ya autorizadas, sin exponerlas ni enviarlas a Render.
  `production:check` sin conexiones, con URL Render simulada únicamente en el
  proceso de comprobación: cuatro controles configurados. Prueba focalizada
  de seguridad: 6 aprobadas, 1 omitida por falta de base de prueba en esa
  invocación; la regresión SQL anterior sí cubrió ese caso. URL real pendiente.
- [x] Archivo `.local/render-import.env` generado y validado localmente, con
  variables runtime únicamente: excluye `MIGRATION_DB_*` y desactiva el correo
  inicial hasta conocer Vercel. Está ignorado por Git; todavía no se importó
  en Render ni se inició el servicio.
- [x] Verificación remota de lectura con ese archivo y origen Render simulado:
  TLS y rol SQL limitado, esquema/RLS sin acceso directo público y bucket
  privado verificados. Correo aparece pendiente por estar desactivado.
  La URL simulada no acredita la URL asignada ni un despliegue real.
- [x] Render Free creado por el responsable con código de `main` y variables
  importadas. URL real `https://nuevo-origen-api.onrender.com` en estado Live
  reportado por el responsable. Comprobación independiente HTTPS: `/api/health`
  devolvió 200 y `/api/health/ready` devolvió 200 con `database: up`.
  Esto acredita arranque y PostgreSQL desde Render; no comprueba RAG bajo carga,
  correo, sesiones, aislamiento ni frontend. Configuración inicial con correo
  desactivado y `APP_ORIGINS` vacío hasta crear Vercel.
- [x] `frontend/vercel.json` generado desde la URL real del backend, sin
  secretos. Pruebas frontend posteriores: **16/16**; sitio Vercel no creado aún.
- [x] `.local/vercel-import.env` generado y validado con dos variables del
  proxy (`API_BACKEND_ORIGIN`, `PROXY_SHARED_SECRET`), ignorado por Git.
  No importado ni desplegado todavía.

- [x] Respaldo cifrado del origen y restauración en una base local separada:
  50 tablas/380 filas y un archivo coincidentes; origen conservado. Evidencia
  privada: `.local/pre-supabase-backup.log`, `.local/pre-supabase-restore.log`
  y `.local/recovery-reports/`, ignorados por Git.
- [x] Copia a Supabase de 50 tablas/380 filas (6 usuarios, 3 empresas) y un
  archivo privado; hash/tamaño y lectura autorizada verificados, acceso público
  directo denegado. Las 50 tablas coinciden con la copia segura y se cotejaron
  38 secuencias sin ajuste. Resultado: `.local/supabase-transfer-result.json`.
- [x] Sesiones (2), tokens temporales (2) y desafíos Google (30) invalidados
  solo en el destino; 2 políticas continúan como borradores. Los originales
  locales y la configuración de la página local no cambiaron.
- [x] Corregido el reintento del traslado al encontrar metadatos de seeders ya
  existentes; primera ejecución insertó datos/archivo y se detuvo en ese
  metadato. Reintento comprobó igualdad y completó sin duplicar filas.
  Pruebas aisladas del traslado: 4/4; no equivalen a un recorrido HTTPS.
- [x] Benchmark adicional del mismo E5 local con perfil compacto: 384
  dimensiones, 4298 ms y 508 MiB RSS/pico en Windows, sin backend completo.
- [x] Regresión backend completa ejecutada contra `nuevo_origen_test` después
  del traslado y ajustes de Storage/RAG: **226/226**, cero fallos u omisiones.
  Incluye las cuatro pruebas aisladas nuevas de traslado. No prueba Render.
- [x] Frontend: **16/16** pruebas y compilación Vite de **142 módulos**. No
  sustituye la revisión visual ni un recorrido en Vercel.
- [x] Antes de preparar Git se comprobó que `.env`, `.env.production`,
  `.local/backups` y `.model-cache` están ignorados; diez valores secretos
  reales no aparecen en archivos candidatos de texto. Búsqueda adicional de
  formatos comunes de claves sin coincidencias. No equivale a una auditoría
  externa ni acredita que se haya hecho push.
- [ ] Configurar Render y Vercel, comprobar permisos empresariales y cookies
  por HTTPS, correo, reinicio/redeploy y restauración productiva.
- [ ] Resolver capacidad de E5 junto al backend en Render Free (512 MiB),
  consentimiento productivo Google, políticas aprobadas y corpus real. La
  copia no se sincroniza automáticamente; cotejar cambios locales antes del
  corte final. No declarar producción operativa por el traslado de datos.

## Preparación para producción — ADR 0033, 2026-12-04

- [x] Registradas las decisiones del responsable: Vercel/Render/Supabase gratuitos
  inicialmente, proyectos aún inexistentes y Gmail API con permiso solo de envío.
- [x] Preparados TLS PostgreSQL con CA/hostname verificados, rol de migración
  separado, proxy autenticado, cabeceras de seguridad, límites persistentes y
  almacenamiento privado Supabase. Conexiones remotas pendientes; desarrollo
  conserva su base y almacenamiento local.
- [x] Transporte Gmail HTTPS y asistente OAuth local con PKCE/state, secreto
  oculto y scope único gmail.send. Reutiliza cola cifrada. Sin correo real por
  API ni cambios a la configuración SMTP privada existente.
- [x] production:check ejecutado sin conexiones: DB/TLS, secretos/origen,
  almacenamiento y Gmail API pendientes, salida 1 esperada. SQL de seguridad
  generado para 50 tablas; no aplicado en Supabase.
- [x] Medición E5 offline ficticia: 384 dimensiones, 5980 ms, RSS 503 MiB y pico
  504 MiB. No mide capacidad Linux/Render ni concurrencia con Express completo.
- [x] Regresión PostgreSQL final **218/218**, cero fallos/omisiones/cancelaciones,
  exclusivamente nuevo_origen_test. Incluye veinte incrementos concurrentes desde
  dos instancias del contador, vencimiento y decremento; aislamiento y operaciones
  existentes. Primer pase: 216/217 por fixture antiguo sin secreto del proxy;
  corregido el fixture, no relajado el control, y repetida la suite completa.
- [x] Frontend **16/16** y build **142 módulos**. Proxy probado con destino fijo,
  sobreescritura de cabeceras e IP oficial x-real-ip, rutas multipart separadas.
  Primera prueba asumía x-forwarded-for; se corrigió tras consultar la librería
  oficial instalada. No equivale a verificar Vercel real.
- [x] Pruebas de TLS/configuración, gateway, bucket público rechazado, límites de
  archivos y Gmail API con transporte controlado, sin llamadas de correo reales.
  Sintaxis de asistente/servidor revisada; npm audit --omit=dev backend reportó
  cero vulnerabilidades conocidas. No es certificación de seguridad.
- [x] Migración 20261204000300 presente en desarrollo y pruebas; comprobación
  idempotente informó esquema actualizado. 49 tablas de dominio + 1 infraestructura.
  git diff --check sin errores; no hubo destrucción de bases ni purga de negocio.
- [ ] Crear proyectos y configurar secretos/CA/rol/bucket; autorizar Gmail API,
  verificar consentimiento productivo Google y entrega real.
- [ ] Aplicar migraciones y seguridad al Supabase exclusivo; verificar RLS/TLS y
  migrar datos/archivos con respaldo e integridad, sin borrar originales.
- [ ] Resolver capacidad RAG para Render Free de 512 MB; no asumir que cabe ni
  cambiar proveedor/modelo sin decisión del responsable.
- [ ] Despliegue y pruebas HTTPS: cookies/CSRF, permisos/aislamiento, límites tras
  reinicio, archivos hasta 5 MiB y persistencia después de redeploy.
- [ ] Políticas definitivas, conservación, corpus aprobado, calidad de agentes,
  n8n, monitoreo, cuotas/condiciones de planes y restauración productiva.

Guía: docs/gobernanza/despliegue-produccion.md. Documentado no equivale a
implementado o verificado remotamente. No se publicó ni se hizo push.
Evidencia de regresión: `.local/production-postgres-tests.log`, ignorada por Git.
No se repitieron capturas ni pruebas visuales en esta preparación de backend;
la evidencia anterior no se extiende a un despliegue inexistente.

## Supabase: acceso de migraciones verificado — 2026-12-07

- [x] El responsable reportó manualmente autorización Gmail API, recepción del
  correo, restablecimiento y acceso con la contraseña nueva. No se atribuye al
  agente ni a pruebas automatizadas; consentimiento productivo Google pendiente.
- [x] Proyecto Supabase nuevo-origen confirmado en el panel autenticado. El
  responsable reportó bucket privado y exigencia SSL habilitados. La privacidad
  efectiva del bucket mediante API y sus credenciales sigue pendiente.
- [x] Diagnosticado rechazo 28P01 del acceso postgres por los dos modos del
  pooler. Host/usuario confirmados; panel sin restricciones ni IP bloqueadas.
  No se determinó si la causa era contraseña o caché; no se afirma que el
  responsable ingresó mal la clave. Conexión directa IPv6 no accesible.
- [x] Con autorización puntual del responsable se creó nuevo_origen_migrador:
  LOGIN y conexión/USAGE/CREATE en public; sin superusuario, creación de bases,
  creación de roles, replicación o bypass RLS. No se cambió postgres.
  Se utilizó verificador SCRAM, sin contraseña en claro en la consulta SQL.
- [x] Conexión real por Session pooler 5432 verificada con node-postgres y
  Sequelize usando la configuración efectiva del CLI. CA/hostname verificados,
  TLS en PostgreSQL activo y permisos contrastados contra pg_roles.
- [x] Credenciales de migración activadas en backend/.env.production únicamente
  después de la comprobación. Anteriores conservadas en archivo privado; datos
  nuevos y SQL con verificador en .local/, fuera de Git. No se modificó backend/.env
  ni código funcional. Reporte sin secretos: .local/supabase-connection-check.json.
- [x] Inventario remoto: cero tablas en public. Se creó solo el rol autorizado,
  sin migraciones ni datos de negocio trasladados, borrados o sobrescritos.
- [ ] Aplicar migraciones al destino nuevo y comprobar tablas/restricciones.
  Usuario de ejecución distinto de migraciones, permisos/RLS y almacenamiento
  siguen pendientes. Nunca usar el rol migrador en Render como usuario de la API.
- [ ] Verificar traslado/restauración de datos y archivos antes de cambiar la
  aplicación local o habilitar producción. Render/Vercel y capacidad RAG pendientes.

El acceso para migraciones funciona; esto no acredita backend desplegado,
aplicación utilizando Supabase ni operación productiva completa.

## Supabase: acceso de migraciones verificado — 2026-12-07

- [x] El responsable reportó manualmente autorización Gmail API, recepción del
  correo, restablecimiento y acceso con la contraseña nueva. No se atribuye al
  agente ni a pruebas automatizadas; consentimiento productivo Google pendiente.
- [x] Proyecto Supabase nuevo-origen confirmado en el panel autenticado. El
  responsable reportó bucket privado y exigencia SSL habilitados. La privacidad
  efectiva del bucket mediante API y sus credenciales sigue pendiente.
- [x] Diagnosticado rechazo 28P01 del acceso postgres por los dos modos del
  pooler. Host/usuario confirmados; panel sin restricciones ni IP bloqueadas.
  No se determinó si la causa era contraseña o caché; no se afirma que el
  responsable ingresó mal la clave. Conexión directa IPv6 no accesible.
- [x] Con autorización puntual del responsable se creó nuevo_origen_migrador:
  LOGIN y conexión/USAGE/CREATE en public; sin superusuario, creación de bases,
  creación de roles, replicación o bypass RLS. No se cambió postgres.
  Se utilizó verificador SCRAM, sin contraseña en claro en la consulta SQL.
- [x] Conexión real por Session pooler 5432 verificada con node-postgres y
  Sequelize usando la configuración efectiva del CLI. CA/hostname verificados,
  TLS en PostgreSQL activo y permisos contrastados contra pg_roles.
- [x] Credenciales de migración activadas en backend/.env.production únicamente
  después de la comprobación. Anteriores conservadas en archivo privado; datos
  nuevos y SQL con verificador en .local/, fuera de Git. No se modificó backend/.env
  ni código funcional. Reporte sin secretos: .local/supabase-connection-check.json.
- [x] Inventario remoto: cero tablas en public. Se creó solo el rol autorizado,
  sin migraciones ni datos de negocio trasladados, borrados o sobrescritos.
- [ ] Aplicar migraciones al destino nuevo y comprobar tablas/restricciones.
  Usuario de ejecución distinto de migraciones, permisos/RLS y almacenamiento
  siguen pendientes. Nunca usar el rol migrador en Render como usuario de la API.
- [ ] Verificar traslado/restauración de datos y archivos antes de cambiar la
  aplicación local o habilitar producción. Render/Vercel y capacidad RAG pendientes.

El acceso para migraciones funciona; esto no acredita backend desplegado,
aplicación utilizando Supabase ni operación productiva completa.

## Supabase: esquema y permisos iniciales — 2026-12-07

- [x] Aplicadas las 11 migraciones PostgreSQL existentes en el destino nuevo,
  con nuevo_origen_migrador, sin reinicios, undo, DROP ni traslado de datos locales.
  Resultado: 50 tablas del sistema y SequelizeMeta. Registro local ignorado:
  .local/supabase-migrations.log. Código funcional sin cambios en esta entrega.
- [x] Ejecutados exclusivamente seeders 20261124000100-roles-permisos.js y
  20261126000100-catalogos-materiales.js: 6 roles, 36 permisos, 8 categorías,
  10 unidades y 3 propiedades. Dos entradas en SequelizeData; políticas borrador
  y cuentas/empresas de demostración excluidas. Cero usuarios, empresas y políticas.
- [x] Verificadas 91 FK, 20 CHECK, 22 restricciones únicas y 52 claves primarias;
  restricciones validadas. Incluye las dos tablas técnicas de Sequelize.
- [x] RLS habilitado en las 52 tablas de public y acceso directo SELECT/INSERT/
  UPDATE/DELETE de anon/authenticated denegado en todas. Propiedad contrastada
  antes de aplicar cambios; sin modificaciones a auth, storage u otros esquemas.
- [x] Confirmado nuevamente que nuevo_origen_migrador conecta por TLS con permisos
  limitados. El error P0001 reportado corresponde al guard de recreación de ese
  usuario, ya existente; no se debe repetir su SQL ni borrarlo para continuar.
- [x] Preparados .local/supabase-runtime.sql y .local/supabase-runtime.json,
  ignorados por Git, con verificador SCRAM en SQL y credencial privada independiente.
  Usuario previsto: nuevo_origen_app, sin permisos de crear tablas/bases/usuarios
  o bypass RLS. Preparado no equivale a usuario creado o conexión verificada.
- [ ] Ejecutar creación del usuario runtime en el panel de Supabase. Automatización
  del navegador no disponible: trusted Node process exited unexpectedly tras
  recuperación acotada. El acceso administrativo postgres por contraseña sigue
  rechazado; no se cambia de nuevo ni se atribuye la causa al responsable.
- [ ] Verificar conexión runtime, conceder DML/secuencias y políticas RLS del
  backend como propietario de las tablas, y activar DB_USER/DB_PASSWORD solo tras
  verificar. No ejecutar GRANT de esquema desde un rol sin grant option; el SQL
  de creación preparado otorga USAGE desde el operador del panel.
- [ ] Bucket verificado por API, configuración productiva restante, respaldos con
  restauración, datos/archivos locales y despliegue. La página sigue usando la base
  local. No hay pruebas automatizadas ejecutadas contra producción; la evidencia
  de esta etapa es aplicación de migraciones e inspección operativa de metadatos.

Reporte sin secretos: .local/supabase-schema-check.json. La cuenta del backend
todavía no está activada ni se considera resuelta la preparación productiva.

## Supabase: usuario del backend conectado — 2026-12-07

- [x] El responsable ejecutó el SQL privado de nuevo_origen_app y reportó la
  fila de resultado mediante captura. El agente verificó después el acceso real
  con la credencial privada preparada, sin publicarla ni cambiar postgres.
- [x] Usuario runtime con LOGIN, sin superusuario, CREATEDB, CREATEROLE,
  replicación, bypass RLS, propiedad de tablas o CREATE en public. Distinto de
  nuevo_origen_migrador; no usar credenciales de migración en el backend desplegado.
- [x] DML explícito y USAGE/SELECT de secuencias concedidos en las 50 tablas
  del sistema, por su propietario migrador. Sin permisos sobre SequelizeMeta y
  SequelizeData. No se ampliaron privilegios administrativos del migrador.
- [x] Verificadas 50 políticas nuevo_origen_backend para el servicio backend,
  RLS activo y cero tablas con DML directo para anon/authenticated. Las políticas
  permiten operar al backend de confianza: el aislamiento empresarial sigue
  dependiendo de la autorización de la API; no se afirma filtrado SQL por empresa.
- [x] Conexión real con CA/hostname verificados, TLS PostgreSQL activo y consultas
  mediante modelos Sequelize: 6 roles, 8 categorías y cero usuarios. Inspección
  operativa sin insertar cuentas ni ejecutar pruebas de negocio en producción.
- [x] DB_USER/DB_PASSWORD guardados en backend/.env.production después de todas
  las comprobaciones; configuración anterior conservada fuera de Git. No se
  modificó backend/.env, código funcional ni se trasladaron datos locales.
- [x] Evidencia sin secretos en .local/supabase-runtime-check.json; archivos
  privados y credenciales excluidos de Git. No se hizo commit ni push.
- [x] production:check sin conexiones volvió a ejecutarse: DB/CA configurados;
  origen HTTPS/secretos, Storage y correo del entorno productivo pendientes.
  Salida 1 esperada por esos faltantes. La verificación real de DB/TLS/Sequelize
  anterior se conserva por separado del diagnóstico de configuración.
- [ ] Configurar y verificar el bucket mediante el backend, secretos/orígenes
  productivos, Google/correo en dominio definitivo, respaldo/restauración y
  traslado autorizado de datos/archivos. Las políticas finales siguen pendientes.
- [ ] Crear/configurar Render y Vercel, resolver recursos RAG y verificar el
  recorrido completo HTTPS. Conectar la base no acredita despliegue ni registro
  empresarial operativo en Supabase; actualmente no hay cuentas allí.

Esta actualización completa los pendientes anteriores de creación/conexión
runtime. La aplicación abierta en desarrollo continúa usando PostgreSQL local.

## Supabase Storage privado conectado — 2026-12-07

- [x] URL y bucket productivos configurados; clave sb_secret_ ingresada por el
  responsable mediante storage:configure, oculta y fuera del chat/Git. El asistente
  verificó el bucket real antes de guardar en backend/.env.production.
- [x] Corregido adaptador para nuevas secret keys: solo cabecera apikey; legacy
  service_role conserva Bearer. Rechazadas claves públicas/anon, JWT legacy de
  otro proyecto/vencidos y dos claves diferentes en la configuración.
- [x] Usuario reportó el primer rechazo de comprobación anónima. Se investigó
  una consulta sin credenciales: Supabase devolvía 400 InvalidRequest por faltar
  authorization. Corregida clasificación exacta y cubierto también 400 ajeno,
  que sigue rechazándose. No se atribuyó el fallo a una clave inválida.
- [x] Segundo intento del asistente informado exitoso por el responsable.
  Verificación independiente del agente con clave guardada: adaptador consulta
  bucket privado y listado autenticado correcto, raíz vacía. No se subieron,
  retiraron ni trasladaron archivos. Desarrollo sigue usando almacenamiento local.
- [x] Regresión PostgreSQL exclusiva nuevo_origen_test: **222/222**, sin fallos,
  omisiones o cancelaciones. Incluye fotografías/documentos y permisos locales.
  Tras ajustar el caso 400 del asistente, repetidas sus **4/4** pruebas focales,
  incluyendo respuestas controladas y archivos temporales ficticios; no Storage
  productivo como destino de pruebas automatizadas. Evidencia:
  .local/storage-postgres-regression.log y .local/supabase-storage-check.json.
- [x] Asistente comprueba antes de guardar, conserva otras credenciales y no
  sobrescribe edición concurrente. Ejemplos, guía y documentación actualizados.
- [ ] Transferencia y descarga reales con permisos, separación entre empresas
  en el entorno desplegado, migración de originales/hashes y restauración de
  respaldos. No afirmar probado el ciclo completo de archivos por consultar
  solo metadatos/listado de bucket. Render/Vercel todavía pendientes.

No cambió el diseño ni se sustituyó backend/.env. No hay publicación ni push.

## Convenciones

- [ ] Pendiente.
- [x] Terminada y verificada.
- Para trabajo iniciado, añadir "EN PROCESO" en la descripción.
- Para bloqueos, indicar causa y decisión necesaria.
- No completar casillas por la sola existencia de una pantalla.

## Estado de partida

Actualización 2026-11-27: mensajería independiente y marco privado común
implementados según ADR 0014. Evidencia y pendientes al final de este documento;
la revisión manual previa no se extiende al marco nuevo.

Frontend y backend se construirán desde cero con JavaScript/JSX,
por instrucción del responsable del proyecto del 2026-11-24 (ADR 0004).
Construcción técnica desde cero con el prototipo de AI Studio como referencia visual; sin reutilización de su código.
El prototipo es referencia visual concreta para el inicio (ADR 0006); no se
trasladará ni adaptará su código. Se permite reutilizar archivos visuales suministrados.
La base técnica no depende del prototipo. La inspección inicial no encontró
código; ahora existe la base local descrita en la evidencia de esta etapa.
Identidad, catálogo y operación local implementados con evidencia API/MySQL.
Gobernanza parcialmente implementada; conexiones externas, migración PostgreSQL
y despliegue pendientes. La revisión manual previa no cubre pantallas nuevas.

## 0. Documentación

- [x] Conciliar autorización local, integraciones por etapa y marca vigente (ADR 0005; lectura y contraste documental 2026-11-24). No acredita controles implementados.

- [ ] Validar vigencia y trazabilidad del anteproyecto y libro de marca presentes en docs/referencias/.
- [x] Registrar construcción desde cero y JavaScript/JSX indicados por el responsable (ADR 0004; evidencia abajo).
- [ ] Revisar el inventario de datos.
- [ ] Resolver y aceptar ADR 0001.
- [ ] Resolver y aceptar ADR 0002.
- [ ] Resolver y aceptar ADR 0003.
- [ ] Revisar registro de riesgos y responsables.
- [ ] Revisar AGENTS.md.
- [ ] Revisar borradores de políticas.
- [ ] Vincular requisitos del anteproyecto con tareas y pruebas.

## 1. Base técnica

EN PROCESO: base implementada y verificada técnicamente por ADR 0005.
Validación manual de teclado y responsive reportada por el responsable (ver
registro abajo). Ajustes visuales pendientes. Logo PNG incorporado según ADR 0006.
Sin publicación ni proveedores externos.

- [x] Verificar versiones de Node y dependencias (evidencia técnica abajo).
- [x] Crear frontend y backend desde cero con la estructura de AGENTS.md.
- [ ] Construir página inicial y layout nuevos según el libro de marca — EN PROCESO: base provisional aceptada; ajustes visuales pendientes. Teclado reportado por el usuario abajo.
- [x] Integrar el logo PNG y recursos visuales suministrados, sin reconstrucción (identidad de archivos comprobada; apariencia en navegador pendiente).
- [x] Configurar rutas y servicios del frontend (compilación y proxy HTTP comprobados; recorrido visual pendiente).
- [x] Configurar Express, validación inicial de configuración/JSON y errores (no incluye validación de módulos futuros).
- [x] Configurar MySQL y Sequelize para desarrollo y pruebas locales separados.
- [x] Implementar roles, permisos y rol_permiso iniciales según el DER.
- [x] Crear migraciones y seeders iniciales de seis roles y permisos, sin acceso demo.
- [ ] Incorporar progresivamente el resto del DER con cada módulo de las etapas 2 a 6.
- [x] Crear .env.example por aplicación.
- [x] Verificar instalación y compilación.
- [x] Verificar salud HTTP, errores seguros y conexión a MySQL desde la API.
- [x] Probar migraciones, seeders y reversión en base desechable de pruebas.
- [x] Validación manual de navegación por teclado y responsive a 360/768/1440 px reportada por el responsable; no es prueba automatizada ni revisión independiente del agente.
- [x] Documentar contrato de salud y comandos realmente ejecutados.

## 2. Identidad y acceso

EN PROCESO: entrega local según ADR 0007. Inicio aceptado provisionalmente;
ajustes visuales pendientes. Validación manual previa reportada por el responsable;
las pantallas nuevas de recuperación y plataforma aún requieren su revisión. Sin rediseño.

- [x] Registro empresarial y administrador por API en una transacción, con reversión probada.
- [x] Aceptaciones versionadas de dos borradores locales y preferencia opcional separada.
- [x] Contraseñas bcrypt 12 y sesión JWT HttpOnly persistida y verificada en MySQL.
- [x] Cierre y revocación de sesión; rechazo de cookie revocada y sesión expirada.
- [x] CSRF en mutaciones, comprobación de origen, validación estricta y límites locales de intentos.
- [x] Recuperación local por token seguro, de uso único y con vencimiento; emisión manual de plataforma en desarrollo, sin correo. Pruebas en evidencia de operación.
- [ ] Recuperación productiva mediante canal de entrega autorizado y comprobado.
- [x] API de integrantes, invitaciones y auditoría; entrega manual solo en desarrollo sin simular correo. Pruebas en evidencia de equipo abajo.
- [x] Pantallas de equipo y aceptación integradas; compilación verificada y recorrido manual reportado por el responsable el 2026-11-26.
- [x] Unión de permisos de funciones empresariales combinadas y lectura vigente en cada petición; probado con fixtures en base de pruebas.
- [x] Gestión de funciones combinables, desactivación y protección transaccional del último administrador; pruebas de concurrencia y revalidación del actor ejecutadas.
- [x] Permisos por empresa y recurso en perfiles implementados; sin IDs/roles confiados al navegador.
- [x] Pruebas API de acceso y edición entre dos empresas independientes.
- [x] Formularios de registro/acceso, espacio privado, carga, errores, cierre y rutas protegidas implementados; compilación verificada.
- [x] Perfil personal (nombre) y empresarial (campos autorizados) persistidos y consultados de nuevo por API.
- [x] Retorno público validado sin redirección externa ni ejecución automática de acciones.
- [x] Registro, acceso, edición y persistencia de perfiles: validación manual reportada por el responsable.
- [x] Teclado y responsive a 360/768/1440 px: validación manual reportada por el responsable para la versión previa a equipo.
- [x] Recorrido de equipo/invitaciones y teclado/responsive reportado por el responsable el 2026-11-26 («listo, todo funciona» tras la lista de comprobaciones). Validación manual reportada, no automatizada ni observada por el agente. No cubre materiales añadidos después; ajustes visuales siguen pendientes.

### Validación manual reportada por el responsable — 2026-11-24

Fuente: mensaje en esta conversación: «Confirmé manualmente que funcionan
registro, acceso, edición y persistencia de perfiles, navegación con teclado
y responsive a 360, 768 y 1440 px».
Se registra como evidencia reportada por el usuario, no ejecutada ni observada
por el agente y no como prueba automatizada. No se aportaron capturas ni
versiones de navegador. No certifica accesibilidad completa ni las pantallas
de equipo añadidas posteriormente. Los ajustes visuales permanecen pendientes.

### Evidencia de equipo e invitaciones — 2026-11-24

- ADR 0008 nuevo; ADR aceptados anteriores conservados. API 0.3.0, README,
  PLAN y AGENTS actualizados. Sin rediseño del inicio ni dependencias nuevas
  añadidas a la aplicación; sin proveedor externo ni publicación.
- Migración aditiva `20261124000300-equipo-invitaciones-auditoria.js` aplicada
  en desarrollo y pruebas: `tokens_accion`, `invitaciones`, `invitacion_roles`,
  `auditoria`, con FK y unicidad del hash/token por invitación y de funciones.
  No se ejecutaron undo, DROP, TRUNCATE ni reinicio de bases. MySQL80 no modificado.
- Implementados modelo, esquema estricto, controlador, servicio y rutas de
  equipo. Cuatro funciones empresariales reutilizan los roles/permisos existentes.
  Empresa y autoridad se resuelven desde sesión; mutaciones bloquean la empresa
  y vuelven a comprobar al actor bajo la transacción READ COMMITTED.
- Tokens aleatorios de 256 bits; solo SHA-256 persistido, una hora, uso único,
  revocación. No aparecen en listados ni auditoría; enlace visible una sola vez
  al administrador autorizado en desarrollo. Aviso explícito de que no se envió
  correo; creación fuera de desarrollo devuelve 503 sin simular entrega.
- Aceptación persiste usuario, funciones, dos aceptaciones de borradores,
  preferencia opcional, sesión y auditoría en una transacción. No transfiere
  cuentas existentes. Pérdida de administración revoca invitaciones del emisor.
- Desactivación revoca todas las sesiones; retirada de funciones efectiva en
  la siguiente petición de una sesión abierta. Sesión devuelve solo id/nombre
  de empresa; campos privados siguen sujetos a permiso `perfil.leer`.
- `backend: npm run test:mysql`: **36 pruebas, 36 correctas, 0 fallos, 0 omitidas**,
  incluida identidad previa. Conexión exclusiva `nuevo_origen_test` en instancia
  aislada 3307 y fixtures ficticios nuevos; no se purgaron datos de desarrollo.
  Los 12 subcasos de equipo cubren token válido/vencido/usado/revocado/desconocido,
  duplicados, persistencia, roles combinados, campos prohibidos, acceso sin sesión,
  aislamiento, retirada de permisos, desactivación, auditoría y rollback ante fallo,
  doble aceptación concurrente y tres carreras del último administrador.
  Las carreras encolan ambos pedidos detrás de una fila bloqueada antes de liberarla:
  retiro propio y desactivación propia dan 200/409; retiro cruzado da 200/403;
  queda exactamente un administrador activo. No es una prueba de carga general.
- `frontend: npm test`: **2/2** pruebas de retorno seguro correctas.
  `npm run build`: correcto. Contrato validado con swagger-cli 4.0.4.
  Herramientas temporales de formato/validación no se añadieron a dependencias.
- Pantallas nuevas: `/mi-espacio/equipo` y `/aceptar-invitacion` integradas con
  sesión real, carga/errores, motivos de cambio y confirmación de desactivación.
  Compilación verificada; no se ejecutó comparación visual ni recorrido de
  navegador de estas pantallas. La confirmación manual previa del usuario
  no se extiende a ellas.

Pendientes específicos:
- [x] Recorrido de invitación/aceptación, funciones, desactivación y auditoría: validación manual reportada por el responsable el 2026-11-26.
- [x] Teclado y responsive 360/768/1440 px de equipo: validación manual reportada por el responsable; no acredita fidelidad visual final ni materiales posteriores.
- [ ] Ajustes visuales previamente pendientes.
- [ ] Elegir proveedor de correo, tratamiento de datos y configuración antes de integrarlo.
- [x] Reactivación local probada por API; conserva funciones, sin reabrir sesiones ni invitaciones revocadas.
- [ ] Invitación de cuentas ya registradas/a otra empresa; sin transferencias implícitas.
- [x] Herramienta local de revisión/purga de metadatos terminales a 30 días, con auditoría y prueba en base exclusiva.
- [ ] Programación productiva de limpieza y plazos definitivos de auditoría.
- [ ] Recuperación por correo, invitaciones productivas y pruebas de entrega real.

### Evidencia de identidad — 2026-11-24

- Decisión y alcance: ADR 0007. Inicio provisional conservado; solo se conectaron
  acciones de acceso/registro y se corrigió el aviso que decía que registro no existía.
  Los estilos nuevos de identidad están separados en identity.css; no se rediseñó el inicio.
- Migración aditiva aplicada en desarrollo y pruebas:
  20261124000200-identidad-empresas.js. Estado `up` comprobado en ambos entornos;
  20261124000100-roles-permisos.js permanece aplicada.
- Seeder 20261124000200-politicas-locales.js aplicado en ambas bases; dos borradores
  versionados. Catálogo de seis roles y permisos existente reutilizado, sin borrado.
- Modelos: empresas, usuarios, usuario_roles, sesiones, politicas, aceptaciones,
  consentimientos. PK/FK, correo único, pares usuario/rol y usuario/política únicos.
- npm run test:mysql: 23 casos, todos aprobados, cero omitidos. Incluye transacción
  de registro y rollback por fallo de aceptación, duplicados sin empresa huérfana,
  validaciones, bcrypt, dos empresas independientes, sesión vigente, vencimiento
  MySQL y JWT, token manipulado, logout y reproducción de cookie revocada.
- También: CSRF sin token/origen permitido, rechazo del token previo al login,
  acceso sin sesión, lectura/edición cruzada 404, edición propia persistida,
  campos y roles prohibidos 400, permisos insuficientes 403, funciones combinadas,
  revocación de función reflejada de inmediato y límite de intentos 429.
- Las pruebas solo usan nuevo_origen_test, con fixtures ficticios únicos. No usan
  DROP, TRUNCATE, sync(force) ni reinician bases. La antigua reversión de esquema
  del test inicial fue retirada; el rollback probado es transaccional de negocio.
- Frontend: npm test, 2 casos de retorno seguro aprobados; npm run build correcto
  (66 módulos). Render de React del acceso y la guardia privada comprobado en
  servidor, sin sustituir navegador. Sin credenciales ni tokens en localStorage.
- Contrato docs/api/openapi.yaml 0.2.0 validado con swagger-cli validate.
  Se corrigieron dos descripciones YAML antes de pasar la validación.
- Auditorías finales de ambas aplicaciones sin vulnerabilidades reportadas.
- Lecturas HTTP: nueva API temporal en 3002 con NODE_ENV=test respondió salud 200,
  políticas 200 y sesión anónima 401. Vite existente en 5173 sirvió /registro,
  /acceso y /mi-espacio con HTTP 200 (servir HTML no acredita el recorrido visual).
- El backend preexistente en 3001 sigue con la versión anterior y devuelve 404 en
  rutas nuevas. No se cerró ese proceso: reiniciar desde su terminal antes de la
  prueba manual. El proxy de Vite conserva su destino original en 3001.
- Incidencia de pruebas corregida: el cliente Supertest construía una mutación
  antes de obtener la cookie CSRF. Al respetar primero el desafío, pasaron los casos.
- Límites: host de navegador inaccesible; recarga F5, recorrido visual, cookies
  observadas en DevTools, responsive y teclado no se dan por comprobados.
- Cookies Secure/__Host- para HTTPS y separación de clave de pruebas verificadas
  por configuración automatizada; no se probó ni autorizó producción.
- No hay operación implementada para retirar administradores. Se probó rechazo
  de roles/estado/empresa_id y ausencia de ruta de baja; no se declara completada
  la protección transaccional de la futura gestión de equipo.
- Persistencia después de nuevas consultas API comprobada; recarga real en navegador
  pendiente. No se enviaron correos, no se conectaron proveedores y no se publicó.
- MySQL80 y bases ajenas no se modificaron. Los datos de desarrollo no se purgaron.
- Cierre de verificación: API temporal de pruebas en 3002 e instancia aislada
  detenidas, datos conservados. Servidores preexistentes en 3001/5173 no se cerraron.
  Para revisar manualmente, reanudar MySQL aislado y reiniciar el backend anterior.

## 3. Catálogo y materiales

- [x] Categorías, unidades, propiedades y plantillas administrables por plataforma; ocho categorías iniciales sin límite fijo.
- [x] Crear, editar y consultar ofertas propias persistidas; permisos vigentes y campos estrictos.
- [x] Necesidades privadas, propiedades/intervalos, fecha opcional y estados; sin exposición pública.
- [x] Publicación, pausa, reanudación y archivo con validación, declaraciones y auditoría transaccional.
- [x] Fotografías JPEG/PNG/WebP verificadas y normalizadas; descargas públicas condicionadas y privadas autorizadas. No incluye documentos privados ni RAG.
- [x] Catálogo público paginado y filtros conectados a API; decimales exactos y unidad obligatoria al filtrar cantidad.
- [x] Perfil empresarial público con proyección explícita sin contactos ni dirección privada.
- [x] Pantallas nuevas compiladas e integradas; inicio conservado y acciones conectadas al catálogo real.
- [x] Recorrido funcional de materiales, persistencia, pausa/reanudación, aislamiento y necesidad privada: validación manual reportada por el responsable el 2026-11-26 tras su lista de pruebas.
- [x] Teclado y responsive 360/768/1440 px de ese recorrido: validación manual reportada, no automatizada ni observada por el agente.
- [ ] Ajustes visuales de materiales y comparación de capturas equivalentes; host de navegador del agente no disponible.
- [ ] Ejecutar manualmente el bootstrap interactivo de plataforma con credenciales elegidas por el responsable. No se creó cuenta global en desarrollo automáticamente.
- [ ] Respaldar y restaurar conjuntamente MySQL y fotografías; política de limpieza de archivos retirados.
- [x] Moderación local de casos asignados, pausa de oferta y resolución de entrega disputada con auditoría, probada por API.
- [ ] Revisión manual de moderación.

### Evidencia de materiales — 2026-11-26

- ADR 0009 registra el alcance autorizado, la visibilidad, los estados y el
  almacenamiento local; conserva ADR previos. Sin proveedores externos ni despliegue.
- Migración aditiva `20261126000100-materiales-catalogo.js` aplicada en desarrollo
  y pruebas: diez tablas (`categorias`, `unidades`, `propiedades`,
  `categoria_propiedad`, `ofertas`, `oferta_propiedad`, `archivos`,
  `oferta_archivo`, `necesidades`, `necesidad_propiedad`), FK, unicidad,
  índices y CHECK de cantidades, precios, estados y tipos de valor.
  No se ejecutaron DROP, TRUNCATE, undo, reinicios ni modificaciones de MySQL80.
- Seeder `20261126000100-catalogos-materiales.js`: ocho categorías, diez unidades,
  tres dimensiones opcionales. Sin ofertas ficticias ni cuentas de acceso demo;
  su ejecución queda registrada para no duplicarse.
- Roles/permisos reutilizados; registro/invitaciones empresariales no conceden
  rol global. Bootstrap local interactivo aislado del alta pública, con contraseña
  oculta y rechazo de correos existentes; sintaxis comprobada, ejecución manual pendiente.
- APIs y pantallas de catálogos, ofertas, necesidades, fotos, catálogo y perfil
  público. Controladores, esquemas, modelos y servicios propios. Filtros de
  texto parametrizados, paginación de doce, sin suma ni conversión de unidades.
- Fotos: 5 MiB, 16 megapíxeles, seis activas por oferta; firma/tipo/decodificación,
  WebP hasta 1600 px sin EXIF; clave aleatoria, hash y tamaño persistidos.
  CSRF/origen también en multipart. No hay directorio estático de descargas.
  Datos de pruebas en `.local/test-uploads`, desarrollo en `.local/uploads`.
- Solicitar material informa pendiente: no crea solicitudes ni reservas. La
  presentación editorial del inicio conserva sus imágenes identificadas como ejemplos.
- `npm run test:mysql` incluye identidad y equipo para detectar regresiones.
  **50 pruebas correctas, cero fallos, cero omitidas**. Incluye paginación,
  definiciones inmutables y transiciones concurrentes. Resultado y comandos: ver README, sección
  «Materiales y catálogo local». Solo usa `nuevo_origen_test`; fixtures ficticios
  nuevos y sin purgar datos previos.
- `frontend: npm test` correcto (dos pruebas, ampliadas con retornos a catálogo,
  detalle y publicación y rechazo de rutas ambiguas). Compilación Vite correcta.
- OpenAPI 0.4.0 (`openapi.yaml` + `materiales.yaml`) validado con swagger-cli.
  Multer 2.5.0 y Sharp 0.35.5 instalados; auditoría de instalación sin avisos.
- Incidencias encontradas y corregidas antes de entregar: descarga privada faltante,
  protección de rutas bajo `.local`, patrones decimales del formulario y una
  descripción YAML que se interpretaba como campos extra.
- Navegador: intento CUA devuelve «The browser access host is unavailable».
  No se acreditan capturas, responsive ni recorrido visual de materiales.
  La validación manual anterior del usuario no se extiende a esta etapa.

## 4. Solicitudes y acuerdos

- [x] Solicitudes y transiciones válidas por API; rechazo de empresa propia y campos prohibidos.
- [x] Propuestas versionadas y aceptación por contraparte; conversación privada y seguimiento SQL.
- [x] Acuerdos con reservas atómicas, venta/donación/intercambio; snapshots históricos.
- [x] Entregas parciales e idempotentes, recepción y aprovechamiento bilaterales por API.
- [x] Discrepancias, asignación concurrente y resolución humana sin sustituir a las empresas.
- [x] Cancelación libera solo reserva restante y conserva entregas históricas.
- [x] Cantidades pendientes exactas, reserva concurrente y fallo bilateral sin reserva huérfana.
- [x] Auditoría transaccional y rollback ante fallo de registro.
- [x] Flujo completo entre empresas ficticias verificado por API/MySQL exclusivo.
- [x] Indicadores SQL, tendencia diaria, unidades/direcciones y masas separadas; exportación CSV autorizada.
- [ ] Recorrido manual de solicitudes, conversación, acuerdos, entregas, indicadores y casos.
- [ ] Teclado y responsive 360/768/1440 px de estas pantallas nuevas.
- [x] Paginación del historial de solicitud más allá de 200 eventos: ADR 0029,
  prueba SQL y navegador con 206 eventos; evidencia del cierre local 2026-12-04.

## 5. IA

Conexiones diferidas expresamente por el responsable. Sin proveedor/modelo elegido
ni servicios simulados presentados como reales. El taller CRM no impone un
proveedor: seguimiento local implementado; eventual CRM externo aún sin identificar.

- [ ] Integración de proveedor desde backend.
- [ ] Contratos de entrada y salida.
- [ ] AG-01: enrutamiento y orientación.
- [ ] AG-02: asistencia de clasificación.
- [ ] AG-03: compatibilidad explicada.
- [ ] AG-04: sugerencias de aprovechamiento.
- [ ] AG-05: consulta documental RAG.
- [ ] AG-06: borradores de seguimiento.
- [ ] AG-07: explicación de indicadores.
- [ ] AG-08: asistencia de revisión.
- [ ] Contrastar nombres y contratos con el anteproyecto.
- [ ] Permisos y límites por agente.
- [ ] Fuentes verificables.
- [ ] Pruebas sin evidencia y con documentos maliciosos.
- [ ] Límites de consumo y fallos del proveedor.

## 6. Integraciones y derechos

- [ ] Documentos privados e índice RAG.
- [ ] Retiro de documentos e invalidación del índice.
- [ ] Google Drive autorizado.
- [ ] Tres workflows n8n definidos por el anteproyecto.
- [x] Avisos de interfaz propios y deduplicados; no se envía correo.
- [ ] Correo real, recordatorios y coincidencias automáticas.
- [x] Exportación acotada de perfil, aceptaciones, consentimientos e historial de derechos propios, con reautenticación.
- [x] Consentimientos opcionales revocables con historial y solicitudes verificadas por contraseña; revisión pendiente visible.
- [ ] Exportación exhaustiva de conversaciones/documentos y resolución integral de derechos.
- [ ] Ejecución de baja/anonimización personal y empresarial, conservación compartida y notificación final.
- [x] Revisión/purga local controlada de tokens terminales a 30 días, con auditoría.
- [ ] Limpieza programada productiva y políticas de conservación definitivas.
- [ ] Restauración con reaplicación de supresiones.
- [x] Indicadores y CSV empresariales desde uso confirmado en SQL.
- [ ] Vistas globales de impacto, resúmenes IA y reportes automáticos.

## 7. Entrega

- [ ] Matriz de requisitos y evidencia.
- [ ] Pruebas de seguridad y permisos.
- [ ] Revisión responsive y accesibilidad.
- [ ] Documentación de API.
- [ ] README con comandos comprobados.
- [ ] Políticas coherentes con el comportamiento real.
- [x] Destinos autorizados y compatibilidad PostgreSQL con consigna verificada (ADR 0010).
- [ ] Ensayo y migración PostgreSQL, cuentas/proyectos, configuración segura y publicación verificadas.
- [ ] Demostración reproducible.

## Evidencia por tarea terminada

Registrar:
- Tarea:
- Fecha:
- Archivos o commit:
- Verificación ejecutada:
- Resultado:
- Limitaciones:

## Decisiones pendientes

- Proveedor y modelo de IA.
- Alojamiento y región.
- Almacenamiento de documentos e índice.
- Responsables y contacto.
- Validación final de plazos y políticas.

La elección de IA, alojamiento productivo y demás servicios externos no bloquea
la estructura inicial; debe resolverse antes de integrar cada servicio o publicar.
El prototipo no es dependencia técnica; es referencia para la comparación visual.
JavaScript/JSX ya fue indicado por el responsable.

## Ajuste visual de inicio — ADR 0006

- [x] Inspeccionar inicio, cabecera, pie, tarjetas, imágenes y reglas visuales del prototipo.
- [x] Documentar diferencias por composición, tipografía, medidas, espaciado, colores, imágenes, botones y secciones en ADR 0006.
- [x] Incorporar PNG del logo, hero y seis imágenes como recursos visuales; no copiar código.
- [ ] EN PROCESO: reproducir la apariencia con componentes y estilos propios;
  implementación y compilación listas, aceptación visual pendiente.
- [ ] Comparar capturas equivalentes del prototipo y de la aplicación a 360 px.
- [ ] Comparar capturas equivalentes del prototipo y de la aplicación a 768 px.
- [ ] Comparar capturas equivalentes del prototipo y de la aplicación a 1440 px.
- [ ] Verificar menú móvil, foco, teclado, diálogos y carga de fuentes en navegador.

La disponibilidad anterior del logo y las versiones tipográficas consignadas en
la evidencia inicial se conservan como antecedentes; este ajuste las actualiza.
El host de navegador respondió «The browser access host is unavailable».
No hay capturas equivalentes ni validación visual de los tres anchos.
Se implementaron media queries para esos tamaños, sin presentarlas como prueba.
No se modificaron backend, API, rutas ni conexión; /estado sigue separado.
Las seis tarjetas contienen ejemplos ficticios identificados, no stock ni ofertas
persistidas. Búsqueda, acceso, registro y publicación siguen sin implementar.
Los controles pendientes explican la limitación. No hay inspector de demostración.

Evidencia técnica del ajuste:
- npm run build: compilación correcta con 57 módulos transformados.
- Render de React en servidor: inicio con ocho categorías, seis tarjetas y logo;
  /estado renderizado aparte, sin tarjetas. Es comprobación estructural, no visual.
- HTTP 200 en /, /estado, logo PNG, hero JPG y Fraunces Variable WOFF2 local.
- SHA-256 del logo idéntico al recurso suministrado:
  B8031E32C08A69AD7BB2A4BBB22EBA990578E81C96E88E41606F715589FCDA09.
- Siete JPG incorporados (hero y seis materiales) idénticos a los originales.
- Sustituida Fraunces estática por @fontsource-variable/fraunces 5.3.0;
  licencia conservada. Instalación reportó cero vulnerabilidades.
- No se ejecutó ni se instaló el prototipo; solo se inspeccionaron sus archivos.
- Los intentos iniciales de formateo/compilación dentro del sandbox fallaron
  por caché/acceso de esbuild; repetidos con permisos de ejecución, finalizaron bien.
- La primera comprobación SSR se corrigió por escapado del comando y se repitió
  sin escaneo de dependencias; pasó sin errores. No modifica configuración de la aplicación.
- No se ejecutaron pruebas backend/MySQL en esta tarea porque no se modificaron.

## Evidencia documental — 2026-11-24

- Tarea: registrar construcción desde cero y elección de JavaScript/JSX.
- Fuente: aclaración explícita del responsable del proyecto en esta conversación.
- Archivos: AGENTS.md, PLAN.md, TASKS.md, README.md y ADR 0004.
- Verificación: lectura y búsqueda de instrucciones incompatibles; comprobación
  de que las tareas funcionales permanecen pendientes.
- Resultado: decisión documental registrada; no acredita implementación.
- Limitaciones: no se instalaron dependencias ni se ejecutaron compilación,
  migraciones o pruebas de aplicación.

## Evidencia técnica de etapa 1 — 2026-11-24

Este registro es posterior a la evidencia documental anterior, que se conserva
como antecedente. No completa tareas de identidad, negocio ni gobernanza futura.

- Archivos: frontend/, backend/, docs/api/openapi.yaml, .gitignore, README.md,
  PLAN.md y ADR 0005. ADR 0004 y los ADR 0001–0003 no fueron reescritos.
- Entorno: Windows; Node 24.13.0; npm 11.6.2; MySQL 8.0.46 aislado en 3307.
  MySQL80 original permaneció activo y no se usó para las pruebas.
- Versiones: React/React DOM 19.3.1, Router 7.18.6, Vite 7.3.8,
  plugin React 5.2.0, fuentes 5.3.0; Express 5.3.0, Sequelize 6.37.8,
  CLI 6.6.5, mysql2 3.24.6, dotenv 17.4.2, supertest 7.3.2.
- Instalación: npm ci --ignore-scripts ejecutado en ambas aplicaciones.
  npm run build en frontend finalizó correctamente después de la instalación limpia.
- Backend: npm run test:mysql, 7 pruebas aprobadas, 0 fallos, 0 omitidas.
  Incluye configuración local, rechazo de producción y host externo, HTTP 404,
  JSON inválido 400, cuerpo excesivo 413, salud 200 y fallo MySQL 503 sin detalles.
- MySQL real: migrar, seed dos veces sin duplicación, seis roles sin visitante,
  límites de capacidades empresariales/globales, unicidad, FK, denegación de
  acceso desde usuario de pruebas a desarrollo, reversión y reconstrucción.
- Desarrollo: db:migrate y db:seed aplicados; SQL confirmó 6 roles, 36 permisos,
  68 relaciones. Tras reiniciar la instancia aislada, los datos permanecieron
  y /api/health/ready volvió a responder 200.
  También se verificó una lectura real con Rol.findOne incluyendo Permiso,
  comprobando la asociación N:M y el permiso de acuerdos del administrador empresarial.
- HTTP real: 200 en /api/health y /api/health/ready, inicio y /estado desde Vite,
  y /api/health/ready a través del proxy. Con MySQL detenido: proceso 200,
  disponibilidad 503. Ningún endpoint expone el catálogo de permisos.
- Dependencias: auditorías finales sin vulnerabilidades en ambas aplicaciones.
  Overrides transitivos documentados en README; no se usó degradación forzada.
- Incidencias resueltas: proceso MySQL desprendido cerrado por el ejecutor;
  se mantuvo en sesión activa. npm ci inicialmente bloqueado por esbuild en uso;
  se detuvo Vite y se repitieron instalación y compilación con éxito.
- Limitaciones: host del navegador inaccesible; no se ejecutaron recorridos
  visuales, pruebas a 360/768/1440 px, teclado ni lector. CSS y semántica están
  implementados pero no se presentan como accesibilidad comprobada.
- Logo maestro separado no disponible; no se recreó. Fuentes y licencias locales.
- Los roles persistidos son un catálogo: autenticación y autorización por usuario,
  empresa y recurso siguen pendientes. Tampoco se cerraron riesgos por documentarlos.
- No se conectaron proveedores externos ni se publicó el sistema. Bases de datos
  y secretos locales quedan en .local/ y backend/.env, ignorados por Git.
- Cierre: Vite, API e instancia MySQL aislada detenidos; sin listeners en
  5173, 3001 o 3307. Datos conservados; MySQL80 original sigue activo.

## Validación manual de materiales reportada — 2026-11-26

El responsable confirmó que probó el recorrido pendiente y que funciona:
búsqueda/detalle público, recarga, pausa/reanudación, aislamiento entre empresas,
necesidad privada y revisión final de errores/teclado/tamaños de su lista.
Es validación manual reportada por él; no observación del agente, automatización,
comparación de capturas ni aceptación visual final. No se extiende a operación,
moderación, recuperación, derechos o plataforma incorporados posteriormente.

## Evidencia de operación y gobernanza local — 2026-11-26

- Rama de trabajo: `feature/operacion-empresarial`. Se conservaron cambios y
  datos anteriores; sin push, publicación ni conexión de proveedores en esta tarea.
- Fuentes: anteproyecto vigente, ADR aceptados e instrucciones; consignas
  originales de Proyecto Final, Plan de Producción y taller CRM consultadas en
  Downloads. PostgreSQL permitido expresamente, página física 6 del Proyecto
  Final. ADR 0010 registra el destino autorizado sin reescribir ADR anteriores.
- Migraciones aditivas `20261126000200-operacion-empresarial.js` y
  `20261126000300-solicitudes-derechos.js` aplicadas y registradas en desarrollo
  y pruebas. Metadatos consultados en ambas bases: seis migraciones, **36 tablas
  de dominio y dos internas de Sequelize**. Sin undo, DROP, TRUNCATE ni reinicio;
  MySQL80 no utilizado ni modificado.
- Modelos, validación estricta, servicios, controladores y rutas de solicitudes,
  mensajes, acuerdos, líneas, entregas, confirmaciones, evidencias privadas,
  incidencias, avisos y derechos. Decimales exactos y permisos vigentes bajo
  bloqueos de empresa ordenados; unidad inmutable al tener reserva/entrega.
- `backend: npm run test:mysql`: **68/68 aprobadas, cero fallos y cero omitidas**.
  Incluye identidad, equipo y materiales previos. Exclusivamente
  `nuevo_origen_test`, instancia aislada 3307, fixtures ficticios y sin reiniciar
  datos. Pruebas nuevas en `backend/tests/operations.test.js`.
- Verificado por API: solicitudes sin reserva, versión/proponente, privacidad de
  conversación, cantidades insuficientes, aceptación repetida/concurrente,
  intercambio bilateral y rollback de segunda reserva, cancelación parcial,
  idempotencia de entrega y huella incompatible, confirmaciones de ambas partes,
  uso posterior a recepción, masas medidas/estimadas y fuente, indicadores
  propios, CSV autorizado, evidencia ajena/sin sesión denegada y auditoría.
- Moderación: asignación concurrente con un ganador, caso ajeno denegado,
  acciones prohibidas rechazadas, pausa pública y anulación sin mover existencias.
  Reapertura conserva decisiones previas en auditoría y exige reconfirmar;
  reconfirmación no colisiona con avisos anteriores. Sin decisión en nombre de
  una empresa ni cambio de las condiciones del acuerdo.
- Derechos: consentimiento con historial, exportación acotada con contraseña,
  solicitud propia y revisión sin fingir eliminación, cola global denegada a
  empresa; recuperación pública genérica y entrega manual autorizada sin correo,
  enlaces revocados/usados/vencidos y revocación de sesiones al restablecer.
  Reactivación propia autorizada y ajena denegada.
- Plataforma: cuentas globales sin conversión empresarial, funciones limitadas,
  versiones de borradores inmutables y auditoría. La carrera de última
  administración usa dos fixtures persistidos en un universo de consulta
  acotado a ellos, conservando las cuentas previas de pruebas; transacciones y
  bloqueo real de la fila de rol. Un cambio procede y otro se rechaza 409;
  permanece una administración activa. No es prueba de carga general.
- Limpieza: modo sin cambios y aplicación sobre metadatos ficticios de pruebas
  vencidos hace más de 30 días, con auditoría transaccional. En desarrollo se
  ejecutó únicamente revisión: **cero candidatos y cero eliminaciones**.
  La purga de prueba no afecta empresas, acuerdos ni auditoría.
- Tras añadir aserciones de tendencia diaria se repitió la suite focalizada:
  **18/18 aprobadas**. Campos de tendencia contrastados con cantidad y masa del
  aprovechamiento persistido; no se añadieron conversiones ambientales.
  La última repetición focalizada también pasó 18/18 tras verificar permiso
  antes de consultar cuentas de recuperación y permitir reportes públicos de
  cualquier usuario autenticado, sin dar acceso global a acuerdos empresariales.
- `frontend: npm test`: **2/2** de retorno seguro; rutas nuevas incluidas.
  `npm run build`: correcto, 86 módulos. OpenAPI **0.5.0** validado con
  swagger-cli 4.0.4; esquemas decimales contrastados con punto válido/coma inválida.
- `npm audit --omit=dev` en ambas aplicaciones: **cero vulnerabilidades reportadas**.
  No se instalaron dependencias nuevas de aplicación para operación/gobernanza;
  formato y validador se ejecutaron como herramientas temporales.
- Pantallas integradas: solicitudes/nueva/detalle, acuerdo/entregas, indicadores,
  avisos, casos, derechos, recuperación y plataforma. Inicio y recursos de marca
  conservados; no se copió código del prototipo ni se añadieron controles demo.
- Contrato y guías: `docs/api/operaciones.json`, OpenAPI raíz, README,
  `docs/api/pruebas-manuales-operacion.md`, DER y trazabilidad local.
- Limitación: host CUA de navegador no disponible en el intento de esta tarea.
  No se obtuvieron capturas ni se verificaron teclado/responsive o recorridos
  visuales de las nuevas pantallas. No extender validaciones manuales anteriores.

Pendientes que no se cierran con esta evidencia:

- [ ] Revisión manual nueva, teclado, responsive y ajustes visuales.
- [ ] Ejecución integral de RF-22, exportación exhaustiva y tratamiento de respaldos:
  requiere responsable, excepciones y conservación compartida validados.
- [ ] Correo productivo, integración/evaluación real de IA, documentos/RAG/Drive y tres workflows n8n. Proveedor/modelo ya autorizados en ADR 0015.
- [ ] Eventual CRM externo identificado y autorizado; el taller no fija proveedor.
- [ ] Corte PostgreSQL/Supabase, diferencias de collation, respaldo externo programado y restauración productiva. Ensayo local y regresión registrados abajo; no equivalen al corte.
- [ ] Configuración productiva, proyectos/accesos, regiones, almacenamiento privado,
  comparación/costos y despliegue Render/Vercel/Supabase. No se publicó el sistema.
## Evidencia de mensajería y experiencia — 2026-11-27

ADR 0014 y revisión en `docs/gobernanza/revision-experiencia-2026-11-27.md`.

- [x] Bandeja y chat propios ligados a solicitud/acuerdo, con mensajes previos conservados.
- [x] Cursores, orden cronológico, actualización periódica y envío idempotente por autor.
- [x] Permisos vigentes, pertenencia, auditoría y avisos transaccionales preservados.
- [x] Menú privado común, botones, foco y estados legibles implementados.
- [x] Reintento de avisos, consultas propias solo para intercambio y confirmaciones por etapa.
- [x] Fallo de conexión SQL 503 comprensible sin detalles internos.
- [x] Contrato OpenAPI 0.6.0 validado y guía manual actualizada.
- [x] Recorrido de los 12 pasos de revisión: validación manual reportada por el responsable el 2026-11-27 («sí, todo funciona bien»); incluye chat entre empresas, actualización, persistencia, borrador, enlaces, botones, confirmaciones y avisos.
- [x] Teclado y responsive 360/768/1440 px de ese recorrido: validación manual reportada por el responsable; no automatizada ni observada por el agente.
- [x] Navegación privada del recorrido informado: perfil, ofertas, necesidades, solicitudes, mensajes y avisos; validación manual reportada.
- [ ] Lector de pantalla, historial largo, desconexión/reintento de envío y comprobaciones manuales específicas de otros roles/pantallas no incluidas en los 12 pasos.
- [ ] Confirmación específica de la prueba opcional con una tercera empresa; no se presume disponibilidad de esa cuenta a partir del reporte general. El aislamiento sí tiene evidencia automatizada previa.
- [ ] Ajustes visuales y comparación; pendientes previos de portada/marca conservados.

Pruebas ejecutadas: `backend: npm run test:mysql`, **70/70 aprobadas**, cero
fallos/omisiones, exclusivamente `nuevo_origen_test`; focalizada de operación,
**19/19**. Incluye aislamiento, autor/campos prohibidos, CSRF, claves repetidas y
conflictivas, doble envío concurrente 200/201 con un mensaje, cursores sobre
53 registros, retirada de función en sesión abierta y rollback por auditoría.
`unavailable.test.js` comprueba 503 sin datos internos; no se detuvo MySQL para ello.

Frontend: **4/4** pruebas de fusión con IDs grandes, deduplicación y retorno seguro;
compilación correcta, **93 módulos**. OpenAPI validado con swagger-cli 4.0.4.
Contraste calculado de cuatro pares principales: 9,17:1; 8,40:1; 7,55:1; 8,85:1.
No acredita contraste exhaustivo ni conformidad WCAG.

Migración `20261127000100-mensajeria-idempotente.js` aplicada en desarrollo y
pruebas: columna nullable clave_cliente, índice único autor/clave e índice
solicitud/id. Sin traslado/borrado de mensajes, reset ni modificación de MySQL80.
Backend anterior verificado y reiniciado solo ese proceso en 3001, con
`npm run dev`; ruta nueva 401 sin sesión, proxy/disponibilidad MySQL 200.

Navegador CUA bloqueado al iniciar helper por acceso denegado: sin capturas ni
recorrido visual nuevo. La revisión manual anterior no se extiende a esta versión.
Sin dependencias nuevas de aplicación, código del prototipo, push ni despliegue.
Límites: consulta cada 15 segundos con pestaña visible, sin presencia/lectura
simuladas ni adjuntos; borrador en memoria, sin garantía tras recargar/cerrar.

### Validación manual reportada — 2026-11-27

Tras recibir la lista de 12 pasos, el responsable respondió «sí, todo funciona
bien». Se registra como su confirmación del recorrido descrito, incluido teclado
y los tres anchos indicados. No es una ejecución automatizada, observación
independiente del agente ni comparación de capturas. Los casos opcionales o no
incluidos explícitamente no se dan por probados. Ajustes visuales pendientes
conservados. En este registro solo se modificó TASKS.md, sin tocar código.

## Groq autorizado, ensayo SQL y recuperación — 2026-11-27

- [x] Decisión del responsable: Groq/openai/gpt-oss-120b (ADR 0015).
- [x] Adaptador interno: esquema validado, fuentes limitadas, sin herramientas,
  timeout 30 s, límites de respuesta/contexto y bloqueo privado sin confirmación ZDR.
- [x] Cuatro pruebas del adaptador con transporte exclusivo de pruebas.
- [x] PostgreSQL 17.12 aislado 5433, usuarios y bases de desarrollo/pruebas separados.
- [x] Baseline PostgreSQL transaccional; migraciones MySQL históricas conservadas.
- [x] Respaldo cifrado y restauración en MySQL nuevo: 36 tablas/248 filas/1 archivo,
  conteos y huellas coincidentes, 3,682 s.
- [x] Copia en PostgreSQL aislado: mismas tablas/filas/archivo, 0,565 s;
  accesos temporales revocados únicamente en copia, después de compararla.
- [x] Tres pruebas de respaldo: autenticación del cifrado/manipulación, rutas,
  y rechazo de importación sobre destino ocupado.
- [x] Regresión actualizada: `npm run test:mysql` **77/77** y
  `npm run test:postgres` **77/77**; cero fallos u omisiones en ambas.
- [x] `git diff --check`: sin errores de whitespace (avisos CRLF del entorno).
- [ ] Clave Groq configurada de forma privada, confirmación efectiva de retención
  cero en la cuenta, llamada real y evaluación del modelo. No se enviaron datos.
- [ ] Ocho agentes integrados, cuotas persistidas, auditoría de ejecuciones y banco
  de 40 casos. El adaptador por sí solo no completa RF-15 ni RF-23/24.
- [ ] Documentos/RAG/Drive, correo y tres workflows: continúan pendientes.
- [ ] Supabase/Render/Vercel: proyectos, credenciales, regiones y almacenamiento
  privado; el responsable confirmó que todavía no creó los proyectos.
- [ ] Corte real, collation/ordenación/unicidad, respaldo PostgreSQL nativo,
  copias externas programadas, supresiones al restaurar y RPO/RTO productivos.

Procedimiento y limitaciones en
`docs/gobernanza/ensayo-recuperacion-2026-11-27.md`. MySQL 3307 sigue activo;
no se modificó MySQL80 ni la configuración del backend para cambiar de motor.
No hay despliegue, push, nuevas pantallas ni nueva evidencia visual en esta entrega.

### Configuración inicial de Groq — 2026-11-27

- [x] `npm run groq:configure`: entrada oculta en terminal interactiva,
  preservación de variables ajenas, eliminación de duplicados propios y
  confirmación explícita de retención cero sin activarla por suposición.
- [x] `npm run groq:check`: una llamada con ficha ficticia, timeout, validación
  de salida/fuentes y reporte local sin secretos. Sin lectura de datos empresariales.
- [x] Distinguir rechazo de clave del resto de errores del proveedor sin imprimir
  respuestas internas. Pruebas focalizadas **6/6**, sin fallos u omisiones.
- [x] Git confirma exclusión de backend/.env y .local/groq-check.json.
- [x] Comando de verificación ejecutado: se detuvo por falta de clave; no realizó
  solicitudes. No confundir ese resultado con conexión aprobada.
- [ ] Responsable: crear clave y ejecutar configuración privada; confirmar
  controles reales de retención cero antes de contexto privado.
- [ ] Ejecutar verificación real y registrar evidencia. Ocho agentes/RAG y
  evaluación de 40 casos siguen pendientes, sin nuevas pantallas de IA.

Guía: `docs/agentes/configuracion-groq.md`. No se modificaron bases ni frontend.

## Centro de IA con Groq — 2026-11-27

El apartado anterior describe la preparación inicial. Después el responsable
configuró la clave y confirmó retención cero; reportó `groq:check` exitoso con
1060 ms y `retencion_cero_confirmada_por_operador=true`. No es verificación
remota del ajuste de Groq. Esta entrega sí añade tablas y pantalla de IA.

- [x] ADR 0017 y catálogo de ocho agentes con disponibilidad diferenciada.
- [x] AG-01/02/03/06/07/08: herramientas de lectura, servicios independientes,
  prompts versionados y respuesta común validada. Centro privado integrado.
- [x] Permisos actuales y pertenencia antes de recuperar datos; revalidación
  de sesión/contexto después de llamar al proveedor.
- [x] Compatibilidad determinista por categoría, unidad, stock y restricciones
  conocidas; búsqueda acotada, sin garantía técnica ni cobertura exhaustiva.
- [x] Seguimiento de solicitud/acuerdo/entregas e historial acotado, sin mensajes
  enviados. Indicadores propios y agregados globales sin empresas identificadas.
- [x] Revisión de borradores propios/publicaciones de casos asignados sin resolver
  casos ni consultar evidencia privada excepcional.
- [x] Cuotas persistidas, UUID/reintentos, concurrencia y espera de Groq sin
  llamadas automáticas. Trazabilidad, tokens y auditoría sin prompts completos.
- [x] Migración aditiva aplicada en desarrollo y pruebas de MySQL/PostgreSQL;
  tablas `agentes`/`ejecuciones_ia`, FK y unicidad usuario/clave.
- [x] Llamadas reales de los seis agentes con fixtures nuevos en SQL exclusivo
  de pruebas: respuestas y fuentes válidas. Hubo 429 real tras las tres primeras;
  los otros agentes aprobaron individualmente después de la espera. No se
  simularon respuestas ni se enviaron datos de desarrollo como contexto.
- [x] Suite focalizada final de agentes: **18/18 en cada motor**, incluye plataforma,
  caso asignado, aislamiento, CSRF, baja durante consulta, fallos, cuotas y rollback.
- [x] Regresión completa final: `npm run test:mysql` **97/97** y
  `npm run test:postgres` **97/97**, cero fallos/omisiones. Se corrigió un parámetro
  SQL del agregado global detectado por la prueba adicional de plataforma;
  la última ejecución completa incluye esa corrección y el caso de moderación.
- [x] Frontend: compilación correcta (95 módulos), **4/4** pruebas existentes.
  No son pruebas visuales de la pantalla nueva.
- [x] OpenAPI 0.7.0 validado; `/api/health/ready` 200, `/api/ia` 401 sin sesión,
  ruta frontend `/mi-espacio/ia` 200. No equivale a recorrido con navegador.
- [x] Respaldo/restauración después de ampliar esquema: **38 tablas, 256 filas,
  1 archivo**, huellas coincidentes en nueva base; 4,484 s. Origen conservado.
- [x] `git diff --check` sin errores; búsqueda de patrones de clave privada/Groq
  en código/docs sin coincidencias (no constituye auditoría exhaustiva).
- [ ] AG-04/05: corpus aprobado, documentos, fuentes por fragmento e índice RAG.
- [ ] Banco de 40 casos y evaluación semántica >=80 %, adversariales ampliadas;
  seis respuestas técnicamente válidas no cierran RNF-19 ni RF-15.
- [ ] Salidas especializadas por agente, recomendaciones/reportes vinculados,
  visión/embeddings cuando corresponda, costos con tarifa fechada y purga/plazos.
- [ ] Prueba manual del Centro de IA, teclado, lector y responsive 360/768/1440.
  CUA devolvió host de navegador no disponible: sin capturas ni validación visual.
- [ ] Configuración y límites productivos, despliegue y demás integraciones.

Guía completa: `docs/agentes/entrega-local-2026-11-27.md`. MySQL sigue activo;
no se modificó MySQL80, no se publicaron servicios ni se hizo push.

## Nori — chat y mascota — 2026-11-27

- [x] ADR 0018: nombre/mascota indicados por el responsable. SVG original de
  plantita con maceta, expresión amable y colores compatibles con la marca.
  Logo oficial e inicio conservados. No se usó código del prototipo.
- [x] Interfaz de chat: mensajes en burbujas, sugerencias sin autoenvío, tema y
  recurso plegables, fuentes/limitaciones, estado de espera real y errores.
- [x] Historial SQL privado por titular/empresa, chats nuevos, paginación y
  recuperación tras recarga. Sin credenciales ni conversaciones en localStorage.
- [x] Seguimiento con hasta dos intercambios previos acotados desde backend;
  no se acepta historial de sistema enviado por navegador. Tema/recurso fijos
  por conversación y revalidación del contexto antes de recuperar historial.
- [x] Preguntas guardadas exclusivamente para chat (excepción del ADR 0018);
  aviso visible. Sin preguntas en logs/auditoría. Cuotas/ZDR/permisos conservados.
- [x] Migración aditiva `20261127000400-chat-nori.js` aplicada en desarrollo y
  pruebas MySQL/PostgreSQL: `conversaciones_ia`, `turnos_ia`, FK, claves únicas
  y cursores. Sin reinicios ni eliminación de datos existentes.
- [x] Pruebas focalizadas Nori **9/9**; regresión completa **106/106 en MySQL**
  y **106/106 en PostgreSQL**, cero fallos/omisiones. Incluye aislamiento,
  persistencia, continuidad, CSRF, duplicados, concurrencia, función retirada,
  claves cruzadas, paginación y turno interrumpido sin llamadas automáticas.
- [x] Frontend: **6/6** pruebas, incluida fusión de turnos/recarga con IDs grandes;
  compilación correcta, 98 módulos. No equivalen a prueba visual o de teclado.
- [x] `npm run nori:evaluate`: dos mensajes reales con Groq y fixtures nuevos
  exclusivamente en `nuevo_origen_test`; ambos completados, fuentes válidas,
  Nori identificada y conversación recuperada desde SQL.
- [x] Ilustración renderizada e inspeccionada en imagen local. No es captura de
  la interfaz ni acredita comportamiento responsive.
- [x] OpenAPI 0.8.0 validado; salud 200, conversaciones 401 sin sesión y ruta
  frontend 200. `git diff --check` sin errores; `.env`, reporte y vista previa
  local excluidos de Git. No acredita recorrido visual con sesión.
- [ ] Validación manual de Nori, teclado, lector y 360/768/1440. CUA reintentado:
  host de navegador no disponible; sin capturas de la pantalla.
- [ ] RAG/AG-04/05, banco semántico 40 casos y pendientes productivos anteriores.
- [ ] Plazos/purga, exportación integral y tratamiento de conversaciones al
  restaurar respaldos; esta entrega no cierra RF-22 ni aprueba políticas finales.

Guía: `docs/agentes/nori.md`. El cambio visual no atribuye capacidades nuevas
a la IA ni automatiza decisiones empresariales. Sin dependencias nuevas de app,
push o despliegue. MySQL continúa activo y MySQL80 permanece sin modificaciones.

## Continuación local — Nori, RAG y supervisión — 2026-12-02

Esta sección actualiza el estado histórico anterior; no transforma las pruebas
unitarias del clasificador en evaluación semántica de agentes.

- [x] ADR 0019: derivación por turno, solicitud de recurso/periodo y selección
  persistida, idempotencia, historial revalidado sin bloquearlo por cambios legítimos.
- [x] Presupuesto de treinta segundos compartido entre herramientas y proveedor;
  abortar antes de otra llamada al agotarlo. No ejecuta operaciones empresariales.
- [x] ADR 0020 y autorización expresa: multilingual-e5-small local, revisión fijada,
  modelo preparado y prueba real con red bloqueada, vectores normalizados de 384
  dimensiones y rechazo del exceso de tokens sin truncamiento silencioso.
- [x] Documentos PDF/DOCX/TXT privados, versiones independientes como borrador,
  extracción aislada y límites; aprobación administrativa, ACL de funciones e índice
  SQL local; descarga autenticada, retiro transaccional y auditoría.
- [x] AG-04/05 conectados a recuperación y Groq con fuentes de documento/versión/
  página o fragmento. Sin corpus autorizado no hay respuesta simulada ni llamada.
  Esto no cierra calidad semántica ni sustituye corpus técnico real aprobado.
- [x] Aprobación concurrente, rollback por auditoría, aislamiento entre empresas y
  funciones, citas ajenas y obligaciones técnicas sin evidencia rechazadas; retiro
  durante generación y ocultación de turnos afectados comprobados en API/SQL.
- [x] ADR 0021: supervisión de metadatos propios/globales por administración,
  sin conversaciones ajenas; configuración persistida y auditada de cuotas/agentes,
  aplicada en sesiones abiertas. Sin secretos editables ni costos inventados.
- [x] AG-03 carga propiedades de candidatos en una consulta de lote. AG-07 valida
  hechos numéricos completos con métrica/unidad/dirección, no números aislados.
- [x] Tres migraciones aditivas `20261202000100`, `20261202000200`,
  `20261202000300` aplicadas en desarrollo y pruebas de ambos motores; sin purgas.
- [x] Pruebas reales de Groq con corpus ficticio exclusivo de SQL de pruebas:
  cuatro casos previstos completados en llamadas separadas, fallo 429 preservado
  y espera respetada. Ver evidencia de revisión puntual y sus límites.
- [x] Respaldo/restauración final: 43 tablas, 266 registros y un archivo coinciden
  en destino nuevo, 5,149 s; base original conservada. No acredita backup productivo.
- [x] Contrato OpenAPI 0.9.0 validado. Frontend compilado (101 módulos) y seis
  pruebas existentes aprobadas; no acreditan revisión visual de pantallas nuevas.
- [x] `npm audit --omit=dev` backend: cero avisos en la consulta ejecutada.
- [x] Regresión completa final: `npm run test:mysql` **169/169** y
  `npm run test:postgres` **169/169**, cero fallos/omisiones. Después se reforzó el
  bloqueo del ámbito documental global y se verificó con **6/6** pruebas
  focalizadas en cada motor, incluida consulta autorizada de moderación y retiro.
- [x] Revisión de cambios de texto buscando valores secretos conocidos y patrones:
  sin hallazgos en la ejecución registrada; artefactos privados excluidos de Git.
  No equivale a auditoría de seguridad exhaustiva.
- [ ] Corpus técnico real revisado y aprobado; banco semántico de cuarenta casos,
  calidad/abstención, pruebas adversariales ampliadas y rendimiento del índice local.
- [ ] Revisión manual completa de Nori, Documentos y Supervisión: teclado, lector
  y contraste. El canal nativo CUA no está disponible; la revisión posterior con
  Edge headless y capturas 360/768/1440 se registra en la sección siguiente.
- [ ] Ajustes visuales históricos: permanecen pendientes.
- [ ] Exportación integral y conservación/purga. Eliminación definitiva pendiente
  por instrucción expresa del responsable del 2026-12-02 hasta aprobar política.
- [ ] Workflows n8n ejecutados, correo, sincronización Drive, proyectos externos,
  corte a Supabase y publicación. No se simularon ni se desplegaron.

Guía manual: `docs/agentes/rag-local.md`. Evidencia y límites:
`docs/gobernanza/entrega-local-2026-12-02.md`. Los cambios no están publicados en Git.

## Corrección de estilos y demora de Nori — 2026-12-02

- [x] Corrección de la especificidad CSS que sobrescribía controles especializados
  del chat. Botones sin clase en contenido tienen estilo base; selectores, selector
  de archivos y etiquetas de funciones coherentes con la marca. Nombre de archivo
  separado para que pueda envolver en móvil; botón de enviar de 44 × 44 y foco único.
- [x] Navegación privada móvil desplegable: elimina enlaces cortados lateralmente.
  Apertura y cierre con Enter comprobados en Edge a 360 y 768; escritorio conservado.
- [x] Saludos vuelven a AG-01 y no heredan documentos/impacto ni recuperan memoria
  innecesaria. Orientación usa razonamiento bajo de Groq, con el mismo modelo
  autorizado y esquema estricto. Especialistas conservan razonamiento medio.
- [x] Consultas interrumpidas identificadas tras 45 segundos, con fallo persistido
  y reintentos idempotentes sin llamada automática; presupuesto activo de 30 s intacto.
- [x] `npm run nori:evaluate -- --saludo`: «Hola» real, datos ficticios en SQL de
  pruebas, 782 ms de servicio backend, 675 ms de ejecución y 77 tokens de salida.
  Es una muestra puntual; no mide p95 ni garantiza latencia futura del proveedor.
- [x] Capturas de Nori, Documentos, Supervisión empresarial y configuración de
  plataforma a 360/768/1440: doce casos sin desplazamiento horizontal detectado.
  Artefactos `.local/visual-review/`, con fixtures SQL de pruebas y proveedor
  ficticio exclusivamente para aislar la revisión visual. La llamada real de
  Groq anterior es una verificación distinta. No se usó la sesión del responsable.
- [x] Inspección de muestras de capturas y comprobación de estilos calculados:
  controles de acción con colores de marca, radios y tamaños táctiles.
- [x] Corrección verificada con **40/40 pruebas técnicas focalizadas en MySQL**
  y **40/40 en PostgreSQL**, sin fallos/omisiones. Frontend **6/6** y compilación
  correcta (101 módulos). No es el banco semántico de cuarenta casos de IA.
- [ ] Revisión manual completa de lector, contraste y todos los recorridos privados;
  los ajustes visuales históricos no se dan por terminados globalmente.

Detalle: `docs/gobernanza/correccion-estilos-latencia-2026-12-02.md`.

## Textos de interfaz — 2026-12-03

- [x] Lenguaje más claro en inicio, identidad, equipo, derechos, documentos y Nori.
  Diagnósticos bajo detalles de soporte; códigos y estados HTTP conservados.
- [x] Avisos de privacidad, políticas en revisión, ejemplos ilustrativos y ausencia
  de envío de correo conservados; pantalla técnica separada.
- [x] Compilación frontend correcta (102 módulos) y pruebas existentes **6/6**,
  sin fallos ni omisiones.
- [x] Doce casos Edge headless a **360, 768 y 1440 px**, sin desplazamiento
  horizontal detectado; menú privado con Enter a 360/768 e inspección de muestras
  de capturas. Cuentas y proveedor ficticios en SQL exclusivo de pruebas.
- [ ] Revisión manual integral de accesibilidad y recorridos; ajustes visuales
  históricos pendientes. No extender estas evidencias a todas las pantallas.

Evidencia y límites: `docs/gobernanza/textos-interfaz-2026-12-03.md`.

## PostgreSQL, notificaciones, soporte y accesibilidad — 2026-12-03

- [x] ADR 0022 registra PostgreSQL único y ampliaciones autorizadas; ADR previos
  conservados. Instrucciones vigentes en README; versión anterior archivada.
- [x] Corte local a destino PostgreSQL nuevo: 43 tablas, 325 registros y un archivo
  coinciden. Cuentas preservadas y accesos de la copia revocados. MySQL aislado
  detenido; controlador y comandos retirados, origen inactivo conservado.
- [x] Migración aditiva PostgreSQL `20261203000100-soporte.js` aplicada a desarrollo
  y pruebas: 45 tablas de dominio, sin reinicios ni destrucción de datos.
- [x] Respaldo y restauración PostgreSQL en destino nuevo: 45 tablas, 325 registros
  y un archivo coincidentes. Endpoint real ready/up; no acredita producción.
- [x] Campanita con contador rojo, lectura persistida, ventana e historial;
  destinatario desde sesión, consulta periódica y ausencia de envío de correo.
- [x] Soporte empresarial persistido: casos, respuestas, estados, cierre/reapertura,
  permisos por empresa/plataforma, auditoría y notificaciones transaccionales.
- [x] Accesibilidad pública: tamaño de texto, contraste, reducción de movimiento,
  restablecimiento y persistencia exclusiva de preferencias visuales.
- [x] Regresión PostgreSQL **182/182**, sin fallos ni omisiones. Refuerzo posterior
  de baja concurrente verificado con **9/9** focalizadas de soporte.
- [x] Frontend **6/6**, build correcto (106 módulos); doce casos Edge headless a
  360/768/1440 sin desbordamiento horizontal detectado. Circuito de soporte,
  lectura del aviso, Escape/foco y persistencia de preferencias comprobados con
  cuentas ficticias de SQL de pruebas. No son validaciones manuales del responsable.
- [ ] Validación manual del responsable de pantallas nuevas, lector, contraste
  medido y navegadores adicionales. No declarar conformidad WCAG completa.
- [ ] Ajustes visuales históricos, corpus RAG real y evaluación semántica,
  correo, Drive, n8n, Supabase y publicación. Eliminación definitiva pendiente.

Detalle y pasos manuales: `docs/gobernanza/entrega-postgresql-utilidades-2026-12-03.md`.

## Ajuste de notificaciones — ADR 0023, 2026-12-03

- [x] Sustituida la ventana modal central por cuadro desplegable no modal anclado
  junto a la campanita, sin fondo oscuro. Contador rojo y lectura conservados.
- [x] Historial paginado dentro del cuadro; retirada la página independiente y
  su enlace. URL histórica redirige al espacio privado con notificaciones abiertas.
- [x] Frontend compilado (105 módulos), **6/6** pruebas aprobadas. Edge headless
  con cuentas ficticias de PostgreSQL de pruebas: doce capturas a 360/768/1440,
  sin desbordamiento horizontal detectado, cuadro bajo la campanita y no modal.
  Cierre por segundo clic, clic exterior y Escape; lectura, desaparición del
  contador y retorno de foco comprobados. Inspección de capturas móvil/escritorio.
- [ ] Validación manual del responsable y navegadores adicionales. No extender
  el resultado a conformidad integral de accesibilidad.

Artefactos locales ignorados: `.local/popover-review-2026-12-03/`.

## Accesibilidad ampliada y scroll — ADR 0024, 2026-12-03

- [x] Bloqueo compartido del fondo en notificaciones/accesibilidad, scroll interno
  independiente y restauración de posición/estilos al cerrar la última ventana.
- [x] Modo oscuro, contraste combinado, espaciado, enlaces resaltados y reinicio
  de preferencias; logo original conservado. Preferencias locales sin datos de negocio.
- [x] Español/inglés en interfaz propia: catálogo de 979 entradas y 952 usos
  estáticos comprobados sin claves faltantes. Fechas según idioma y lang actualizado.
  Rutas, enums y valores enviados al backend conservados, incluida categoría del inicio.
  Contenidos empresariales, respuestas IA y políticas conservan idioma original;
  mensajes dinámicos sin traducción explícita no se inventan o traducen por servicio.
- [x] Voz local bajo acción explícita: selección/página, voz, velocidad, pausa,
  continuación, parada y cancelación por idioma/ruta. Campos y contenido oculto
  excluidos. Sin micrófono, proveedor remoto ni lectura automática.
- [x] Frontend **10/10**, cero fallos/omisiones. Incluye traducciones/interpolaciones
  y dos ventanas compartiendo bloqueo. Build correcto, 110 módulos; idioma en
  archivo separado de 62,68 kB y principal de 453,65 kB (sin aviso de tamaño >500 kB).
- [x] Edge headless con PostgreSQL exclusivo de pruebas y cuentas ficticias:
  **18 capturas a 360/768/1440**, sin desbordamiento horizontal detectado.
  Scroll del fondo bloqueado con rueda fuera de ambas ventanas; apertura desde
  una posición intermedia conserva posición visual y cabecera. Idioma, preferencias,
  lectura del aviso, cierre y foco verificados. Muestras visuales inspeccionadas;
  corregidos textos oscuros de Nori y fondo claro del buscador.
- [x] Controles de voz probados con motor ficticio aislado: solo voz local elegida,
  pausa/continuación/parada y cancelación al cambiar idioma. Prueba SEPARADA con
  motor nativo Edge: frase ficticia, eventos reales start/end y voz local es-MX.
  No equivale a evaluación humana de audio ni a voz inglesa disponible.
- [ ] Revisión manual del responsable: sonido y pronunciación, lector de pantalla,
  contraste medido, táctil real, navegadores adicionales y mensajes dinámicos.
  Ajustes visuales históricos y evaluación integral WCAG siguen pendientes.

Detalle: `docs/gobernanza/accesibilidad-ampliada-2026-12-03.md`.

## Lectura directa y ayudas de color — ADR 0025, 2026-12-03

- [x] «Escuchar esta página» visible al inicio del contenido y accesible después
  de saltar al contenido. En privado lee la sección actual, sin menú lateral.
- [x] Acción «Escuchar selección» junto al fragmento y en la barra de lectura,
  sin voz/foco automático al seleccionar. Selección limitada al contenido principal,
  sin campos, texto oculto o controles del propio lector. Un reproductor compartido.
- [x] Panel agrupado por lectura/presentación, idioma, ayudas visuales y voz.
  Paletas azul/naranja, violeta/turquesa y neutra; foco reforzado y preferencias
  persistidas/restablecibles. Logo y fotos sin filtros.
- [x] Estados con texto y símbolos ✓ / ! / × / • y bordes diferenciados;
  una entrega no se identifica como aprovechamiento confirmado.
- [x] Frontend **12/12**, sin fallos ni omisiones; build correcto, **115 módulos**.
  Pruebas nuevas de fragmentación sin pérdida y significado de estados.
- [x] Edge: selección real con mouse y activación con Enter; exclusión de campos,
  contraseñas ficticias y ocultos, lector compartido, persistencia, reset e inglés.
  **18 combinaciones** de tres paletas, claro/oscuro y 360/768/1440 sin overflow
  horizontal detectado. Botón y muestras de estado verificadas con contraste
  mínimo 4,5:1; no es medición de toda la aplicación. Capturas de panel y selección.
- [x] Voz NATIVA real de Edge: ambos accesos, página y selección, iniciaron y
  terminaron frase ficticia con voz local es-MX. Sin síntesis remota. Se distingue
  del motor ficticio usado para inspeccionar texto y excluir campos/ocultos.
- [x] Repetido recorrido de soporte, notificaciones, scroll, idiomas y preferencias
  en API/PostgreSQL exclusivo de pruebas; dieciocho capturas sin overflow detectado.
- [ ] Revisión humana con lector de pantalla, personas con daltonismo, tacto real,
  pronunciación y navegadores adicionales. Crear selección solo con teclado depende
  del modo de cursor del navegador; se probó activación con Enter, no ese modo.

Detalle: `docs/gobernanza/lectura-directa-colores-2026-12-03.md`.

## Controles compactos y perfiles de color — ADR 0026, 2026-12-03

- [x] Icono de lectura en cabecera sin franja grande ni texto permanente: 44 × 44 px,
  pictograma de 20 px, nombre accesible, ayuda y salto de teclado. Pausa/continuación
  desde el mismo control; selección y parada conservadas.
- [x] Perfiles opcionales protanopia, deuteranopia, tritanopia y acromatopsia;
  presets ajustables, personalizado, compatibilidad con preferencias anteriores,
  persistencia y reset. No se almacenan diagnósticos o perfiles en backend.
- [x] Espaciado de cabecera móvil, foco y botones contextual/ayuda pulidos.
  Estilos y enlace de salto consolidados sin duplicados.
- [x] Frontend **12/12**, sin fallos/omisiones, build correcto (**116 módulos**).
- [x] Edge: doce casos de cuatro perfiles × 360/768/1440; icono medido en 44 × 44,
  sin texto interior, con etiqueta y teclado; selección de paleta, persistencia,
  personalizado, reset e inglés comprobados. Capturas inspeccionadas.
- [x] Los accesos por icono y selección completaron frase ficticia con voz nativa
  local es-MX. Distinto de los motores ficticios de otras comprobaciones.
- [x] Repetido recorrido privado de soporte/notificaciones, scroll e idiomas
  en PostgreSQL exclusivo de pruebas, sin usar perfiles del responsable.
- [ ] Validación humana de preferencias de color y pronunciación; lector de
  pantalla, tacto físico y otros navegadores. No se declara corrección clínica
  o conformidad integral WCAG.

Artefactos locales ignorados: `.local/compact-accessibility-2026-12-03/`.
Perfiles y decisiones: `docs/adr/0026-icono-lectura-perfiles-color.md`.

## Revisión transversal local — 2026-12-03

Revisión solicitada por el responsable, sin corregir código funcional ni cambiar
configuración, dependencias, ADR o datos de desarrollo. Solo documentación y
artefactos de prueba ignorados. No acredita ausencia total de errores.

- [x] Releídos AGENTS, PLAN, estado de TASKS, contratos y documentación aplicable;
  extraídos anteproyecto (54 páginas) y libro de marca (22 páginas) para contraste.
- [x] Regresión completa `npm run test:postgres`: **183/183**, cero fallos,
  omisiones o cancelaciones; exclusivamente `nuevo_origen_test`. Incluye permisos,
  concurrencia, rollback, identidad, equipo, catálogo, operaciones, agentes,
  documentos, embeddings reales locales, soporte y recuperación criptográfica.
  Los proveedores de IA de estas pruebas son dobles aislados, no llamadas a Groq.
- [x] Frontend `npm test`: **12/12**, sin omisiones; `npm run build` correcto,
  **116 módulos**. Estas pruebas unitarias no equivalen a todos los recorridos UI.
- [x] Repetido circuito real API/PostgreSQL de pruebas de soporte/notificaciones y
  preferencias: dieciocho capturas a 360/768/1440, sin overflow detectado; Escape,
  foco, scroll de fondo, idiomas y persistencia. Voz simulada para estos controles;
  no nueva evaluación humana de audio ni de lectores de pantalla.
- [x] Muestra de carga HTTP local: **1.000 ofertas ficticias**, veinte trabajadores
  simultáneos, **400 solicitudes**, cero errores. Catálogo: 200 muestras, p95
  **509 ms**; detalle: 200 muestras, p95 **121 ms**. Windows, Node 24.13.0,
  PostgreSQL aislado 5433, pool 5. Foto pequeña compartida; no mide descarga de
  imágenes, frontend, red externa ni producción. Empresa de carga inactivada al
  terminar; fixtures solo en pruebas, sin purgar datos existentes.
- [x] `npm audit --json` de ambos proyectos: cero vulnerabilidades conocidas
  reportadas en esta consulta. No acredita ausencia de vulnerabilidades propias.
- [x] Sintaxis de **147** archivos backend verificada; **290** archivos de texto
  candidatos a Git revisados por patrones de claves de proveedor/privadas: sin
  hallazgos. `.env` reales no versionados y exclusiones locales verificadas.
  No es análisis completo del historial Git ni de todos los datos personales.
- [x] Reproducciones aisladas de UI con API ficticia y dos casos de prueba;
  reproducciones de búsqueda y baja concurrente con PostgreSQL real de pruebas.
  Estas verificaciones detectan defectos, no los declaran corregidos.

Hallazgos de la revisión y resolución posterior (evidencia en la entrega siguiente):

- [x] Soporte (corregido y regresión de navegador): cargar respuestas antiguas y cambiar de caso permitía que la
  respuesta tardía sobrescriba el detalle actual. URL de caso 102 con título y
  respuestas del 101 reproducidos. Cancelar/invalidar la petición y comprobar
  identidad del caso antes de actualizar estado; cubrir con regresión de UI.
- [x] Perfil empresarial (corregido y regresión SQL de concurrencia): un PATCH ya autorizado y detenido antes del UPDATE
  puede terminar con 200 y persistir después de desactivar al actor. Las llamadas
  posteriores sí reciben 401. Usar bloqueo y autorización vigente dentro de una
  transacción común a las bajas; añadir regresión de concurrencia.
- [x] Búsqueda (corregida y regresión SQL): `Papel` encontraba el fixture y `papel` devolvía cero en PostgreSQL.
  Revisar ILIKE/normalización e índices sin perder escape de comodines o límites;
  probar catálogo privado/público y ubicación.
- [x] Cliente API (corregido y pruebas unitarias/navegador): un 502 HTML provocaba SyntaxError al intentar JSON y perdía
  estado/código HTTP. Normalizar respuestas no JSON y comprobar errores de proxy,
  sesión y reintentos, sin mostrar el HTML recibido ni repetir mutaciones.
- [x] Inglés (corregido y pruebas dinámicas/navegador): campana `Notifications, 1 sin leer` y título `Respuesta de soporte`
  reproducidos. Localizar títulos/enums/interpolaciones y ampliar cobertura más
  allá de llamadas estáticas a uiText; mantener contenido empresarial original.
- [x] Conciliación documental realizada: el contrato de sesión mencionaba MySQL,
  DER describe MySQL actual y trazabilidad conserva agentes/RAG como pendientes
  anteriores. PLAN contiene un bloque ADR 0025 repetido. Conservar ADR aceptados
  y evidencias históricas sin presentar esos textos como estado actual.

Mejoras y verificación pendientes: optimizar recursos gráficos (aprox. 732–910 kB
por imagen suministrada) y carga por ruta, medir Nori/RAG sin omitir comprobaciones
de permisos, ampliar pruebas UI reproducibles en el repositorio, lector de pantalla,
táctil y matriz de navegadores del anteproyecto. Corpus real y evaluación semántica
de cuarenta casos/80 % no se sustituyen por cuarenta casos de clasificación.
Correo, Drive, n8n, Supabase, Render/Vercel, políticas definitivas y conservación
continúan pendientes de sus decisiones, configuración y evidencias específicas.

Artefactos ignorados: `.local/review-2026-12-03/` (reproducciones, capturas, carga
y análisis estático) y `.local/accessibility-expanded-2026-12-03/`.
No se hizo commit/push ni se dejaron servidores temporales de esta revisión.

## Correcciones de revisión y RAG por ámbitos — ADR 0027, 2026-12-03

- [x] Decisión del responsable registrada: Groq genera respuestas documentales
  de plataforma/empresa; E5 ejecuta embeddings en backend. Los pesos se prepararán
  en el servidor productivo; no se eligió otro proveedor ni se desplegó.
- [x] Soporte cancela/descarta historial tardío y verifica caso actual antes de
  mezclar respuestas. Regresión reproduce cambio 101→102 mientras carga historial.
- [x] Ediciones propias y empresariales bloquean empresa/usuario/sesión y revisan
  estado, vencimiento y permisos dentro de la transacción. Baja confirmada mientras
  el PATCH espera devuelve 403, no persiste el cambio, y la sesión posterior 401.
- [x] Búsqueda PostgreSQL con ILIKE en título/ubicación y escape de comodines.
  Regresión de mayúsculas/minúsculas en consultas privadas y públicas.
- [x] Cliente API conserva estado HTTP ante 502 HTML, no muestra ese HTML,
  invalida sesión ante 401 no JSON y no repite mutaciones. Pruebas de JSON inválido,
  CSRF malformado y error JSON válido.
- [x] Notificaciones traducen nombres de eventos y contador; soporte/documentos
  localizan enums y etiquetas sin traducir contenido empresarial. Prueba dinámica
  complementa la cobertura de claves estáticas.
- [x] Documentos muestra empresa/plataforma como ámbitos explícitos. API filtra
  ámbito antes de paginar, obtiene empresa de sesión y rechaza IDs empresariales
  como filtros. Carga/aprobación permanecen en el ámbito propio.
- [x] Recuperación conserva alcance/categoría de las fuentes. Reutiliza el vector
  de pregunta solo dentro de una ejecución, releyendo permisos/estado/fragmentos
  antes de responder. Desempate de fuentes con BIGINT sin perder precisión.
- [x] Carga por rutas con Suspense y error recuperable. Principal compilado
  **306,88 kB** frente a **461,59 kB** del corte anterior; no mide tiempo de red.
- [x] Derivados WebP y tamaños 480/960 px, originales conservados. Logo sin pérdida.
  Suma de ocho derivados principales **1.481.924 bytes** frente a **6.604.963 bytes**
  de originales (78 % menos); no representa por sí sola el peso inicial de página.
- [x] Conciliados PLAN, AGENTS, README, trazabilidad, DER y contratos de API;
  referencias históricas identificadas, bloque duplicado retirado y ADR aceptados
  conservados. No se aplicaron nuevas migraciones ni se instalaron dependencias.
- [x] Regresión completa PostgreSQL **187/187**, sin fallos/omisiones; después del
  refuerzo final de listas técnicas, **19/19 focalizadas**, también sin omisiones.
  Datos ficticios exclusivamente en `nuevo_origen_test`; desarrollo preservado.
- [x] Frontend **14/14**, build correcto (**133 módulos**). Suite de navegador
  permanente `npm run test:browser`: 360/768/1440, historial, inglés, teclado,
  ámbitos, 502 y carga de imágenes del inicio; sin overflow/errores JS detectados.
  API ficticia de UI identificada, distinta de las pruebas SQL.
- [x] Repetido circuito real de soporte/notificaciones y accesibilidad contra SQL
  de pruebas: dieciocho capturas; scroll, foco, idioma y persistencia verificados.
  No se atribuye esa evidencia al responsable ni a un lector de pantalla humano.
- [x] Inferencia E5 y llamadas reales a Groq con corpus exclusivamente ficticio:
  AG-05 completó dos consultas con fuentes; AG-04 completó abstención alimentaria/
  estructural en 1.822 ms. También hubo respuestas rechazadas y un límite temporal
  del proveedor; no se declara una evaluación íntegramente exitosa de cuatro casos.
- [x] Revisión de una respuesta real detectó sugerencias/requisitos técnicos sin
  fuente, incluso en listas numeradas. Refuerzo de prompt versionado 20261203.3 y
  validador, con negativos permanentes. La respuesta problemática posterior se
  bloqueó con AI_RESPONSE_INVALID, sin entregarla como recomendación validada.
  Informes nuevos de `rag:evaluate` conservan archivo por ejecución y el último.
- [ ] Mejorar/evaluar calidad y abstención de AG-04 y AG-05 con corpus aprobado,
  citas, ausencia de requisitos inventados y contradicciones de políticas. Un
  rechazo seguro no es una respuesta útil ni evidencia del umbral académico.
- [ ] Banco semántico de cuarenta casos/80 %, revisión humana de documentos y
  políticas reales; accesibilidad con lector/táctil y otros navegadores.
- [ ] Render/Vercel/Supabase, capacidad E5/almacenamiento/pesos del servidor,
  correo, Drive, n8n, políticas definitivas y conservación. No están desplegados.

Evidencia local ignorada: `.local/browser-regressions/`,
`.local/accessibility-expanded-2026-12-03/`, `.local/review-2026-12-03/` y
`.local/rag-evaluation-*.json`. No se hizo commit ni push en esta entrega.

## Avisos generales de plataforma — ADR 0028, 2026-12-03

- [x] Administración global autorizada gestiona borradores, edición versionada,
  vista previa, confirmación de publicación inmediata, vencimiento opcional y retiro
  con motivo. Empresas y moderación no pueden listar ni mutar avisos administrativos.
- [x] Contenido publicado inmutable; corrección mediante retiro/nuevo aviso.
  Auditoría transaccional sin copiar mensajes y revalidación de actor bajo bloqueo.
- [x] Campanita conserva su cuadro lateral y contador rojo. Mensaje/título del aviso
  dentro del cuadro, sin nuevo módulo para empresas ni HTML ejecutable. Lectura
  individual persistida; destinatarios obtenidos de sesión, no del navegador.
- [x] Entrega idempotente al consultar feed para cuentas actuales/nuevas/reactivadas
  durante vigencia; unicidad usuario/canal/evento. Retiro y vencimiento se excluyen
  también de contador y lectura. No se borran notificaciones ni historial.
- [x] Migración PostgreSQL `20261203000200-avisos-plataforma.js` aplicada en
  desarrollo y pruebas: tabla `avisos_plataforma`, FK nullable `notificaciones.aviso_id`,
  índices y CHECK; 46 tablas de dominio, sin reinicios ni purgas de datos existentes.
- [x] Siete verificaciones específicas SQL aprobadas: autorización/CSRF/validación,
  claves y versiones, concurrencia sin duplicar, entrega/lectura por cuenta,
  registros posteriores, vencimiento/retiro, rollback de auditoría y baja concurrente.
- [x] Regresión PostgreSQL completa **194/194**, cero fallos/omisiones/cancelaciones.
  Frontend **14/14** y build correcto (**135 módulos**).
- [x] Navegador Edge headless, Express real y PostgreSQL exclusivo de pruebas:
  borrador→vista previa→confirmación→publicación→dos empresas→lectura privada→retiro.
  Revisado a **360/768/1440**, seis capturas de preview/campanita, sin overflow ni
  errores JS detectados; Escape/foco comprobados. Muestras de capturas inspeccionadas.
  Fixture retirado al finalizar; no se publicaron avisos reales en desarrollo.
- [x] ADR nuevo, instrucciones, plan, README, DER y contrato de API actualizados;
  no se reescribieron ADR aceptados ni se cambiaron proveedores o dependencias.
- [ ] Validación manual del responsable, lector de pantalla, tacto real y navegadores
  adicionales. No se extienden las evidencias manuales históricas a este módulo.

No se envió correo, publicó sitio, integró IA ni hizo commit/push. Programación
futura y avisos a visitantes fuera de alcance. Pendientes previos de calidad RAG,
servicios externos y políticas/conservación se mantienen. Artefactos ignorados:
`.local/announcements-browser/`; pruebas permanentes en backend/tests y
frontend/tests/browser/announcements.cjs.

## Cierre local antes de IA/RAG/workflows — ADR 0029, 2026-12-04

- [x] Historial de solicitudes en bloques de 50 eventos, cursor BIGINT como
  cadena, sin el corte de 200. API adicional con validación estricta del cursor
  y rango PostgreSQL, sesión, permiso y pertenencia empresarial por consulta.
- [x] Interfaz con Cargar más, carga, error/reintento, deduplicación por ID y
  cancelación al desmontar/cambiar solicitud. Conserva componentes y estilos
  existentes. No se crean eventos ficticios en desarrollo.
- [x] Exportación con contraseña actual agrega mensajes propios de solicitudes
  accesibles y metadatos de documentos propios del ámbito actual. Campos
  permitidos explícitos; no exporta mensajes ajenos, claves de cliente, rutas
  internas, hashes de contraseñas o vectores. Exclusiones visibles en JSON/UI.
- [x] Nuevas regresiones SQL: 206 eventos sin duplicados y en orden, consulta
  anónima y ajena denegadas, cursores/filtros inválidos, mensajes/documentos
  propios frente a ajenos y retiro de permisos efectivo en sesión abierta.
- [x] Regresión final `npm run test:postgres`: **196/196**, cero fallos,
  cancelaciones u omisiones. Datos ficticios solo en `nuevo_origen_test`.
  La primera ejecución encontró PostgreSQL aislado detenido; se inició la
  instancia 5433 y se repitieron pruebas. Dos fixtures nuevos inicialmente
  reutilizaban sesiones revocadas por pruebas previas; se separaron las cuentas
  ficticias y se repitió la suite completa. No se ocultan estos intentos fallidos.
- [x] Frontend `npm test`: **14/14**; `npm run build`: **136 módulos**.
  La compilación inicial fue bloqueada por el aislamiento de archivos del
  entorno; repetida con acceso autorizado, terminó correctamente.
- [x] Edge headless `npm run test:browser` a **360/768/1440 px**: recorrido
  de 206 eventos, error temporal y reintento, sin duplicados ni overflow; también
  soporte, teclado, inglés, ámbitos, API 502 e imágenes de inicio. API ficticia
  de UI identificada; no sustituye las verificaciones de autorización SQL.
- [x] Respaldo cifrado AES-256-GCM y restauración en destino PostgreSQL nuevo:
  **46 tablas, 336 filas y un archivo**, comparación sin diferencias. Origen
  conservado; sesiones revocadas en la copia. Ninguna base ocupada sobrescrita.
- [x] ADR nuevo, PLAN, README, contrato API y preparación de producción
  actualizados. Guía manual en `docs/api/pruebas-manuales-cierre-local.md`.
  Sin nuevas migraciones o dependencias, cambios de proveedores o despliegue.
- [ ] Exportación integral de archivos originales e historial de IA; el alcance
  actual no se presenta como exportación completa. Originales disponibles
  mediante descarga autenticada en Documentos según permisos.
- [ ] Validación manual del responsable de estos controles, lector de pantalla,
  tacto real y navegadores adicionales. Ajustes visuales históricos pendientes.
- [ ] Políticas definitivas y conservación aprobada antes de ejecutar bajas o
  anonimización. No se implementa eliminación definitiva por suposición.
- [ ] Configuración y comprobación productivas, respaldos diarios externos y
  tiempos de recuperación. El ensayo local no acredita estos controles.
- [ ] IA, RAG y workflows pospuestos por instrucción actual del responsable;
  corpus real revisado y evaluación semántica siguen pendientes. No se hicieron
  conexiones externas nuevas ni llamadas reales a Groq en esta entrega.

Evidencia ignorada: `.local/cierre-local-tests-final.log`,
`.local/cierre-operaciones-tests.log`, `.local/cierre-backup.log`,
`.local/cierre-restauracion.log` y `.local/browser-regressions/`.
Servidor Vite temporal de pruebas detenido. La instancia PostgreSQL aislada
queda disponible. Cambios locales en `feature/cierre-local-calidad-derechos`;
sin commit, push o integración a main en esta entrega.

## Acceso con Google preparado — ADR 0030, 2026-12-04

- [x] Flujo opcional junto a contraseña, con biblioteca oficial google-auth-library
  10.9.1 en backend y lockfile. Instalación auditada: cero vulnerabilidades
  informadas en ese momento; no equivale a garantía permanente.
- [x] Verificación criptográfica con biblioteca oficial: firma, emisor, audiencia,
  vencimiento, identificador estable, correo verificado Gmail/Workspace y nonce.
  Prueba RSA con claves ficticias y certificados en memoria, sin consultar Google.
- [x] Desafío de diez minutos, cookie HttpOnly y solo hash persistido. Propósito
  y titular comprobados; consumo transaccional, replays y concurrencia probados.
  SDK externo solo tras click; no One Tap ni almacenamiento de credenciales.
- [x] Registro transaccional conserva empresa/usuario/roles empresariales,
  contraseña propia, aceptaciones versionadas y consentimiento sin premarcar.
  Se agrega identidad y auditoría en la misma transacción; fallo revierte todo.
- [x] Vinculación propia desde perfil con contraseña y mismo correo verificado;
  no se fusionan cuentas por correo. Unicidad por sujeto y usuario. Desvincular
  conserva acceso por contraseña/sesión actual y revoca otras sesiones.
- [x] Sesiones y permisos actuales de Nuevo Origen, sin roles/empresa del cliente.
  Usuarios/empresas inactivos rechazados. Errores de confirmación privada devuelven
  400 y no expulsan la sesión del navegador como si hubiera vencido.
- [x] Exportación propia informa proveedor/fecha de vínculo, sin sujeto externo
  ni token. Auditoría sin credenciales; actualización del borrador de privacidad
  documenta el tratamiento previsto y mantiene su estado no publicable.
- [x] Migración aditiva PostgreSQL `20261204000100-acceso-google.js` aplicada
  en desarrollo y pruebas: identidades_google, desafios_google, FK, unicidad,
  CHECK e índice. 48 tablas de dominio; ninguna base reiniciada ni datos borrados.
- [x] Regresión completa SQL **205/205**, cero fallos, omisiones o cancelaciones.
  Tras ajustes finales de errores/exportación: Google+operaciones **30/30**.
  Las primeras pruebas detectaron request_id ausente en auditoría; se corrigió
  y repitió la verificación. No se atribuyen esas ejecuciones fallidas como éxitos.
- [x] Frontend **14/14**, compilación correcta de **139 módulos**. Edge headless
  con SDK/API ficticios a **360/768/1440**: registro, vínculo/desvínculo, retorno
  público, consentimiento no marcado, sin tokens/contraseñas en localStorage,
  sin errores JS o desbordamiento horizontal detectados. No es acceso Google real.
- [x] Comando `npm run google:configure`, guía de consola/configuración y pruebas
  manuales, contrato API, README, PLAN y DER actualizados; ADR aceptados conservados.
  También corregidos caracteres dañados en las notas documentales del ADR 0029.
- [x] Cliente OAuth web creado según confirmación del responsable; configuración
  local GOOGLE_CLIENT_ID comprobada posteriormente como presente, sin mostrar
  su valor. Esto no acredita un acceso Google real exitoso.
- [ ] Prueba real de Gmail/Workspace, selector cancelado, expiración/reintento,
  navegador real, lector y teclado del botón oficial; no sustituirla por mocks.
- [ ] Configuración productiva, dominios/contacto/políticas aprobadas y revisión
  de CSP/COOP/cookies. No se publicaron recursos ni se solicitaron APIs Gmail/Drive.

Evidencia ignorada: `.local/google-tests.log`, `.local/google-regresion-final.log`,
`.local/google-cierre-tests.log`, `.local/google-browser/`. La guía vigente está
en `docs/gobernanza/configurar-acceso-google.md`. IA/RAG/workflows siguen para
la siguiente etapa. No se creó un proyecto Google ni se hicieron llamadas reales
de autenticación. Cambios locales sin commit/push de esta entrega.
Configuración local comprobada: Google deshabilitado. Servidor Vite temporal
de pruebas detenido; PostgreSQL local conservado disponible.

## Ajuste visual del acceso — ADR 0031, 2026-12-04

- [x] Sustituido el doble paso por un solo botón oficial al entrar, blanco con
  borde y texto signin_with localizado. No hay botón adicional para elegir otra
  cuenta ni se intenta simular el popup oficial con componentes propios.
- [x] Acceso en tarjeta compacta, separador de métodos, botón de correo de ancho
  completo, marca/tipografías existentes y adaptación móvil. Errores y reintentos
  se muestran dentro del formulario, sin capa de fondo de la aplicación.
- [x] SDK cargado al mostrar el control habilitado (sustituye carga tras click).
  Nonce renovado antes de vencer, callbacks desmontados descartados y bloqueo de
  doble envío. Solo emisión de desafíos aumenta a mínimo 30/15 min; login mantiene
  su límite. COOP same-origin-allow-popups en Vite y preview, sin despliegue.
- [x] Frontend **14/14**, build correcto de **140 módulos**; Google/SQL **9/9**.
  Edge headless con SDK/API ficticios: botón único, parámetros signin_with/outline,
  error y reintento sin cambio del fondo, registro, vínculo/desvínculo y retorno
  a **360/768/1440**, sin errores JS u overflow. Captura móvil inspeccionada.
- [x] ADR 0031, guía, README y borrador de privacidad actualizados. ADR 0030
  conservado como decisión histórica; no se modifican sus términos retroactivamente.
- [x] Estado local actual: Google configurado. Se comprobó solo su disponibilidad,
  sin imprimir ID ni secretos. Servidor temporal 5174 de pruebas detenido.
- [ ] Pantalla negra del selector Google real: causa sin confirmar. Se intentó
  observar con control del navegador, pero se detuvo al no poder identificar
  la URL con seguridad. COOP/tema claro son medidas de compatibilidad; las
  pruebas con SDK ficticio no acreditan que el problema real esté resuelto.
- [ ] Nueva revisión manual del responsable con su cuenta real, incluido cierre
  del selector, teclado, móviles y accesibilidad; sin atribuir pruebas simuladas.

Evidencia ignorada: `.local/google-boton-tests.log` y `.local/google-browser/`.
No se introdujeron contraseñas, aceptaron permisos de Google, publicaron recursos
ni subieron los cambios a GitHub durante este ajuste.

## Botones compartidos y recuperación preparada — ADR 0032, 2026-12-04

- [x] Variantes compartidas principal, secundaria/outline, peligro, enlace de
  acción, foco, deshabilitado y áreas táctiles. Corregidas prioridades de hover
  y tema oscuro; retiradas reglas duplicadas de botones del espacio privado.
  Logo, fuentes, navegación y módulos de negocio conservados.
- [x] Campos con mostrar/ocultar contraseña en acceso y restablecimiento, nombres
  accesibles, corrección de validación al editar la primera contraseña y enlace
  para solicitar otro token. Recuperación informa canales realmente configurados.
- [x] SMTP configurable sin proveedor elegido, TLS obligatorio/certificados
  validados y timeouts. Desactivado por defecto. Nodemailer actual 10.6.3 y lockfile;
  npm informó cero vulnerabilidades tras actualizar la dependencia. La primera
  selección de rama antigua reportó una vulnerabilidad y fue reemplazada; no se
  ejecutó audit fix --force ni se ocultó ese resultado.
- [x] Cola cifrada AES-256-GCM, clave independiente fuera de Git, worker solo con
  correo habilitado, bloqueo/lease, tres intentos, enlace estable en reintentos,
  enfriamiento por usuario y fallos guardados como código sin mensajes SMTP.
  La respuesta pública no consulta existencia de cuenta ni revela token/trabajo.
- [x] Reutilizados tokens hash de uso único y una hora; restablecer revoca sesiones
  y enlaces pendientes según comportamiento existente. Sin credenciales en logs.
  No se promete exactamente una entrega ni recepción por aceptación SMTP.
- [x] Migración aditiva `20261204000200-correo-recuperacion.js` aplicada en
  desarrollo y pruebas. Tabla correos_recuperacion, FK, CHECK e índice; 49 tablas
  de dominio. Ninguna base reiniciada, sobrescrita o datos de negocio eliminados.
- [x] Pruebas focalizadas de correo **7/7**: configuración, respuesta genérica,
  cifrado, CSRF, cuenta inexistente/inactiva, token único, cierre de sesiones,
  reintentos/fallo final, concurrencia, cooldown y recuperación de lease agotado.
  Transporte ficticio identificado; no correos reales.
- [x] Regresión PostgreSQL completa **212/212**, sin fallos/omisiones/cancelaciones.
  Frontend **14/14**, compilación final de **142 módulos**.
- [x] Navegador Edge headless: recuperación/restablecimiento y seis variantes de
  controles a **360/768/1440** en claro/oscuro. Contraste hover >=4.5 en muestras,
  foco con Tab/Shift+Tab, área >=44 px, errores y ausencia de overflow comprobados.
  Doce capturas; muestras móviles inspeccionadas. API ficticia de UI identificada.
  La primera comprobación de foco usaba foco programático tras ratón y se ajustó
  a navegación de teclado real; luego se repitió la suite. No certificar WCAG.
- [x] Regresiones de soporte/documentos/inglés/historial/portada y Google con API
  ficticia a tres anchos. Avisos/campanita con Express y PostgreSQL de pruebas:
  circuito de publicación, lectura individual y retiro, sin errores JS detectados.
- [x] Comandos mail:configure y mail:check, guía, ADR nuevo, contrato API, PLAN,
  README, DER y borrador de privacidad actualizados. mail:check confirmó correo
  desactivado; no estableció conexión SMTP ni envió mensajes.
- [ ] Elegir proveedor/remitente, configurar credenciales localmente, verificar
  conexión TLS/autenticación y entrega real/bandeja de entrada. El responsable
  confirmó que no tiene servicio; no se eligió Gmail u otro por suposición.
- [ ] Revisión manual de todas las pantallas y controles, lector de pantalla,
  tacto y navegadores adicionales. Las muestras no acreditan revisión integral.
- [ ] Observabilidad/capacidad y recuperación productivas de la cola, políticas
  y conservación aprobadas. No se implementa purga de datos de negocio ni despliegue.
- [ ] Pantalla negra del selector Google real continúa pendiente de diagnóstico;
  las pruebas de botones y recuperación no la dan por resuelta.

Artefactos ignorados: `.local/recuperacion-correo-tests.log`,
`.local/controles-recuperacion-regresion.log`, `.local/recuperacion-controles-browser.log`,
`.local/recovery-controls-browser/`, `.local/controles-*-browser.log` y
`.local/controles-build-final.log`. No se hizo commit/push en esta entrega.
Servidor Vite temporal de pruebas 5174 detenido al terminar. No se detuvieron
servidores del responsable ni se modificó la configuración real de correo.

## Recuperación — validación reportada por el responsable, 2026-12-04

- [x] El responsable eligió Gmail para las pruebas, configuró una contraseña de
  aplicación localmente y compartió el resultado de mail:check: conexión TLS y
  autenticación SMTP verificadas. Evidencia reportada, no ejecución del agente.
- [x] Después de indicar que el registro duplicado debía continuar por recuperación,
  el responsable confirmó «SI SI FUNCIONA». Se registra como validación manual
  general del flujo de recuperación, no como prueba automatizada.
- [ ] Confirmación manual específica de enlace usado/vencido, contraseña anterior
  rechazada y sesiones anteriores cerradas; el reporte general no se extiende
  a estas comprobaciones. La evidencia automatizada anterior se conserva aparte.

No se recibieron ni registraron contraseñas, enlaces de recuperación o claves.
Gmail se seleccionó para pruebas; proveedor/remitente y operación productivos
continúan sujetos a revisión. No se hizo commit/push en esta actualización.
# Actualización 2026-12-10 — ampliación visual y anonimización de cuenta

- [x] Ampliar el ancho de los contenedores principales para aprovechar el espacio lateral, manteniendo los puntos de quiebre responsive (`section` 1480 px, espacio privado 1600 px y materiales 1480 px).
- [x] Añadir cierre de cuenta con doble confirmación en Privacidad y derechos: segundo paso explícito, texto `ELIMINAR MI CUENTA` y contraseña actual.
- [x] Implementar anonimización transaccional en backend: se ocultan nombre y correo, se invalida la contraseña, se revocan sesiones, tokens y vínculo Google, y se conserva la fila para mantener referencias de negocio y auditoría.
- [x] Proteger al último administrador empresarial: la operación se rechaza hasta designar un reemplazo activo.
- [x] Añadir migración PostgreSQL `20261210000500-anonimizar-cuentas.js` para registrar `usuarios.anonimizado_en`.
- [x] Verificación ejecutada: `node --check` para rutas/servicio de derechos y `npm run build` de frontend (Vite completado correctamente).
- [ ] Validación manual pendiente en desarrollo y producción: recorrido de doble confirmación, bloqueo del último administrador, revocación de sesión y comprobación de que ofertas/acuerdos/auditoría permanecen sin datos personales visibles.

## Validación manual reportada — anonimización en producción

- [x] El responsable reportó haber probado en producción el recorrido de doble confirmación, cierre de sesión y conservación de registros empresariales.
- [x] El responsable reportó haber comprobado el bloqueo del último administrador activo.
- [ ] La comprobación automatizada remota de RLS, permisos e inventario completo no los acreditó; queda como evidencia manual reportada por el responsable.

- [x] El responsable reportó la revisión manual de RLS/permisos en Supabase y confirmó Render `Live` y Vercel `Ready` para el commit `55b2e42`; no es una prueba automatizada observada por el agente.

## Verificación de cuenta de servicio Drive — 2026-12-11

- [x] Comprobación local sin mostrar secretos: `backend/.env` contiene la ruta
  configurada y el archivo privado de la cuenta de servicio existe bajo
  `.local/secrets/`, excluido por `.gitignore`.
- [x] Autenticación real de solo lectura con Google completada: se emitió un
  token de acceso sin imprimirlo. La carpeta global guardada en PostgreSQL local
  respondió y Drive devolvió un archivo compatible; no se descargó ni mostró su
  nombre o contenido.
- [x] PostgreSQL local contiene el registro de carpeta/archivo de Drive. La
  consulta agregada observó un archivo `importado` y un documento sin aprobar;
  no se modificó la base durante estas comprobaciones.
- [x] Se sustituyeron pruebas obsoletas del OAuth de usuario por pruebas de la
  cuenta de servicio, permisos simulados de lectura, paginación, límites y tipos
  de archivo: `node --test tests/drive.test.js`, 3/3 aprobadas.
- [x] La prueba detectó que los tipos no permitidos se descargaban antes de su
  rechazo; ahora se validan antes de solicitar el contenido.
- [x] El responsable reportó sincronización manual en la interfaz con la cuenta
  real: 0 nuevos, 1 modificado, 0 eliminados y 0 sin cambios. Drive detectó una
  versión distinta; esta evidencia no acredita todavía aprobación ni cita Nori.
- [x] El responsable reportó que importó la versión modificada como borrador,
  la revisó y aprobó. En Nori obtuvo la respuesta esperada y la cita
  `Prueba de Nori · v1.2 · Página 1`. Validación manual reportada; no es prueba
  automatizada ni cubre documentos privados de empresa.
- [ ] Probar cambios y retiros posteriores con un archivo ficticio separado, y
  el aislamiento con carpetas/documentos privados distintos para dos empresas.
  El intento del agente de comparar inventarios se detuvo por demora y no se
  marca como verificado.
- [x] El responsable probó manualmente el ámbito privado de Arena: sincronizó
  un archivo nuevo, lo aprobó y Nori recuperó `NORI-A-731` con cita a
  `CODIGO · v1.0 · Página 1`. El aislamiento cruzado se validó luego con Sol&Mar.
- [x] El responsable probó manualmente el ámbito privado de Sol&Mar: sincronizó
  su carpeta separada, aprobó `CODIGO SOLYMAR · v1.0` y Nori recuperó
  `NORI-SOLYMAR-508` citando el archivo privado de Sol&Mar. Después, desde Arena
  preguntó por ese código y Nori no lo reveló ni mostró cita privada de Sol&Mar.
  Validación manual reportada, no automatizada; el responsable reportó después
  también la consulta cruzada de Sol&Mar hacia Arena.
- [x] Con la cuenta de servicio, se verificó cita tras aprobar el borrador,
  detección de cambios y retiro/eliminación con invalidación de citas, además
  del aislamiento entre Arena y Sol&Mar. Evidencia manual reportada en las
  secciones siguientes, complementada por la prueba integrada local.
- [x] Añadida prueba integrada de rutas de sincronización y aislamiento entre
  dos ámbitos empresariales; `node --test tests/drive-sync.test.js`, 1/1 aprobada
  en `nuevo_origen_test`. No acredita la calidad general de Nori.
- [x] El responsable reportó que la versión modificada se guardó como borrador;
  la pantalla mostró confirmación y además `setAttempt is not defined`. Se
  corrigió la recarga de Documentos usando el actualizador `retry` y se añadió
  la traducción inglesa del estado «Leyendo Drive…».
- [x] Regresión frontend posterior: 16/16 pruebas y `npm run build` exitosos
  (153 módulos transformados). No equivale a recargar la pantalla con la sesión
  real ni a aprobar el borrador.
- [x] El responsable reportó recarga, revisión/aprobación de la versión nueva y
  cita correcta de Nori en `v1.2`. El aislamiento se registra a continuación.

## Verificacion automatizada RAG Drive - 2026-12-11

- [x] `node --test tests/drive-sync.test.js` contra PostgreSQL local exclusivo
  `nuevo_origen_test`: 1/1 aprobada.
- [x] Prueba con servicio Drive simulado y dos empresas ficticias: aislamiento
  del listado y acceso denegado a documentos ajenos; invalida fragmentos al
  cambiar o retirar archivos y cuando se revoca acceso a una carpeta.
- [x] Identificadores unicos por ejecucion evitan colisiones con datos de prueba
  previos. El limite de sincronizacion es configurable para pruebas; la
  configuracion normal conserva 5 solicitudes por ventana.
- [x] No se cambiaron permisos reales ni se vació la papelera. El único recurso
  movido fue el documento ficticio `DIFF`, que se envió a la papelera para la
  prueba autorizada. La revocación real de permisos no se ejecutó.
- [ ] La prueba no evalua calidad de Groq y no sustituye las citas manuales ya
  reportadas.

## RAG Drive - cambio de version real reportado por el responsable (2026-12-11)

- [x] El responsable creo un Google Doc ficticio global y reporto su sincronizacion e importacion como borrador. Lo aprobo para todas las funciones; al probarlo, Nori respondio con los datos unicos y cito `DIFF · v1.0`.
- [x] El responsable cambio el contenido ficticio del mismo archivo y sincronizo: reporto 0 nuevos, 3 modificados, 0 eliminados. La consulta por el codigo anterior no encontro informacion confirmada ni mostro cita.
- [x] La inspeccion de PostgreSQL local confirmo `DIFF · v1.0` retirado y sin fragmentos; `DIFF · v1.1` vigente, aprobado y con un fragmento que contiene los valores nuevos.
- [x] Tras aprobar la nueva version, el responsable reporto respuesta correcta `18 °C` y `CEDRO-882`, con cita a `DIFF · v1.1`. La consulta que especificaba v2.0 no respondio porque la version registrada realmente es v1.1.
- [x] El responsable movio el archivo ficticio `DIFF` a la papelera y reporto
  una sincronizacion con 1 eliminado. PostgreSQL local confirmo que `DIFF`
  v1.0 y v1.1 quedaron retirados y sin fragmentos; en un chat nuevo Nori no
  encontro el codigo anterior ni mostro una cita. Validacion manual reportada
  y complementada con inspeccion local; no es una prueba automatizada de Drive.

## RAG Drive - aislamiento manual entre empresas (2026-12-11)

- [x] El responsable reportó sincronización, aprobación y cita desde Arena
  (`NORI-A-731`) y desde Sol&Mar (`NORI-SOLYMAR-508`), cada una con su propio
  documento privado.
- [x] Prueba cruzada en ambos sentidos: Arena preguntó por el código de Sol&Mar
  y Sol&Mar por el de Arena. Nori no reveló el código ajeno ni mostró su cita.
  Es evidencia manual reportada por el responsable; no es prueba automatizada.
- [x] Retiro de un archivo ficticio desde Drive, detección en sincronización,
  eliminación de fragmentos y ausencia de cita de Nori; evidencia manual
  detallada en «RAG Drive - cambio de version real».
- [x] Cobertura automatizada para sincronización, cambios, retiros, revocación
  simulada de acceso y autorización entre empresas: `tests/drive-sync.test.js`,
  1/1 aprobada en la base local exclusiva. No evalúa la calidad general de Nori.

## Documentos globales modificados pendientes de reindexacion (2026-12-11)

- [x] Inspeccion de solo lectura en Drive identifico dos archivos globales
  modificados: `RAG-PRUEBA-CAMBIO` y `Prueba de Nori`; ambos contienen material
  ficticio de prueba. No se editaron ni se aprobaron desde esta inspeccion.
- [ ] **Pospuesto por instrucción del responsable:** no reimportar ni aprobar
  documentos ficticios. Se incorporará el corpus definitivo al cerrar la etapa
  de RAG. La sincronización retiró las versiones anteriores del índice; no se
  afirma que esos archivos estén disponibles actualmente para Nori.

## Liberacion a produccion autorizada — ADR 0040, 2026-12-11

- [x] El responsable autorizo desplegar los cambios actuales a Supabase,
  Render y Vercel. La autorizacion no copia documentos locales ni habilita Drive
  sin su archivo secreto y asignaciones de carpetas productivas.
- [x] Verificacion remota de solo lectura: TLS, rol runtime y bucket privado
  verificados. Se aplicaron las cuatro migraciones Drive y una quinta para
  activar RLS en `cantones`, `provincias` y `eventos_automatizacion`, que el
  primer chequeo habia señalado. El segundo `production:check --connect`
  verifico esquema completo, RLS, permisos, TLS y bucket privado.
- [x] Backend `npm test`: 116 aprobadas, 18 omitidas por requerir SQL/servicios
  externos, 0 fallidas. Frontend `npm test`: 16 aprobadas. `npm run build`
  produjo 153 modulos. `tests/drive-sync.test.js` con la migracion RLS nueva:
  1/1 aprobada en `nuevo_origen_test`.
- [x] Revisión de secretos: sin credenciales en codigo/documentacion; las
  coincidencias estan limitadas a fixtures ficticios. `.env`, `.env.production`
  y `.local/postgres-local.json` estan ignorados por Git.
- [x] Publicar en `main` los commits `8fec955` y `e1111c0`, sin force push.
- [x] Supabase recibió cinco migraciones aditivas; no se borraron datos.
- [x] Después del push, Render `/api/health/ready` devolvió `ready` y
  `database: up`; Vercel respondió HTTP 200. No se consultó el panel para
  confirmar el SHA exacto del despliegue.
- [x] El responsable reportó que cargó el JSON como archivo secreto en Render,
  configuró su ruta, verificó y asignó la carpeta global; después reportó una
  sincronización de dos archivos. Se retiró uno de prueba en una sincronización
  posterior. Evidencia manual reportada; no es comprobación autónoma del panel.
- [ ] Asignar y validar carpetas empresariales productivas con contenido
  autorizado cuando se retome la etapa RAG. Los documentos usados hasta ahora
  fueron pruebas ficticias y no se deben presentar como corpus final.

## Verificación local de n8n — 2026-12-11

- [x] Importar y publicar copias aisladas de `bienvenida.json`,
  `inicio_sesion.json` e `invitacion_aceptada.json` con n8n 2.50.8.
- [x] Ejecutar los tres webhooks locales. Cada uno respondió HTTP 200 y su
  evento ficticio llegó al receptor de prueba en `127.0.0.1:3101`.
- [x] Mantener esta ejecución separada del backend de la aplicación y de Gmail;
  no se enviaron correos ni se procesaron eventos de PostgreSQL.
- [x] Durante el inicio, n8n registró que su consulta al registro MCP externo
  fue bloqueada por la red local (`EACCES`); la consulta no se estableció. Los
  webhooks del ensayo no dependen de ese registro externo.
- [x] Detener las instancias locales temporales al terminar. La base n8n
  habitual y los procesos del frontend/backend del responsable no se alteraron.
- [ ] Integrar la cola SQL real con n8n y verificar firma, reintentos,
  idempotencia, estados de entrega y correo de prueba controlado.
  `npm run workflows:pending` lista IDs/tipos sin destinatarios;
  `npm run workflows:worker -- --event-id=<ID>` procesa solo un evento elegido.
  La configuración local permite correo real; no procesar los 18 pendientes.
- [ ] Decidir y verificar alojamiento/secrets para n8n productivo; no está
  desplegado. Alinear los tres flujos elegidos con los tres procesos que exige
  el anteproyecto antes de cerrar la conformidad académica.

## Entrega dirigida de correo n8n — 2026-12-12

- [x] El responsable reportó los tres workflows publicados en su instancia
  local de n8n.
- [x] `npm run mail:check` verificó la autorización Gmail API sin enviar correo.
- [x] `npm run workflows:worker -- --event-id=19` procesó únicamente el evento
  de bienvenida indicado; la consulta PostgreSQL mostró `enviado`, un intento
  y `ultimo_error` nulo. El backend recibió aceptación de Gmail API.
- [x] El responsable confirmó manualmente la recepción del correo de bienvenida.
- [x] Probar inicio de sesión con un evento nuevo (`20`) y aceptar invitación
  con un evento nuevo (`22`); el responsable confirmó manualmente la recepción
  de ambos correos. No procesar la cola en lote.
- [x] El responsable confirmó manualmente que, tras reiniciar backend y generar
  eventos nuevos desde la página, los correos llegan sin ejecutar el worker
  manual. Despachador automático limita el procesamiento a IDs posteriores al
  máximo que existía al iniciar.
- [x] El responsable confirmó visualmente que las ejecuciones automáticas
  aparecen en **Executions** de n8n. Queda cerrada la verificación local de
  disparo desde la página, ejecución en n8n y llegada del correo.
- [ ] Decidir el manejo de eventos antiguos. Después de las pruebas quedan
  pendientes los eventos 1–18 y un evento de inicio de sesión (`21`); no
  procesarlos ni eliminarlos por suposición.

## Corrección de clasificación de memoria conversacional — 2026-12-13

- [x] El responsable reportó que «¿Qué te pregunté justo antes?» repitió la
  respuesta anterior de comparación en vez de recuperar el turno previo.
- [x] Ampliada la clasificación de AG-01 para preguntas sobre lo hablado,
  dicho o preguntado anteriormente; se actualizó la versión del prompt/ruta.
- [x] La pregunta «¿Qué te pregunté justo antes?» devuelve directamente la
  última pregunta completada del mismo chat; no depende de la memoria generativa
  del proveedor.
- [x] Verificación directa del clasificador para «¿Qué te pregunté justo
  antes?», «¿Qué hablamos antes?» y «¿Qué me preguntaste antes?»: las tres
  seleccionan AG-01.
- [x] Añadidas pruebas unitarias de clasificación para memoria, revisión de
  materiales, caracterización y comparación.
- [x] La frase «revisar los datos de mi oferta» ya no se confunde con la revisión
  de un borrador/publicación de AG-08; se mantiene en AG-02 y lista ofertas
  propias. Pruebas de distinción AG-02/AG-08 añadidas.
- [x] Para consultas de revisión de ficha, AG-02 ahora puede devolver un resumen
  determinista limitado a campos de la oferta autorizada, con cita de esa oferta.
- [x] «¿Para qué sirve la sección Materiales?» responde con orientación breve
  desde AG-01 y no abre selección de ofertas ni depende de documentos RAG.
- [ ] Repetir manualmente ambos recorridos tras publicar; el mensaje de error
  general anterior no permite identificar la causa interna exacta.
- [x] `node --test tests/technical-claims.test.js`: 4/4 aprobadas.
- [ ] `tests/nori.test.js` se omitió porque requiere `RUN_SQL_TESTS=1` y su
  base aislada; falta ejecutar la prueba conversacional integrada y repetir
  manualmente tras desplegar.
- [ ] No se desplegó este cambio. La página pública seguirá con la versión
  anterior hasta la publicación autorizada.

### Pruebas adicionales de Nori en Vercel — 2026-12-13

- [x] AG-06: solicitud #2 fue localizada y su estado persistido «enviada» fue
  citado con enlace. Se retiraron de la nueva respuesta sugerencias especulativas
  sobre un especialista o tareas que no constan en la base.
- [x] AG-08: se detectó mensaje genérico al pedir revisar una oferta ya publicada.
  El backend local ahora explica que el revisor solo acepta borradores y que la
  oferta ya está visible; no cambia estados ni modifica la ficha.
- [x] AG-01: consulta sobre categorías y funcionamiento falló en Vercel. Se agregó
  orientación determinista basada en el recorrido del proyecto, sin inventar el
  catálogo vigente.
- [x] AG-02: se extendió el resumen factual de una ficha autorizada a solicitudes
  de caracterización/clasificación, evitando recomendaciones técnicas sin fuente.
- [x] AG-05: consulta a documentos privados sin archivos aprobados se abstuvo como
  corresponde. AG-11 dirigió correctamente a Soporte.
- [x] `node --test tests/agent-routing.test.js`: 8/8 aprobadas.
- [x] `npm test`: 128 aprobadas, 18 omitidas porque requieren PostgreSQL de
  pruebas, 0 fallidas.
- [ ] Repetir en producción después de desplegar las correcciones; no se publicó
  durante esta revisión.
- [ ] AG-09 requiere una cuenta de administración de plataforma para probarse;
  esta sesión fue con una cuenta empresarial y no se intentó elevar permisos.

## Evaluacion manual de Nori — 2026-12-13

- En Vercel, la pregunta «¿Para qué sirve la sección Materiales?» devolvió una explicación correcta del módulo.
- La revisión de la oferta propia «Plastico 4K» mostró categoría, composición declarada, cantidad, modalidad, precio, ubicación y enlace a la oferta; aclaró que son declaraciones, no certificación técnica.
- Falló «¿Qué me acabás de preguntar?» después de una respuesta de AG-02: la frase no se clasificaba como memoria y heredaba el agente anterior. Se corrigió localmente la clasificación y se añadieron pruebas; `node --test tests/agent-routing.test.js` pasó 5/5.
- Esta corrección aún no está desplegada. Repetir la pregunta de memoria tras publicar. Evaluación integral de agentes sigue pendiente.

- Durante la prueba manual de AG-10 en Vercel, se encontró que Groq redactó los pesos al revés (60/40) y añadió afirmaciones de seguridad que el resultado no había calculado. Se reemplazó localmente la redacción final por una explicación derivada del resultado determinista, con limitaciones para el panel de opciones y sin puntuación cuando faltan propiedades. La respuesta incluye el precio declarado solo como dato, fuera del puntaje. `node --test tests/ag10-reply.test.js tests/agent-routing.test.js`: 7/7. Regresión backend completa: 125 aprobadas, 18 omitidas por requerir PostgreSQL, 0 fallidas. No está desplegado; el recorrido manual de AG-10 debe repetirse tras publicar.

### Revalidación de Nori en producción — 2026-12-13

- [x] Commit `bff1af2` desplegado: orientación general respondió correctamente.
- [x] AG-02: ficha propia resumida y enlazada; la respuesta enumera que no hay propiedades adicionales registradas.
- [x] Memoria inmediata: recordó la pregunta anterior después de la respuesta de AG-08.
- [x] AG-06: solicitud #2 «enviada», sin plazo ni acción inventados.
- [x] AG-08: explicó que Plastico 4K ya estaba publicada y que ese revisor trabaja con borradores.
- [x] AG-10: respuesta y tarjeta muestran el cálculo 40 puntos por coincidencia más 60 por cantidad; total orientativo 100% en la oferta de prueba.
- [x] Pruebas focalizadas después de esas dos correcciones: 11 aprobadas, 0 fallidas.
- [x] Render muestra el commit `bff1af2` como Live y Vercel reportó el despliegue exitoso.
- [x] AG-11: la consulta de ayuda orientó a crear un caso en Soporte.
- [x] AG-05: sin documentos privados aprobados, Nori informó que no había evidencia disponible.
- [x] AG-09 probado en producción con la cuenta de administración de plataforma: informó 6 empresas activas, 10 usuarios activos, 4 ofertas publicadas, 2 solicitudes y 2 casos de soporte abiertos. Una consulta adicional devolvió 10 usuarios activos; las cifras coinciden y ambas respuestas citaron el resumen de plataforma.
- [x] Se preguntó por los límites de acceso a documentos privados. Sin documentos aprobados para responder, Nori se abstuvo y no reveló contenido privado. Pendiente mejorar/verificar una respuesta explicativa sobre la regla de acceso con documentación global aprobada.

## Evaluación manual adicional de Nori — 2026-12-14

- En Vercel, desde Sol&Mar S.A., se crearon cuatro ofertas ficticias y dos necesidades ficticias. Todas se guardaron como borrador; no se publicaron ni activaron, y no se marcó ninguna declaración de seguridad.
- Las ofertas de prueba son: intercambio de cartón (ID 5), donación de textiles (ID 6), venta de plástico en CRC (ID 7) y venta de metal en USD (ID 8). Las necesidades son cartón para embalaje (ID 3) y plástico rígido para prototipo (ID 4). La ubicación y los datos descriptivos son ficticios y están marcados como prueba académica.
- En producción, la orientación de Nori sobre la sección Materiales inventó fichas técnicas, compatibilidad y recomendaciones; la orientación para registrar cartón pidió certificaciones y datos personales de contacto no necesarios. Ambas fallaron por afirmaciones no fundamentadas y exceso de datos solicitados.
- La pregunta sobre plástico desconocido para envases alimentarios se desvió al selector de ofertas y no entregó una abstención de seguridad. La corrección local devuelve una abstención sin recomendar uso ni inventar pruebas; la variante exacta del caso quedó cubierta por prueba.
- Se ampliaron las pruebas locales de orientación general, ingreso de materiales y abstención de seguridad. `node --test tests/agent-routing.test.js tests/orchestrator.test.js`: 65/65 aprobadas. La comprobación encontró y corrigió una variante con texto adicional en la pregunta general.
- Estas correcciones locales todavía no están desplegadas, por lo que las observaciones de Vercel corresponden al código publicado. La matriz académica de 40 casos sigue incompleta y no se declara aprobada por estas pruebas enfocadas.

## Ajuste visual de módulos empresariales — 2026-12-14

- [x] Quitados del perfil los accesos repetidos a ofertas, necesidades, estadísticas y catálogo; la navegación queda en el menú lateral.
- [x] Reordenado el menú privado: estadísticas primero cuando el permiso aplica y perfil/cuenta al final.
- [x] Ampliado el espacio de trabajo y distribuido en columnas el perfil, los datos empresariales y varios formularios/listados; se añadieron ajustes de móvil y modo oscuro.
- [x] Unificado el estilo de enlaces de retorno y accesos a políticas; mejoradas las tarjetas y la estructura de mensajes, soporte, documentos, equipo, solicitudes y derechos.
- [x] Mejoradas las estadísticas con comparaciones por estado, volumen, actividad mensual y operaciones persistidas; los indicadores explican las etapas actuales sin presentarlas como historial.
- [x] Corregido el apilado móvil de Soporte y Privacidad y derechos; ajustado el contraste de las gráficas en tema oscuro y el formato numérico al idioma activo.
- [x] `frontend/npm run build`: compilación de Vite completada correctamente.
- [ ] Revisión visual manual pendiente en sesiones reales, modo oscuro y anchos de 360, 768 y 1440 px; esta compilación no demuestra que todos los recorridos visuales estén correctos.

## Ajustes de interfaz y seguridad visual — 2026-12-14

- [x] La vista de Auditoría tolera registros parciales, omite el detalle estructurado interno y muestra datos legibles.
- [x] El perfil agrupa el estado de sesión, pliega la configuración de acceso y las aceptaciones; se ordenaron Notificaciones y Accesibilidad.
- [x] Se retiraron de los textos visibles menciones a base de datos, API, servidor y proveedor de IA; los avisos legales de terceros se conservan en las políticas.
- [x] `frontend/npm run build`: compilación correcta.
- [ ] Falta confirmar estas vistas manualmente en navegador y en producción; no se han desplegado estos ajustes.

## Quitar productos ilustrativos de la portada — 2026-12-14

- Se retiraron las seis tarjetas con materiales y empresas ficticias de la portada.
- La sección conserva un acceso al catálogo real y aclara que allí están las ofertas vigentes.
- No se modificaron registros de empresas, ofertas ni datos de Supabase.
- Pendiente revisar visualmente la portada desplegada.

## Pulido visual de portada y estadisticas — 2026-12-14

- Las tarjetas de ofertas reales ahora mantienen imagen, datos y accion alineados; los estados de carga, error y catalogo vacio tienen presentacion propia.
- Se unifico el tratamiento de enlaces para volver al espacio y al catalogo, con foco de teclado y tema oscuro.
- La actividad mensual usa nombres cortos de mes y cifras legibles; en pantallas estrechas se organiza en tres columnas.
- `frontend/npm run build`: compilacion correcta. `git diff --check`: sin errores de espacios.
- Pendiente comprobar visualmente en navegador a 360, 768 y 1440 px, en modo claro/oscuro y con teclado. No se afirma una revision manual de navegador.

## Diálogo de accesibilidad — corrección 2026-12-14

- [x] Al abrir, el panel vuelve al inicio para mantener visibles el título y el botón de cierre.
- [x] El encabezado permanece visible al desplazar el contenido; se puede cerrar con el botón, Escape o clic en el fondo.
- [x] Se evita que el CSS muestre el diálogo cerrado como un panel persistente: la cuadrícula se aplica solo mientras está abierto.
- [x] `frontend/npm run build`: compilación correcta.
- [ ] Confirmar manualmente el cierre en navegador móvil y escritorio después del despliegue.

## Mejora visual del panel de estadisticas - 2026-12-15

- Se agrego una grafica lineal mensual con valores exactos para ofertas y empresas activas/necesidades, junto con columnas agrupadas para alternar la lectura visual.
- Los graficos de estados muestran conteos y porcentajes dentro de cada grupo.
- Se agrego una dona para la proporcion de entregas con aprovechamiento confirmado por ambas empresas; muestra un estado vacio si aun no hay entregas.
- El panel conserva cifras agregadas de PostgreSQL y aclara que no representan masa, pagos ni historial de eventos.
- [x] `frontend/npm run build`: compilacion de Vite correcta.
- [x] Revisión manual de Estadísticas en producción con sesión empresarial; se verificaron cifras persistidas, gráficas, tema claro y oscuro. Se corrigió la capitalización de los meses.
- [x] Revision visual de Estadisticas en produccion: escritorio, modo oscuro y ancho movil reducido. Se corrigio el desbordamiento horizontal de la cabecera haciendo que el logo use el espacio disponible; validado a 200% de zoom sin barra horizontal.
- [x] El arreglo responsive se compilo con Vite y se publico en el commit `eda1623`; Vercel entrega el CSS actualizado. No hubo cambios de backend ni de base de datos.
- [ ] Revisar el espacio administrativo con una sesión de administrador de plataforma; la sesión abierta corresponde a Sol&Mar S.A.

## Nori global privacy citation visibility — 2026-12-15

- [x] Nori history now revalidates `politica:<id>` against the currently published global privacy policy. This lets the account owner view the cited answer without exposing withdrawn policies or company-private documents.
- [x] Focused tests cover a current policy, a withdrawn policy, and unrelated routes.
- [ ] Repeat the question in production after deployment and confirm the answer and citation display in chat history.

## Diseño del espacio de administración — 2026-12-15

- Se unificó el ancho, jerarquía tipográfica, espaciado y superficies de las vistas administrativas con el espacio empresarial.
- La administración de plataforma, catálogos, avisos, revisión de casos y supervisión de Nori usan paneles y formularios adaptables; los formularios largos se distribuyen en columnas cuando hay espacio y vuelven a una columna en móvil.
- La navegación mantiene estadísticas al inicio y cuenta/perfil al final; modo oscuro usa las superficies y colores del tema existente.
- `frontend/npm run build`: compilación correcta. Pendiente revisar las vistas en navegador en escritorio y móvil.
