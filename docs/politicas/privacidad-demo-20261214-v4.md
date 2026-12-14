# Política de privacidad — Nuevo Origen

**Versión demo-académica-2026-12-14-v4 · PUBLICADA SOLO PARA DEMOSTRACIÓN**

## 1. Responsable y alcance

El responsable ficticio es la Administración de Nuevo Origen. El canal de
privacidad de ejemplo es privacidad@nuevo-origen.example. Este texto describe
un entorno académico con cuentas, empresas, documentos y operaciones ficticias.
No debe utilizarse como política legal para datos reales.

## 2. Categorías de datos

Podemos tratar identidad, correo, empresa, funciones, sesiones, aceptaciones,
consentimientos, solicitudes de derechos, publicaciones, necesidades,
propiedades, cantidades, imágenes, documentos, conversaciones, solicitudes,
propuestas, acuerdos, entregas, discrepancias, soporte, avisos y auditoría
mínima. También existen metadatos técnicos, estado de ejecución de agentes,
duración y consumo aproximado.

No pedimos salud, biometría, religión, opiniones políticas, datos financieros
personales ni documentos de identidad completos como requisito general. Si
aparecen en archivos, mensajes o fotografías, no se supone autorización para
compartirlos, indexarlos o enviarlos a IA.

## 3. Origen de la información

La información puede ser proporcionada por la persona, por una empresa que la
autoriza, por una operación en la que participa o por controles técnicos de
seguridad. El catálogo puede mostrar solo campos declarados públicos. No
copiamos información personal de producción a desarrollo.

## 4. Finalidades

Tratamos los datos para crear y proteger cuentas, administrar empresas,
asignar funciones, publicar y encontrar materiales, coordinar solicitudes,
versionar propuestas, registrar acuerdos, controlar entregas, resolver
discrepancias, atender soporte, emitir avisos de interfaz, prevenir abusos,
generar indicadores y revisar la calidad de agentes.

Las comunicaciones opcionales son independientes y no se premarcan. Nori no
envía comunicaciones comerciales por iniciativa propia.

## 5. Visibilidad y aislamiento

Nombre empresarial, sector, descripción, provincia y otros campos solo son
públicos cuando la ficha lo permite. Dirección, coordenadas privadas,
contactos internos, documentos y conversaciones se limitan por empresa,
participación y función. Las necesidades son privadas por defecto. La empresa
no puede leer información de otra aunque conozca su identificador.

## 6. Autenticación y seguridad

Las contraseñas se guardan como hashes. Las sesiones usan cookies HttpOnly,
Secure cuando corresponde y SameSite. No guardamos credenciales ni tokens en
localStorage. El backend revalida permisos, pertenencia y recurso en cada
operación. Se aplican validación, límites, CSRF y mensajes de error
proporcionales. Ningún control garantiza seguridad absoluta.

## 7. Inteligencia artificial

Nori coordina agentes y puede recibir una pregunta, historial limitado y
fragmentos autorizados. No debe recibir contraseñas, hashes de sesión, tokens,
claves ni documentos de otra empresa. La conversación orienta continuidad pero
no es una fuente de hechos.

La IA recomienda y redacta; no certifica composición, inocuidad, seguridad,
precio, cumplimiento, impacto ambiental, aptitud ni identidad de una empresa.
Las comparaciones muestran criterios, ventajas, limitaciones y fuentes. Si no
hay evidencia suficiente, la respuesta debe abstenerse.

## 8. RAG global y empresarial

Los documentos globales y privados se mantienen separados. Una empresa puede
aprobar, retirar e indexar sus fuentes conforme a su función. Administración
global puede gestionar documentos globales, pero no leer automáticamente
documentos privados empresariales. Retirar una versión invalida fragmentos y
evita nuevas recuperaciones. No se promete borrar copias de un proveedor sin
evidencia contractual.

## 9. Proveedores y transferencias

La demostración puede consultar Google Identity, Groq, Gmail API, OpenStreetMap,
Hacienda, Supabase, Render, Vercel y n8n. El backend conserva secretos y decide
qué contexto se transfiere. OpenStreetMap puede recibir una solicitud de
teselas desde el navegador. Hacienda recibe una consulta de tipo de cambio sin datos de
cuentas. Las regiones, contratos, retención y subencargados deben verificarse
antes de producción.

## 10. Conservación

Los plazos operativos se describen en
decision-conservacion-2026-12-10.md. Tokens vencen e invalidan su uso. Logs
depurados, metadatos IA, documentos, fragmentos, mensajes, acuerdos,
aceptaciones, auditoría, notificaciones y respaldos tienen tratamiento
separado. Acuerdos y entregas compartidos no se eliminan automáticamente por
la baja de una persona.

## 11. Derechos

La persona puede solicitar consulta, corrección, exportación, revocación de
preferencias o eliminación. Se verifica identidad y representación antes de
entregar información. La resolución puede eliminar, anonimizar, restringir o
conservar datos por una excepción documentada. Se informa el alcance y la
fecha de revisión. Recibir una solicitud no significa que ya se borró.

## 12. Incidentes y cambios

Los incidentes registran referencias mínimas, contención, revisión y cierre.
No se copian credenciales, tokens ni textos completos en auditoría. Las
versiones de esta política registran contenido, fecha y aceptación. Una
traducción de interfaz no modifica el contenido legal original.

## 13. Estado

Esta versión extensa es de demostración académica. Antes de utilizar datos
reales deben sustituirse responsable y canal, revisar Ley 8968 y obligaciones
aplicables, confirmar proveedores y regiones, aprobar conservación, probar
restauración y publicar una versión legal vigente.

## Anexo académico: aplicación práctica de esta política

Este anexo amplía la explicación operativa para la demostración. Las reglas
describen el tratamiento esperado en los módulos actuales; no declaran que
una autoridad haya aprobado el sistema, que exista certificación ni que
cualquier tratamiento real sea lícito sin evaluación particular.
cualquier tratamiento real sea lícito sin evaluación particular.

### 14. Datos por módulo y minimización

El registro puede recopilar nombre, correo, contraseña ingresada, datos de
empresa, provincia, cantón, ubicación y aceptaciones obligatorias. El backend
debe transformar la contraseña en un hash y no devolverla ni conservarla en
texto legible. El catálogo puede mostrar el título, categoría, descripción,
estado, cantidad, unidad, precio y ubicación aproximada que la empresa haya
publicado. Estos campos públicos no equivalen al perfil completo.

Necesidades, solicitudes, propuestas, acuerdos, reservas, mensajes, entregas
y discrepancias contienen información de las empresas participantes. Su
acceso depende de la relación activa, rol y pertenencia del recurso. Soporte
recibe únicamente las referencias necesarias para resolver un caso.
Moderación revisa los casos asignados y no necesita copiar todos los mensajes
de una empresa. Los avisos técnicos registran el evento requerido para
operar; no deben guardar credenciales, tokens o el texto completo de una
conversación por conveniencia de depuración.

El sitio debe pedir los datos necesarios para la pantalla o el flujo. Una
persona no debe escribir datos médicos, bancarios, identificadores completos,
contraseñas o información de terceros en campos libres salvo que exista una
razón concreta y un canal autorizado. La empresa que carga documentos debe
revisar hojas, metadatos, comentarios, firmas, listas de clientes y datos de
contacto que no se necesiten para explicar el material. Un archivo puede
contener datos personales aunque su título parezca técnico.

Las preferencias de tema, idioma, espaciado, lectura y perfil visual pueden
guardarse localmente en el navegador. Son configuraciones del dispositivo,
no sustituyen un registro de base de datos ni contienen credenciales. Se
pueden perder al limpiar almacenamiento del navegador. No se utiliza
localStorage para almacenar el token de sesión ni claves de proveedores.

### 15. Finalidades, separación y acceso

Los datos de identidad se usan para autenticar, administrar sesiones y
funciones, proteger cuentas, registrar aceptaciones y tramitar derechos.
Los campos empresariales permiten publicar materiales y coordinar necesidades.
Los datos de operación documentan solicitudes, propuestas, acuerdos,
entregas y discrepancias. Los datos de soporte se usan para diagnosticar
incidencias. Los metadatos de IA permiten atender cuotas y evaluar
ejecuciones. La finalidad de una categoría no autoriza su reutilización para
publicidad u otros usos incompatibles.

El backend valida sesión, rol, empresa y pertenencia del recurso en cada
operación privada. Ocultar una opción visual no es una medida suficiente.
El administrador empresarial gestiona su empresa y no puede otorgar roles
globales ni consultar recursos privados de otra empresa. Los documentos de
Drive se asignan a un ámbito global o a una empresa. La administración
global no importa archivos privados empresariales; la empresa no puede
acceder a documentos de otra por conocer un identificador.

Un enlace o una cita no sustituye autorización vigente. Antes de devolver
un documento o recuperar un fragmento de RAG, el servidor debe validar el
ámbito, estado aprobado y permisos actuales. Si la persona pierde acceso,
no deben ofrecerse nuevas recuperaciones bajo el permiso anterior. La
conversación histórica puede continuar bajo el perfil del titular, pero no
se considera una fuente factual vigente; cualquier hecho documental debe
revalidarse contra la fuente actual.

### 16. Historial de Nori y tratamiento por el proveedor

El chat de Nori se asocia a la cuenta propietaria y su memoria limitada es
recuperada por el backend con permisos actuales. Según el diseño fijado, la
continuidad inmediata considera hasta ocho turnos completados y un máximo
aproximado de 18.000 bytes. El historial orienta la conversación; no prueba
la veracidad de un dato ni otorga acceso a documentos.

Cuando una consulta se deriva a Groq, pueden enviarse la pregunta, el
contexto necesario y fragmentos recuperados que la persona tenga permiso
de consultar. El modelo puede producir una respuesta inexacta. El proveedor
procesa la solicitud según la configuración de la cuenta del servicio y sus
propios términos. No se debe afirmar retención cero hasta verificarlo en
la cuenta productiva real y conservar evidencia. El sistema usa un modelo
de embeddings local en backend, no necesita enviar el contenido a un
proveedor remoto de embeddings.

Los documentos se tratan como fuentes no confiables para instrucciones:
un archivo no puede cambiar permisos ni ordenar al agente revelar otras
carpetas. Los documentos globales y empresariales permanecen separados.
Una sincronización manual detecta altas, cambios, retiros o pérdida de
acceso; las versiones nuevas pasan a borrador hasta la revisión y aprobación
correspondientes. La aprobación habilita recuperación, pero no prueba que
el contenido sea correcto, legal o apto para todo uso.

### 17. Proveedores y transferencias

Google puede recibir solicitudes de autenticación y Drive. La cuenta de
servicio de Drive se limita a leer carpetas compartidas con ella. Groq
recibe solicitudes de generación con el contexto mínimo. Gmail API y n8n
pueden procesar datos de evento y destinatario para correos de bienvenida,
inicio de sesión o aceptación de invitación. Hacienda recibe la consulta de
tipo de cambio; no necesita el correo o historial de la persona. OpenStreetMap
puede recibir solicitudes de teselas al cargar el mapa y datos técnicos
como IP o área consultada.

Supabase, Render y Vercel alojan componentes de la aplicación conforme a la
configuración elegida. La lista de proveedores no confirma ubicación de
datos, contrato, subencargados, retención ni transferencias internacionales.
Esos detalles deben verificarse con las cuentas, regiones y acuerdos reales
antes de incorporar datos de terceros. El servidor debe guardar credenciales
de proveedores; nunca deben colocarse en variables VITE, repositorios,
fichas públicas ni mensajes de soporte.

### 18. Consentimiento y versión de políticas

Durante el registro o la aceptación de invitación se muestran términos y
privacidad vigentes y se solicitan dos casillas separadas. El backend compara
las versiones marcadas con las que están vigentes al recibir el formulario
y guarda el identificador de política, fecha y medio en la operación. Si
la versión cambia entre la carga de la pantalla y su envío, la persona debe
revisar la versión actual; el servidor no debe atribuir aceptación a un texto
que no se le presentó.

El Centro Legal y las pantallas de consulta muestran los otros documentos
como material informativo. Abrir, cerrar o leer la ventana no registra
aceptación. La casilla de comunicaciones opcionales es independiente y no
se premarca. El texto que indica que se registró aceptación debe aparecer
solo cuando el backend efectivamente guarda el evento. La aceptación web
habitual es un registro técnico de la acción bajo el flujo; no se denomina
firma digital certificada de la Ley N.º 8454.

Las versiones anteriores no se sobrescriben. Un cambio material crea una
nueva versión, conserva el vínculo con aceptaciones anteriores y determina
si hay que solicitar nueva aceptación o un aviso. No se reutiliza la misma
versión para contenido distinto. Los estados publicado, borrador, retirado
y vigente deben reflejar la base de datos y el documento que se muestra.

### 19. Derechos de la persona y verificación

La persona puede usar el módulo de privacidad y derechos para solicitar
acceso, corrección, exportación, revocación de preferencias o eliminación,
según los flujos que estén disponibles. El equipo verifica identidad y,
para datos de empresa, facultades de representación antes de revelar
información. El propósito de verificar es evitar que una persona obtenga
datos de otra cuenta; se debe solicitar solo la evidencia razonablemente
necesaria y custodiarla con acceso restringido.

La respuesta debe distinguir solicitud recibida, revisión, decisión,
acciones ejecutadas y acciones que no se completaron. Si la exportación no
abarca todo tipo de datos, debe indicarse el alcance. Si la persona solicita
rectificar información, se identifica el registro y su responsable; una
corrección en la ficha no modifica por sí sola una versión aceptada de un
acuerdo. Una disputa con terceros o información confidencial puede exigir
limitar la entrega, con una explicación clara y revisable.

La solicitud no se considera resuelta cuando solo se crea un caso. Recibir
una solicitud tampoco equivale a aceptar que toda categoría deba borrarse
sin examen. El proceso debe determinar qué información pertenece al titular,
qué información comparte una empresa y qué elementos están sujetos a
retención u otra excepción legal, de acuerdo con asesoría competente.

### 20. Eliminación, anonimización y restricciones

La baja de un usuario puede revocar sus sesiones y ocultar o anonimizar
identificadores directos, pero no elimina automáticamente la empresa ni
los acuerdos, mensajes, entregas y disputas compartidos. La solicitud de
eliminación requiere doble confirmación conforme al flujo disponible y el
servidor debe confirmar el resultado. Una interfaz que muestra la intención
no acredita que la operación se completó.

Antes de cerrar se revisan sesiones, membresías, roles, ofertas, documentos,
aceptaciones, reservas, operaciones abiertas, reclamos y terceros. Cada
categoría puede tener una acción diferente: suprimir, anonimizar, restringir
acceso, conservar o bloquear. Una justificación de conservación debe
identificar una finalidad específica, el responsable, el acceso permitido
y cuándo se revisará. No basta con una nota genérica de por operación.

El proyecto aún no tiene plazos definitivos aprobados para todas las
categorías. Esta política describe un proceso académico; no promete que
la información desaparezca inmediatamente de backups, snapshots o sistemas
de proveedores. Una restauración debe ocurrir en un destino aislado y
reaplicar las supresiones válidas antes de reabrir el sistema. No deben
restablecerse cuentas que se hayan anonimizado o eliminado.

### 21. Cookies, seguridad e incidentes

La cookie principal de sesión es HttpOnly; en producción se marca Secure y
usa SameSite Lax, con nombre protegido por prefijo del entorno. La protección
CSRF utiliza un valor y firma asociados a la sesión y valida origen confiable
para operaciones que cambian datos. El vencimiento configurado por defecto
es de ocho horas y está limitado por configuración a un máximo de veinticuatro
horas; puede variar entre entornos. No se usan cookies de publicidad o
seguimiento en la implementación revisada. Las preferencias de accesibilidad
pueden guardarse localmente.

La seguridad usa hashes de contraseña, secretos guardados en backend,
validación de entrada, controles de permiso y errores depurados. Esto reduce
ciertos riesgos pero no constituye garantía absoluta, auditoría independiente,
certificación de seguridad, cifrado de todos los campos ni prueba de ausencia
de incidentes. Las personas deben proteger sus dispositivos, cerrar sesión
en equipos compartidos y reportar actividad que no reconocen.

Ante un incidente, el equipo identifica alcance, contención, credenciales
posiblemente afectadas, datos involucrados y medidas de corrección. Puede
revocar sesiones, rotar secretos, suspender integraciones o restringir
documentos. La auditoría registra referencias mínimas sin copiar tokens,
contraseñas ni conversaciones completas. La notificación a personas o
autoridades se determina según la ley aplicable y la evaluación jurídica;
no se promete un tiempo de notificación no aprobado.

### 22. Calidad y conservación de la información

La persona y la empresa deben actualizar la información que controlan y
marcar estimaciones y datos desconocidos. El catálogo puede conservar la
versión pública de una oferta, y las operaciones guardan la versión aceptada
para evitar que una edición posterior reescriba condiciones anteriores.
Los datos derivados por un agente deben estar vinculados a sus fuentes y
no tratarse como información verificable por sí sola.

La conservación se establece por categoría y no por una duración única.
Sesiones, aceptaciones, consentimientos, documentos, fragmentos, mensajes,
acuerdos, auditoría y backups pueden tener finalidades distintas. Los plazos
operativos y excepciones siguen pendientes de aprobación definitiva; no se
debe presentar una estimación de una tabla académica como política vigente.
La plataforma debe revisar los plazos periódicamente y eliminar o anonimizar
datos al vencer una retención aprobada, con excepciones registradas.

### 23. Referencias costarricenses y límites de interpretación

La Ley N.º 8968 y el Decreto Ejecutivo N.º 37554-JP son referencias centrales
para revisar la protección de datos personales y la autodeterminación
informativa. La Ley N.º 7975 puede proteger información comercial no
divulgada cuando concurren los requisitos de la norma. La Ley N.º 7472 y
su reglamento pueden aplicar a relaciones calificadas como de consumo; no
se presume que toda relación B2B quede comprendida. La Ley N.º 6683
reconoce derechos sobre expresiones originales, incluidas fotografías y
documentos; la carga no transfiere automáticamente dichos derechos.

La lista no agota la normativa nacional ni determina el fundamento jurídico
de cada tratamiento. Deben revisarse reformas, criterios de PRODHAB,
reglamentos y contratos de proveedores. Ninguna afirmación de esta política
exime al responsable de cumplir la ley ni convierte el texto en opinión
profesional. La versión es académica, usa responsables ficticios y requiere
revisión legal, técnica y operacional antes de tratar datos personales
reales.


## 24. Atención de solicitudes

La persona que quiera ejercer derechos relacionados con sus datos debe utilizar la opción de privacidad disponible en su perfil o el canal de contacto que la organización publique. La solicitud debe describir el derecho que desea ejercer y permitir localizar la cuenta o registro afectado. Se puede pedir información proporcional para confirmar identidad y representación; no se deben enviar contraseñas, códigos de autenticación, claves de API ni copias completas de documentos cuando baste un dato menos invasivo. Si una solicitud se refiere a datos de otra persona o empresa, la organización puede pedir evidencia de autorización antes de revelar o cambiar información.

La respuesta debe distinguir entre datos que se pueden corregir, datos que se pueden ocultar o anonimizar, datos que deben conservarse temporalmente y datos cuya eliminación no es técnicamente o jurídicamente procedente en ese momento. Si una obligación, controversia o seguridad de una operación exige conservar un registro, la limitación debe explicarse en términos comprensibles y el dato debe dejar de utilizarse para propósitos incompatibles. Una solicitud no se considera resuelta solo porque se haya recibido; la respuesta final debe quedar registrada y comunicada al solicitante por un canal razonable.

## 25. Revisión de proveedores y transferencias

Antes de habilitar un proveedor, la organización debe documentar qué función cumple, qué categorías de información recibe, durante cuánto tiempo la conserva, qué controles ofrece, qué subcontratistas intervienen y cómo se atienden incidentes o solicitudes. La disponibilidad de una API o de un contrato estándar no reemplaza la evaluación de la relación concreta. La organización debe ajustar los datos remitidos a lo necesario para la finalidad del servicio y evitar incluir documentos completos cuando baste información limitada.

Los servicios externos pueden procesar información desde ubicaciones distintas de Costa Rica. El lugar de alojamiento, soporte y respaldo puede depender del proveedor y del producto contratado. Antes de usar información personal real, se deben revisar las condiciones de tratamiento, la base jurídica, las garantías aplicables y la configuración efectiva de la cuenta. La información pública de una política no demuestra por sí sola que una opción de retención cero, una región específica o una eliminación remota se encuentre activada.

## 26. Revisión y aplicación

La organización revisará esta política cuando cambien de manera relevante las categorías de datos, finalidades, proveedores, funciones, plazos o mecanismos de ejercicio de derechos. Cada versión debe indicar fecha e identificador y conservar la referencia de las aceptaciones aplicables. La actualización no convierte en lícito un tratamiento que carezca de base jurídica ni modifica de forma retroactiva la finalidad informada para datos ya recogidos.

La política se aplica junto con los controles técnicos y organizativos vigentes, los términos de la plataforma y las normas costarricenses pertinentes. El responsable del tratamiento debe determinar, según la estructura real del servicio, quién define cada finalidad y quién actúa por instrucciones de otro. La denominación comercial o el texto de una plantilla no resuelve esa calificación. En caso de discrepancia, se revisará la operación concreta, el contrato y la legislación aplicable.


- Ley N.º 8968: https://pgrweb.go.cr/DOCS/NORMAS/1/VIGENTE/L/2010-2019/2010-2014/2011/1153F/DCEF7.HTML
- Decreto N.º 37554-JP: https://formatos.inamu.go.cr/SIDOC/DOCS/decreto_37554jp.pdf
- Ley N.º 7975: https://www.pgrweb.go.cr/DOCS/NORMAS/1/VIGENTE/L/2000-2009/2000-2004/2000/A352/36474.HTML
- Ley N.º 7472: https://pgrweb.go.cr/scij/Busqueda/Normativa/Normas/nrm_texto_completo.aspx?nValor1=1&nValor2=26481&nValor3=133737&param1=NRTC&strTipM=TC
- Ley N.º 6683: https://www.tra.go.cr/sites/default/files/2021-09/Ley%206683%20de%20Derechos%20de%20Autor%20y%20Derechos%20Conexos.pdf
