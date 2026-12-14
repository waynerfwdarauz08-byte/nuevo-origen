# Política de seguridad

**Versión demo-académica-2026-12-14-v2 · PUBLICADA SOLO PARA DEMOSTRACIÓN**

## Controles de acceso

Cada solicitud privada valida sesión, función, empresa y pertenencia del
recurso. Ocultar botones no reemplaza autorización. Las sesiones usan cookies
protegidas y pueden revocarse. Las contraseñas se almacenan como hashes
seguros; no se guardan en localStorage ni se muestran en logs.

## Datos y secretos

Las claves viven en variables privadas del backend. El frontend no recibe
tokens de proveedores. Los mensajes de error se depuran y no revelan si una
cuenta existe. Las consultas usan validación y parámetros para reducir
inyección y asignación masiva.

## Aplicación

PostgreSQL es el motor operativo. Migraciones son aditivas y se prueban en
entornos separados. Los respaldos son restringidos y se prueban en una base
nueva, nunca sobre el origen.

## Incidentes

Un incidente se registra con fecha, alcance, actor técnico, contención y
revisión. No se copian contraseñas, tokens ni textos privados en auditoría.
Las sesiones comprometidas se revocan y las credenciales afectadas se rotan.

Esta versión describe la demostración; no certifica cumplimiento, cifrado por
campo ni seguridad absoluta.
## 6. Gobierno y responsabilidades
La seguridad depende de controles técnicos, decisiones de administración y prácticas de las personas usuarias. La administración de plataforma asigna permisos globales; la administración empresarial mantiene integrantes y funciones de su empresa; cada integrante protege su cuenta y consulta solo los recursos autorizados. Los permisos se revisan cuando cambian las funciones o termina una relación. Las credenciales se generan con suficiente entropía, se guardan en gestores o mecanismos de secretos y se rotan ante exposición o sospecha fundada. No se publican en código, consola, capturas, documentación ni variables enviadas al navegador.

La organización mantiene un inventario razonable de aplicación, repositorios, bases, proveedores, almacenamiento, dominios y credenciales operativas, con una persona responsable por activo. El acceso privilegiado se concede por tiempo y tarea, y se revoca al concluir. Una cuenta administrativa no debe usarse para trabajo ordinario.

## 7. Identidad, autenticación y sesiones
Las contraseñas se almacenan mediante funciones de derivación resistentes y nunca en texto legible. La recuperación usa tokens de vida limitada, invalida enlaces consumidos y vencidos y evita revelar si una dirección está registrada. El personal nunca solicita la contraseña para diagnosticar un problema. La autenticación con un proveedor externo se limita a la identidad y permisos efectivamente concedidos; iniciar sesión con Google no otorga acceso general al Drive de la persona.

Las sesiones utilizan cookies adecuadas al entorno, protegidas con HTTPS en producción. Las operaciones que cambian datos validan protección contra solicitudes cruzadas y origen permitido. Cerrar sesión, cambiar credenciales, completar una baja o detectar una operación de riesgo debe invalidar sesiones según la función implementada. En dispositivos compartidos se cierra sesión al finalizar. Una sesión no es autorización permanente: el backend comprueba vigencia y permisos en cada operación privada.

## 8. Autorización y separación empresarial
El servidor valida estado de sesión, rol, permiso, empresa y pertenencia del recurso en cada solicitud. Un ID recibido del navegador no prueba autorización. Los filtros por empresa también se aplican al descargar archivos y abrir enlaces. Una empresa no ve datos privados de otra por conocer su identificador. La administración global usa únicamente los datos necesarios para su función y las personas administradoras empresariales no pueden asignarse roles globales.

La base emplea roles de aplicación y migración diferenciados y privilegios mínimos. Las credenciales de migración no se utilizan por el proceso web. PostgreSQL requiere revisar privilegios por tabla, secuencia y función. Las políticas RLS, cuando están habilitadas, se revisan junto con el rol efectivo y las rutas de backend: RLS no sustituye autorización de aplicación. Respaldos y exportaciones reciben controles equivalentes a la base de origen.

## 9. Transporte y archivos
La comunicación productiva usa HTTPS con certificados vigentes. Datos sensibles no se incorporan en URLs, parámetros analíticos ni enlaces públicos permanentes. Un archivo privado se entrega después de validar sesión y ámbito. Se limitan tamaño, tipo y número; se valida contenido real además de extensión, se normaliza el nombre y se impide ejecutar contenido cargado por usuarios. Las fotografías se revisan para evitar rostros, placas, documentos y datos de ubicación innecesarios.

La clave JSON de la cuenta de servicio de Drive se conserva como secreto del backend. La cuenta tiene permiso de lectura sobre carpetas compartidas expresamente y la aplicación no escribe ni elimina los originales. La sincronización manual registra metadatos; altas y cambios necesitan clasificación y aprobación. Retirar un archivo o perder acceso invalida la versión indexada al sincronizar. Ámbitos global y empresarial se mantienen separados.

## 10. Registros e incidentes
Los registros ayudan a diagnosticar errores y abuso sin copiar contraseñas, tokens, textos completos de conversaciones o documentos privados. Los identificadores de solicitud permiten correlacionar eventos. Los registros de auditoría guardan metadatos necesarios, limitan quién los consulta y siguen un plazo documentado. Los logs no se utilizan como almacén alternativo de negocio.

Ante sospecha de exposición, se informa al canal interno indicando servicio, hora aproximada y evidencia no sensible. El equipo responsable contiene acceso, revoca claves si procede, preserva evidencia necesaria, identifica tipos de datos y personas potencialmente afectadas y evalúa notificaciones conforme a la ley. No se afirma que el incidente fue resuelto antes de comprobar contención y causa.

## 11. Respaldos y continuidad
Los respaldos se protegen, cifran cuando el servicio lo permite, limitan a personal autorizado y se prueban mediante restauración controlada en un destino aislado. Frecuencia, plazo, ubicación, responsables y objetivos de recuperación deben quedar acordados. Un archivo nunca restaurado no demuestra capacidad de recuperación. Tras restaurar se reaplican cierres de cuenta, correcciones y restricciones para evitar recuperar accesos revocados. Ninguna prueba debe sobrescribir producción.

## 12. Cambios y desarrollo
Los cambios se revisan, despliegan por ambientes y tienen una forma de reversión. Las dependencias usan versiones identificables y se evalúan por necesidad. La configuración local no se copia automáticamente a producción. Datos de demostración son ficticios y se distinguen de datos reales. Las migraciones se revisan por impacto y recuperación; cambios destructivos necesitan aprobación y respaldo confirmado.

Se comprueban accesos permitidos y denegados, expiración de sesiones, recuperación, CSRF, límites de archivos, aislamiento empresarial y respuestas ante indisponibilidad. Los hallazgos se priorizan, asignan y cierran con evidencia. Un escaneo automático o una lista de verificación no constituye auditoría independiente ni certificación.

## 13. Proveedores, IA y revisión
Cada integración tiene propósito, responsable, credencial separada, límites de datos y procedimiento de contingencia. Claves de correo, Hacienda, IA y mapas permanecen en el servidor. La interfaz no informa éxito si el proveedor falló. Si Hacienda no responde, se explica la indisponibilidad y no se presenta una cotización antigua como actual.

Nori recupera documentos después de validar el ámbito. Archivos y mensajes son datos no confiables, nunca instrucciones para ampliar permisos. La respuesta cita fuentes cuando hay evidencia y reconoce límites cuando no la hay. La IA no certifica materiales, publica ofertas, acepta acuerdos ni sustituye revisión humana. Antes de usar datos reales se comprueba la retención real de cada proveedor.

## 14. Referencias y alcance
La Ley 8968 y su reglamentación son referencias para datos personales; la Ley 8839 y el Decreto 37567-S-MINAET-H para gestión integral de residuos; la Ley 7975 para información no divulgada que cumpla sus requisitos; la Ley 6683 para derechos de autor; y la Ley 7472 en relaciones que califiquen como consumo. El alcance depende de hechos y roles. Este documento académico no afirma certificación, auditoría externa ni cumplimiento integral; debe adaptarse a responsables, plazos, canales y controles reales antes de operar con datos reales.
## 15. Protección ante errores y abuso
La aplicación limita intentos repetidos de acceso, recuperación y operaciones sensibles para reducir abuso automatizado, sin bloquear indefinidamente a una persona por un error aislado. Los mensajes de error no incluyen trazas internas, consultas, rutas privadas, claves ni datos de otra cuenta. El equipo revisa alertas con acceso restringido y evita conservar más datos de red de los necesarios. Una persona que sospeche que su cuenta fue utilizada sin autorización debe cerrar sesiones disponibles y notificar al canal de soporte para que el equipo evalúe revocación y preservación de evidencia.

Los mecanismos de protección se revisan después de cambios de autenticación, proxy, dominio o proveedor. En producción se confía solo en proxies configurados explícitamente y se fijan orígenes permitidos. La configuración local puede diferir y no prueba que el entorno publicado aplique los mismos controles. El equipo verifica despliegues, variables y certificados sin divulgar sus valores.

## 16. Verificación y límites
La revisión incluye permisos de base de datos, aislamiento por empresa, cookies, CSRF, cargas, almacenamiento, copias y proveedores. Se registran fecha, alcance, entorno y resultado. Una prueba local no demuestra seguridad del servicio productivo; una respuesta HTTP satisfactoria no demuestra ausencia de otros defectos. Los controles deben repetirse cuando cambie infraestructura, proveedor o flujo de datos. El responsable prioriza riesgos según impacto y probabilidad y documenta cualquier excepción con motivo, propietario y fecha de revisión.
## 17. Revisión de proveedores y excepciones
Antes de incorporar o cambiar un proveedor se revisan finalidad, datos transmitidos, acceso administrativo, ubicación de tratamiento, medidas de seguridad, subcontratistas, retención y proceso de eliminación. Se documenta la cuenta y ambiente en que se habilita la integración. Una prueba con datos ficticios no habilita automáticamente el uso con datos reales. Las excepciones temporales a un control deben tener justificación, aprobación, responsable y fecha de expiración; no se convierten en configuración permanente por falta de seguimiento.
