# Política de privacidad — Nuevo Origen

Versión editorial: borrador 0.2 (sin vigencia ni aceptación en el sitio)
Estado: BORRADOR NO PUBLICABLE

Revisión 2026-12-08: se contrastó el borrador con ADR 0015, 0018, 0020,
0027, 0030, 0032–0036 y el despliegue académico. Los textos de política
almacenados en la base conservan su versión anterior hasta aprobación y
publicación controlada. Este documento no sustituye revisión jurídica frente
a la [Ley 8968](https://pgrweb.go.cr/DOCS/NORMAS/1/VIGENTE/L/2010-2019/2010-2014/2011/1153F/DCEF7.HTML).

Actualización técnica ADR 0032, aún sin proveedor de correo: recuperación opcional
preparada mediante SMTP. Si se habilita, se encola dirección cifrada y se genera
un enlace de uso único para cuentas activas. El destinatario y enlace temporal
se eliminan del payload tras aceptación SMTP, descarte o fallo definitivo; queda
metadata de operación sujeta a conservación pendiente de aprobar. La respuesta
pública no revela si existe cuenta. El proveedor recibirá dirección y mensaje
necesarios para el envío, sin conversaciones o documentos empresariales. Identidad
del proveedor, condiciones y configuración deben revisarse antes de activarlo;
esto no aprueba la política ni acredita una entrega real.
Fecha: 2026-11-24

Actualización técnica 2026-12-04 (ADR 0030), pendiente de aprobación de este
borrador: acceso opcional con Google Identity Services. La implementación
preparada verifica identidad básica y conserva identificador externo y fecha de
vínculo para cuentas que lo elijan. Según ADR 0031, el SDK oficial se carga al
mostrar el botón en acceso, registro o perfil si Google está habilitado;
Google recibe la interacción del navegador necesaria para autenticar. No se
solicitan mensajes de Gmail, archivos Drive o documentos empresariales. No se
guardan tokens Google; desafíos temporales de diez minutos persisten como hash.
El titular puede desvincular Google confirmando su contraseña propia. Plazos
definitivos de conservación, contacto, configuración real y uso productivo
siguen pendientes. Esta nota no convierte la política en documento definitivo.

## 1. Responsable

Responsable del tratamiento: PENDIENTE.
Canal de privacidad: PENDIENTE.
Fecha de entrada en vigor: PENDIENTE.

No publicar hasta identificar al responsable y un canal funcional.

## 2. Alcance

Esta política describe el tratamiento previsto de datos personales
en Nuevo Origen.

Debe actualizarse para reflejar proveedores, ubicaciones,
funciones y controles efectivamente implementados.

## 3. Datos tratados

Según la función utilizada:
- Nombre y correo de usuarios.
- Empresa y funciones asignadas.
- Información empresarial y ubicación.
- Publicaciones y fotografías.
- Solicitudes, conversaciones, acuerdos y entregas.
- Documentos aportados.
- Aceptaciones y solicitudes de derechos.
- Metadatos técnicos y de uso de IA.

No se solicitan datos personales sensibles como requisito general.

## 4. Finalidades

- Registrar y autenticar usuarios.
- Administrar empresas y equipos.
- Publicar y encontrar materiales.
- Gestionar solicitudes, acuerdos y entregas.
- Prestar asistencia de IA autorizada.
- Enviar avisos operativos.
- Proteger el servicio y atender solicitudes.
- Calcular indicadores a partir de operaciones registradas.

Las finalidades opcionales deben explicarse y gestionarse
por separado, con posibilidad de revocación.

## 5. Visibilidad

El catálogo mostrará únicamente campos definidos como públicos.
Documentos privados, contactos internos y conversaciones tendrán
acceso limitado por empresa, participación y función.

La ubicación exacta no será pública por defecto.

En el registro local se solicita provincia pública, dirección escrita privada y
un punto elegido en el mapa. La dirección y las coordenadas se guardan en la
empresa y solo se devuelven al perfil empresarial autorizado; los mapas de
catálogo y administración muestran puntos provinciales aproximados. Las
empresas existentes pueden no tener coordenadas. El rango validado para el
punto no acredita que esté dentro de un límite cantonal o provincial exacto.

## 6. IA y servicios externos

Actualización técnica ADR 0038 (2026-12-11), aún pendiente de aprobación de
este borrador: se añade un conector local opcional de Google Drive con permiso
de solo lectura. Administración de plataforma asigna la carpeta global o la
carpeta de una empresa activa; la administración empresarial solo puede listar
e importar la carpeta asignada a su empresa. Los archivos importados se copian
al almacenamiento privado y quedan como borradores hasta que la administración
del ámbito los revise y apruebe. El refresh token se cifra en PostgreSQL local
y la clave de cifrado permanece en el entorno privado del backend. No hay
sincronización automática ni conexión productiva de Drive habilitada. Durante
consultas de Nori, solo los fragmentos vigentes y autorizados pueden enviarse a
Groq según la configuración descrita más adelante. La cuenta, ubicación de
tratamiento, condiciones y retención deben verificarse antes de aprobar este
texto. Esta actualización reemplaza cualquier mención anterior que indicara
que el sistema no solicitaba acceso a archivos Drive; no convierte el borrador
en una política vigente.

Actualización técnica ADR 0039 (2026-12-11), pendiente de aprobación del
borrador y revisión legal: el mecanismo OAuth anterior se sustituye por una
cuenta de servicio de solo lectura. La clave JSON se configura en el backend y
no se comparte con el navegador. Cada carpeta autorizada debe compartirse
explícitamente con el correo de esa cuenta. Drive conserva los originales; la
sincronización local se inicia manualmente y Nuevo Origen conserva metadatos,
texto indexado y una copia privada de la versión registrada. Los cambios,
retiros o pérdida de acceso invalidan fragmentos cuando se sincroniza. No hay
sincronización periódica ni integración productiva verificada. El texto
descriptivo anterior de OAuth/token de Drive es histórico y queda sustituido
por esta actualización; este borrador no se convierte en política vigente.

El contexto enviado a IA debe limitarse a información necesaria
y autorizada.

En la demostración académica, la interfaz se aloja en Vercel, el backend en
Render y PostgreSQL y los archivos privados en Supabase. El acceso opcional
con Google envía al proveedor los datos necesarios para autenticar; la
recuperación por correo preparada usa Gmail API únicamente para enviar el
enlace, cuando el transporte se habilite. El asistente Groq recibe la pregunta
y el contexto autorizado que el usuario solicita; su clave vive en backend y
la confirmación de retención cero corresponde a la configuración de la cuenta,
no a este texto. Los embeddings se calculan en backend sin enviar el documento
a un segundo proveedor de IA. El mapa opcional de OpenStreetMap recibirá
solicitudes de teselas desde el navegador, con la referencia de la página y
datos técnicos propios de una conexión web; los puntos visibles representan
provincias públicas aproximadas. BCCR recibirá consultas de indicadores
económicos desde backend cuando se configure su token, sin datos de cuentas.

Las ubicaciones de tratamiento, condiciones contractuales y plazos de cada
proveedor requieren revisión y registro antes de aprobar esta política. n8n y
otros workflows no se describen como activados hasta verificar su despliegue.

No afirmar que los proveedores no conservan datos ni los utilizan para
entrenamiento sin verificar las condiciones aplicables a la cuenta real.

## 7. Conservación

Aplicar la política de conservación y eliminación.
Los plazos iniciales son propuestas operativas sujetas
a revisión de necesidad y normativa aplicable.

## 8. Solicitudes de las personas

El sistema deberá permitir:
- Consultar información propia.
- Corregir datos.
- Solicitar exportación.
- Solicitar eliminación o anonimización.
- Revocar consentimientos opcionales.

Debe verificarse la identidad y limitar la respuesta a información
que la persona tenga derecho a recibir.

Las solicitudes sobre una empresa o acuerdos compartidos requieren
evaluar representación y datos de terceros.

Canal y procedimiento definitivo: PENDIENTES.

## 9. Seguridad

El diseño contempla control de acceso, protección de credenciales,
validación, registros depurados y recuperación.

La implementación observada guarda contraseñas mediante hash bcrypt, sesiones
con identificadores derivados y cookies HttpOnly/Secure/SameSite bajo HTTPS;
protege peticiones de cambio con CSRF y verifica permisos por empresa en el
backend. Supabase [declara cifrado en reposo y tránsito](https://supabase.com/security);
la configuración de conexión de esta aplicación exige TLS.
Los campos individuales de perfiles, mensajes y documentos no tienen cifrado
general por campo: un rol SQL autorizado puede leerlos. La revisión de
necesidad y gestión de claves para cifrado adicional sigue pendiente antes de
uso con datos privados reales. Las cuentas y operaciones actuales son de
demostración con datos ficticios según el responsable.

No prometer seguridad absoluta.

## 10. Cambios

Mantener versiones y fecha de vigencia.
Registrar las aceptaciones que correspondan.
Informar cambios relevantes mediante un mecanismo definido.

## 11. Revisión previa a publicación

- Responsable y contacto.
- Proveedores y regiones.
- Campos y finalidades reales.
- Conservación.
- Procedimiento de derechos.
- Funcionamiento de consentimientos.
- Revisión frente a normativa vigente.
