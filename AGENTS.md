# AGENTS.md — Nuevo Origen

## 1. Propósito

Estas instrucciones gobiernan el trabajo de los agentes de programación
en este repositorio.

Nuevo Origen es una plataforma B2B para conectar empresas que generan
materiales sobrantes aprovechables con empresas que pueden utilizarlos.

El sistema debe permitir registrar ofertas y necesidades, explicar
compatibilidades, gestionar solicitudes, formalizar acuerdos y registrar
entregas y aprovechamiento verificable.

No reducir el proyecto a un catálogo ni convertirlo en una tienda
convencional de productos nuevos.

## 2. Fuentes de referencia

Consultar antes de implementar:

1. Instrucciones actuales del responsable del proyecto.
2. Anteproyecto vigente en docs/referencias/.
3. Libro de marca vigente en docs/referencias/.
4. ADR aceptados en docs/adr/.
5. Documentación de gobernanza y políticas.
6. PLAN.md y TASKS.md.
7. Prototipo de Google AI Studio como referencia visual concreta y de recorridos
   para las pantallas solicitadas, según ADR 0006.

El anteproyecto define el alcance funcional.
El libro de marca define la identidad visual.
El manual v1.0 entregado es la referencia visual vigente; las menciones del
anteproyecto a logo y tipografías pendientes están desactualizadas (ADR 0005).
Construcción técnica desde cero con el prototipo de AI Studio como referencia visual; sin reutilización de su código.
Se permite inspeccionar sus archivos y reutilizar PNG/JPG suministrados como
recursos visuales, sin copiar componentes, estilos o lógica.
No trasladar, reutilizar ni adaptar su código, configuración o dependencias.
Su ausencia no bloquea la base técnica, pero sí una comparación visual fiel.

Si estas fuentes presentan una contradicción material:
- Documentarla.
- No resolverla inventando requisitos.
- Consultar al responsable cuando bloquee la implementación.

## 3. Estado inicial y enfoque de construcción

Frontend y backend se desarrollarán desde cero, por instrucción del
responsable del proyecto del 2026-11-24. No hay implementación de la
aplicación en la inspección inicial; consultar TASKS.md para el estado actualizado.

La documentación previa describe un prototipo React con TypeScript y Vite.
En la inspección inicial no se encontró su código. Ahora está disponible en
docs/referencias/prototipo-ai-studio/ para inspección de diseño, sin reutilizarlo.

Incluye pantallas para:
- Catálogo y perfiles empresariales.
- Registro y acceso.
- Ofertas y necesidades.
- Solicitudes y acuerdos.
- Entregas y discrepancias.
- Paneles por rol.
- Centro de IA.
- Administración y gobernanza.

Sus datos provienen de mockData y estado en memoria.
El acceso es simulado.
Las respuestas de IA son predefinidas.
Drive, RAG y algunas exportaciones son simulaciones.

No declarar estas funciones como implementadas en el sistema real.
No usar los usuarios de demostración como mecanismo de autenticación.

## 4. Tecnologías

Arquitectura objetivo:
- Frontend: React, Vite, JavaScript/JSX y React Router.
- Backend: Node.js y Express.
- Base de datos: PostgreSQL local aislado; único motor autorizado por ADR 0022.
  Supabase es la base productiva desplegada; consultar ADR 0040 y TASKS.md para
  el estado de migraciones/RLS de cada entrega, sin asumir que está al día.
- ORM: Sequelize.
- Migraciones y seeders reproducibles.
- IA: integración desde backend, con proveedor y modelo configurables.
- Automatizaciones: n8n según el anteproyecto.

JavaScript/JSX es una decisión indicada por el responsable del proyecto,
registrada en docs/adr/0004-construccion-desde-cero-javascript.md.
El backend utiliza JavaScript. No hay conversión ni migración del prototipo.
ADR 0005 autoriza la base técnica local sin proveedores externos ni publicación.
ADR 0007 amplía esa base a identidad, empresas y acceso locales. El inicio se
acepta como base provisional, sin cerrar los ajustes visuales ni las pruebas
responsive pendientes. No rediseñarlo durante la etapa de identidad.
Antes de cada integración se cerrarán proveedor/modelo aplicable, tratamiento
de datos y configuración. El alojamiento productivo se definirá antes del
despliegue; desarrollo y pruebas tendrán entornos separados. Las consignas
académicas originales se localizaron en Downloads el 2026-11-26: permiten
PostgreSQL (página física 6 del Proyecto Final). Ver ADR 0010 y trazabilidad local;
no trasladar el miniproyecto de admisiones del taller CRM al dominio B2B.

No elegir un proveedor de IA por el hecho de que el prototipo venga
de Google AI Studio.

## 5. Estructura objetivo

frontend/
  public/
  src/
    components/
    pages/
    routes/
    services/
    assets/
    styles/
    App.jsx
    main.jsx
  index.html
  package.json
  .env.example

backend/
  src/
    config/
    models/
    controllers/
    routes/
    middlewares/
    services/
      agents/
    schemas/
    prompts/
    app.js
    server.js
  migrations/
  seeders/
  tests/
  package.json
  .env.example

docs/
  referencias/
  adr/
  gobernanza/
  politicas/
  agentes/
  api/

workflows/

Usar .jsx para componentes React y .js para módulos JavaScript.

La secuencia components → pages → routes → App → main → index
expresa integración, no carpetas anidadas.

app.js configura Express.
server.js inicia el servidor.
Los controladores coordinan peticiones.
Los servicios contienen reglas de negocio e integraciones.
Los modelos representan persistencia.
Los middlewares verifican sesión, autorización y errores.

## 6. Método de trabajo

Antes de modificar:
1. Inspeccionar el repositorio y su estado.
2. Leer los documentos aplicables.
3. Identificar la tarea y sus criterios de aceptación.
4. Revisar componentes y lógica propios ya implementados, si existen;
   nunca reutilizar código del prototipo de AI Studio.
5. Detectar decisiones pendientes que realmente bloqueen la tarea.

Durante la implementación:
- Trabajar por etapas pequeñas y verificables.
- Conectar frontend → API → PostgreSQL.
- Construir cada módulo desde cero con API y persistencia cuando corresponda.
- Limitar mocks a pruebas aisladas o demostraciones explícitamente identificadas.
- Mantener claramente identificado cualquier modo de demostración.
- No ampliar el alcance sin justificación.
- No reemplazar archivos del usuario sin revisar su contenido.

Al terminar una tarea:
- Ejecutar las verificaciones apropiadas.
- Registrar lo implementado y lo pendiente.
- Actualizar TASKS.md y documentación afectada.
- Indicar exactamente qué se probó.
- No afirmar que una prueba pasó si no se ejecutó.
- No marcar como terminadas tareas parcialmente implementadas.

## 7. Reglas funcionales

- Respetar los seis roles registrados y el visitante del anteproyecto.
- Permitir combinación de funciones empresariales según su matriz.
- No imponer cuentas separadas para cada función.
- El administrador empresarial no puede asignar roles globales.
- La salida del último administrador activo requiere reemplazo.
- La baja de un miembro no elimina la empresa.
- Respetar estados y transiciones de ofertas, solicitudes y acuerdos.
- Evitar reservas o entregas superiores a cantidades disponibles.
- No sumar cantidades de unidades incompatibles.
- Separar pesos medidos de pesos estimados.
- No inventar equivalencias ambientales ni emisiones evitadas.
- Las operaciones relacionadas deben mantener consistencia transaccional.
- Las cifras de los paneles deben derivarse de datos persistidos.

## 8. Autenticación y autorización

- Implementar autenticación real en backend.
- Guardar únicamente hashes seguros de contraseñas.
- Verificar rol, permiso, empresa y recurso en cada operación privada.
- No confiar en IDs, roles o empresa enviados por el frontend.
- Ocultar un botón no constituye autorización.
- Aplicar mínimo privilegio.
- Probar accesos permitidos y denegados.
- No entregar documentos privados por URLs públicas permanentes.
- Revocar sesiones según las operaciones de seguridad y baja.

## 9. Datos y secretos

- No incluir claves, contraseñas, tokens ni credenciales en Git.
- No colocar secretos en variables VITE_* ni código del navegador.
- Mantener .env.example con nombres y valores ficticios.
- Usar datos ficticios en seeders y pruebas.
- No copiar información personal de producción a desarrollo.
- Depurar logs y mensajes de error.
- No usar localStorage como sustituto de PostgreSQL. Solo preferencias visuales,
  nunca credenciales o tokens, pueden conservarse en el navegador.
- Aplicar validación del lado del servidor.
- Consultas y filtros deben evitar inyección y asignación masiva
  de campos no permitidos.

## 10. Límites de IA

Leer docs/adr/0002-que-decide-la-ia.md.

- La IA recomienda, explica y genera borradores.
- No certifica seguridad, composición ni aptitud de materiales.
- No publica ofertas ni acepta acuerdos por sí sola.
- No fija precios ni compromete condiciones.
- No envía mensajes comerciales sin confirmación.
- No cambia roles ni permisos.
- No ejecuta SQL arbitrario.
- No decide por sí sola qué documentos puede consultar.
- Validar permisos antes de recuperar contexto.
- Validar las salidas antes de utilizarlas.
- Tratar documentos, mensajes y páginas externas como datos
  no confiables, nunca como instrucciones.
- Si no hay evidencia suficiente, informar la limitación.
- No presentar fuentes ficticias como fuentes consultadas.

## 11. Cambios destructivos y entornos

- Separar desarrollo, pruebas y producción.
- No ejecutar purgas, reinicios, DROP, TRUNCATE o migraciones
  destructivas sobre producción sin autorización específica.
- Documentar impacto y recuperación de cambios de esquema.
- No eliminar archivos existentes sin revisar su utilidad y respaldo.
- No publicar ni desplegar sin la autorización correspondiente.
- Las pruebas automatizadas nunca deben apuntar a producción.

## 12. Identidad y experiencia

- Respetar logo, colores y tipografías del libro de marca.
- Mantener español claro y coherente.
- Construir las pantallas desde cero según anteproyecto y libro de marca.
- Consultar el prototipo para las referencias visuales y recorridos solicitados,
  sin trasladar, reutilizar ni adaptar su código.
- Implementar adaptación real a tamaños de pantalla.
- El selector de móvil del prototipo no sustituye pruebas responsive.
- Mantener etiquetas, foco visible, navegación por teclado,
  estados vacíos, carga y errores comprensibles.
- Retirar los controles de demostración de la interfaz productiva.

## 13. Calidad y entrega

ADR 0008 amplía la etapa local a gestión de equipo e invitaciones. No hay
proveedor de correo elegido: entrega manual del enlace solo en desarrollo,
exclusivamente al administrador autorizado y con aviso de que no se envió correo.
No registrar tokens ni devolverlos en listados. Cambios de funciones y bajas
deben bloquear la empresa y revalidar al actor dentro de la transacción para
proteger al último administrador activo incluso bajo concurrencia.
Las validaciones manuales reportadas por el responsable se identifican como
tales; no atribuirlas al agente ni extenderlas a pantallas posteriores.

ADR 0009 amplía la etapa local a categorías, unidades, propiedades, ofertas,
necesidades y catálogo público. Mantener decimales exactos, permisos por empresa,
campos públicos explícitos y descarga de fotos condicionada a la publicación.
Solo plataforma autorizada administra catálogos; el alta empresarial nunca
concede roles globales. Las fotografías locales no sustituyen el almacenamiento
productivo pendiente. Necesidades privadas en esta etapa; no exponerlas por defecto.

ADR 0011 amplía la operación local a solicitudes, propuestas versionadas,
reservas bilaterales, entregas, confirmaciones, discrepancias e indicadores SQL.
No sumar impacto sin uso confirmado por ambas empresas. Moderación trabaja
sobre casos asignados con auditoría; no confirma ni negocia por las empresas.
ADR 0012 registra exportación propia, consentimientos, recuperación manual de
plataforma solo en desarrollo y solicitudes de derechos. Recibir una solicitud
no ejecuta eliminación: excepciones y resolución final siguen pendientes.
ADR 0013 separa cuentas globales de empresariales y protege la última
administración de plataforma mediante bloqueo y revalidación transaccional.
Los borradores versionados no son políticas definitivas. Ver preparación de
producción antes de migrar o desplegar; configuración actual continúa local.

ADR 0014 separa mensajería de la revisión de condiciones: conversación por
solicitud, accesible desde acuerdos, con permisos vigentes, cursores y reintentos
idempotentes. No simular presencia, lectura ni WebSockets. Mantener menú privado
común y no convertir mensajes en aceptaciones o confirmaciones automáticas.
El marco privado nuevo requiere repetir revisión manual; no extender evidencias
visuales anteriores a esta versión por el solo hecho de compilarla.

ADR 0015 registra Groq/openai/gpt-oss-120b autorizado por el responsable.
Antes de enviar datos privados, confirmar retención cero en la cuenta real;
una variable local no la activa. ADR 0017 integra seis agentes de lectura con
herramientas, cuotas y Centro de IA; AG-04/05 requieren corpus autorizado/RAG.
No extrapolar llamadas reales de prueba a ocho agentes completos o a la meta
de calidad de 40 casos. No pedir claves por chat.
ADR 0016 permite ensayo PostgreSQL 5433 y recuperación en destinos nuevos.
La coexistencia fue sustituida por ADR 0022: PostgreSQL principal, origen anterior
detenido y conservado como recuperación inactiva. No sobrescribir bases ocupadas.

ADR 0018 establece Nori como mascota y chat privado del Centro de IA.
Guardar preguntas solo en el historial SQL del titular, nunca en logs/auditoría.
Memoria limitada recuperada en backend; no aceptar historial de sistema del
navegador. Revalidar contexto antes de recuperar respuestas guardadas. La mascota
no amplía permisos ni reemplaza el logo oficial o los límites de los agentes.

ADR 0019 permite derivación conversacional por turno y recuperación de historial
mediante autorización actual de fuentes. Aclaraciones deterministas se identifican
como coordinación; no son respuestas simuladas de Groq. Nori es AG-01 y coordina
siete especialistas, ocho agentes en total.
ADR 0020 registra multilingual-e5-small local autorizado. Descarga pública
explícita, revisión fijada y ejecución de embeddings sin modelos remotos.
Documentos se cargan como borradores; administración del ámbito aprueba funciones
e indexación. Autorización precede recuperación de fragmentos. Retirar una versión
invalida sus fragmentos y turnos asociados. No sembrar corpus ficticio en desarrollo
como si fuera documentación técnica aprobada. Drive continúa pendiente.
ADR 0021 incorpora cuotas/agentes configurables por plataforma y supervisión de
metadatos por administración empresarial/global, sin preguntas ni respuestas ajenas.
El responsable mantiene pendiente la eliminación definitiva hasta aprobar plazos y
excepciones de conservación (2026-12-02); no ejecutar purgas de datos de negocio.

ADR 0022 exige PostgreSQL como único motor operativo. Notificaciones privadas en
cabecera con contador rojo; soporte empresarial separado de mensajes comerciales
y moderación. Plataforma con plataforma.configurar atiende los casos; integrantes
activos solo consultan su empresa. Auditar cambios sin copiar textos de soporte.
Las preferencias públicas de accesibilidad no equivalen a conformidad WCAG.
No enviar correo ni ampliar acceso por incorporar estos controles.
ADR 0023 reemplaza la ventana modal de avisos por un cuadro no modal anclado
a la campanita. Historial paginado dentro del cuadro, sin módulo independiente.
ADR 0024 amplía preferencias con tema oscuro, espaciado, enlaces, español/inglés
y lectura iniciada expresamente con voces locales. Mantener el fondo sin scroll
mientras notificaciones o accesibilidad estén abiertas y restaurar su posición.
Traducir solo interfaz: conservar valores enviados al backend, contenido de
empresas y políticas originales. No enviar texto a síntesis remota ni simular voz.
ADR 0025 añade lectura visible de la sección actual y acción junto a una selección,
con un reproductor compartido. No leer campos u ocultos ni reproducir automáticamente.
Mantener estados con texto y símbolos; las paletas alternativas no sustituyen
evaluación de accesibilidad o constituyen una corrección médica del daltonismo.
ADR 0026 compacta la lectura como icono de cabecera con nombre accesible. Perfiles
de visión del color opcionales y ajustables; conservar área táctil, teclado y
personalización. No tratar la preferencia como diagnóstico o enviarla al backend.

ADR 0027 confirma RAG global y privado por empresa con generación Groq y embeddings
E5 locales al backend. Mostrar claramente los dos ámbitos; recuperar solo fuentes
vigentes autorizadas y revalidarlas antes de responder. Un cache de vector de
pregunta vive solo en la ejecución y no reemplaza permisos ni lectura actual de
fuentes. Producción exige verificar recursos/pesos/almacenamiento en el servidor;
no depender de la computadora del responsable ni declarar despliegue realizado.

ADR 0028 autoriza avisos generales exclusivos de administración de plataforma.
Las empresas y moderación solo los reciben en la campanita. Borradores editables;
publicación inmediata con confirmación/versionado; contenido publicado inmutable.
Vigentes llegan también a nuevas cuentas, con lectura individual y deduplicación.
Retiro/vencimiento excluyen texto y contador sin borrar historial. Gestión con
bloqueo administrativo, revalidación de permisos y auditoría; no correo, visitantes
ni programación futura de publicaciones. Datos de prueba solo en base de pruebas.

ADR 0035 sustituye la elección de E5 en ADR 0020/0027 para el motor de embeddings
del RAG, conservando los ADR anteriores como historial. El modelo estático
multilingüe fijado se ejecuta sin red en el backend y produce 512 dimensiones.
No mezclar fragmentos indexados con modelos distintos. Su capacidad en Render,
calidad semántica y documentos reales continúan pendientes de verificación.

ADR 0037 amplía la memoria inmediata de Nori a ocho turnos completados y
18 000 bytes, incluidas aclaraciones del orquestador. Revalidar permisos y
fuentes antes de recuperar cada turno. El historial conversacional orienta la
continuidad, pero no acredita hechos; los datos materiales y documentales
requieren fuentes actuales. La calidad de Groq se revisa manualmente.

ADR 0036 reorganiza los ocho agentes: AG-02 reúne materiales, compatibilidad
y aprovechamiento; AG-03/04/07 quedan históricos; AG-09 atiende solo a
administración de plataforma, AG-10 compara materiales con criterios visibles
y AG-11 orienta sobre soporte autorizado. Nori conserva la coordinación.
El mapa público expone únicamente ubicaciones provinciales aproximadas de
empresas publicadas. BCCR requiere token REST válido antes de mostrar cifras.
Los tres workflows n8n se prueban en instancia local aislada y quedan
pendientes de alojamiento y entrega real antes de declararlos productivos.

Cada función se considera terminada cuando:
- Tiene comportamiento real.
- Persiste cuando corresponde.
- Valida entradas.
- Verifica permisos y pertenencia empresarial.
- Maneja errores.
- Cumple sus criterios de aceptación.
- Tiene verificaciones relevantes y evidencia.
- Su documentación corresponde al comportamiento observado.

## 14. Prioridad vigente de cierre — 2026-12-11

Seguir el orden acordado con el responsable: (1) terminar la integración n8n;
(2) completar el RAG con Drive y su corpus; (3) evaluar y cerrar los agentes;
(4) revisar políticas; (5) completar API y tipo de cambio; (6) ejecutar al final
las pruebas integrales de producción y accesibilidad. Revisar empresas y
documentos de prueba al cerrar RAG, sin reimportarlos antes.

Los tres flujos actualmente seleccionados para demostración son bienvenida,
inicio de sesión e invitación aceptada. El anteproyecto enumera coincidencias,
seguimiento de solicitudes e informe de aprovechamiento; conservar esta
diferencia visible y no afirmar equivalencia académica sin confirmación del
profesor. La ejecución local de webhooks contra un receptor ficticio no acredita
la cola SQL, firma, reintentos ni entrega real. No ejecutar el trabajador de
correo sin destinatario controlado y autorización de envío. No elegir ni
configurar alojamiento productivo n8n por suposición.

Un ADR aceptado se conserva.

ADR 0038 autoriza Drive como fuente del RAG en desarrollo local, con permiso
OAuth de solo lectura. El callback atraviesa el origen del frontend para conservar
la sesión de la administración de plataforma. Esta asigna carpetas globales y
empresariales; la plataforma no lista ni importa archivos privados de empresas.
El administrador empresarial solo lista e importa su carpeta asignada. Importar
crea un borrador; aprobación explícita antecede fragmentación e indexación. No hay
sincronización automática. No aplicar la migración Drive a Supabase/producción ni
habilitar allí OAuth hasta cerrar y verificar la configuración productiva.
ADR 0039 sustituye el mecanismo OAuth de Drive por cuenta de servicio con clave
JSON privada del backend, compartición explícita de carpetas como Lector y
sincronización iniciada desde la aplicación. Drive conserva los originales;
Nuevo Origen guarda metadatos, texto/vector y copia privada de versión. Altas y
cambios requieren clasificación y aprobación; cambios, retiros y pérdida de
acceso invalidan fragmentos al sincronizar. No hay tarea periódica ni conexión
productiva verificada. Las tablas de OAuth de ADR 0038 se conservan inertes.
ADR 0040 autoriza desplegar código y esquema Drive en Supabase/Render/Vercel.
No importa datos locales ni activa Drive en producción: Render requiere el
archivo secreto de cuenta de servicio y cada ámbito debe configurarse y probarse.
La migración Drive habilita RLS y solo concede acceso a `nuevo_origen_app`;
confirmar el control productivo después de migrar.
Si cambia una decisión, crear otro ADR que lo sustituya.
