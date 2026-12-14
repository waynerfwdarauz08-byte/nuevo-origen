# Política de cookies y almacenamiento local

**Versión demo-académica-2026-12-14-v2 · PUBLICADA SOLO PARA DEMOSTRACIÓN**

## 1. Alcance

Esta política explica qué tecnologías usa Nuevo Origen en el navegador. El
entorno contiene datos ficticios y no constituye una política legal productiva.

## 2. Cookies de sesión

La sesión se conserva en una cookie HttpOnly, protegida con Secure cuando se
usa HTTPS y con SameSite conforme al entorno. El navegador no recibe el token
en una variable VITE ni se utiliza localStorage para credenciales. La cookie
se revoca al cerrar sesión, al vencer o cuando una operación de seguridad
revoca las sesiones.

## 3. Preferencias

Las preferencias de tema, idioma, espaciado, enlaces, lectura y perfil visual
pueden conservarse localmente. No contienen contraseñas, tokens, documentos,
mensajes ni datos de negocio. Pueden borrarse desde el navegador.

## 4. Terceros

OpenStreetMap puede recibir solicitudes de teselas cuando se abre un mapa.
Google puede participar en el acceso si se activa. Ninguna integración se
considera productiva sin configurar la cuenta y revisar sus condiciones.

## 5. Control

La persona puede cerrar sesión, borrar preferencias y bloquear cookies desde
el navegador. Bloquear cookies esenciales impedirá iniciar sesión. Esta versión
es ficticia y debe revisarse antes de usar datos reales.
## 6. Inventario de tecnologías y categorías

Esta demostración utiliza una cookie esencial para mantener la sesión que el servidor emite tras autenticar a la persona. La cookie contiene un token firmado de sesión y no el nombre, correo, contraseña ni contenido del chat. Está marcada HttpOnly, por lo que scripts ordinarios de la página no pueden leerla; en producción también usa Secure y el prefijo de host que exige una cookie segura con ruta raíz y sin atributo de dominio. El valor exacto y la duración dependen del entorno y de la configuración del backend.

El mecanismo CSRF usa una cookie adicional de protección y un token de solicitud obtenido desde el backend. En la configuración observada, la cookie está protegida con las opciones comunes y expira en aproximadamente una hora. El servidor vincula la prueba al nonce, la sesión y el origen permitido. Esta cookie no es una preferencia ni un identificador publicitario; permite validar que una acción que cambia datos proviene del flujo web esperado.

La interfaz conserva algunas preferencias como idioma, tema oscuro, espaciado, presentación de enlaces, lectura y perfil visual. En la implementación revisada estas opciones se guardan en almacenamiento local del navegador, no son cookies. No contienen contraseñas, tokens, datos de empresa, documentos o mensajes. Borrar los datos del sitio puede restablecerlas. Eliminar estas preferencias no cancela la cuenta ni suprime datos de PostgreSQL.

La carga de mapas puede solicitar teselas al servicio de OpenStreetMap y exponer al proveedor datos técnicos de conexión y zona visualizada. Google puede participar en una pantalla de autenticación cuando la persona elige ese método; el proveedor puede operar sus propias tecnologías al abrir su página. Esos mecanismos de terceros no son cookies propias de sesión de Nuevo Origen y se rigen también por sus avisos correspondientes.

## 7. Duración y ciclo de vida

La cookie de sesión expira al vencerse el token. El valor predeterminado de sesión configurado en backend es de ocho horas y el código limita el máximo configurable a veinticuatro horas; una configuración de entorno puede elegir un plazo inferior. Cerrar sesión solicita revocación del servidor y borra la cookie con las mismas opciones con que fue emitida. Una baja, operación de seguridad, revocación administrativa o vencimiento impide usar la sesión aunque una copia del navegador todavía exista.

La cookie CSRF se renueva cuando el servidor no encuentra un nonce válido. Su duración observada es de una hora. Una prueba CSRF también depende del origen, la sesión y la firma que calcula el backend. Si expira o no coincide, la operación puede ser rechazada y la persona deberá volver a intentar desde el sitio oficial. No se deben copiar cookies entre perfiles, navegadores o dispositivos.

Los detalles exactos de expiración son relativos al entorno: la página local, el despliegue de Render y la aplicación bajo Vercel no necesariamente usan nombres o atributos iguales. En producción se requiere HTTPS para Secure. La plataforma no renueva de forma silenciosa una sesión revocada ni garantiza que cerrar una pestaña cierre la cuenta. Cuando se comparta un dispositivo, la persona debe cerrar sesión y después cerrar el navegador.

## 8. Tecnologías que no son cookies

El almacenamiento local del navegador conserva preferencias visuales y de idioma. No es una cookie, no se transmite automáticamente en cada solicitud HTTP y no debe usarse como evidencia de aceptación legal. La aceptación de términos y privacidad se registra en backend como entidad asociada a la política y a la cuenta. La preferencia visual puede eliminarse desde los controles del navegador sin alterar esa aceptación.

La caché de navegador puede guardar temporalmente recursos estáticos como hojas de estilo, imágenes y módulos de la aplicación para acelerar su carga. La caché no equivale al historial de chat ni autoriza a compartir un recurso privado. Un archivo descargado desde Documentos puede quedar en la carpeta que la persona elija y ya no está bajo control del sitio. La persona debe revisar la privacidad del dispositivo y borrar copias descargadas cuando ya no necesite conservarlas.

La memoria de Nori se almacena en la base de datos bajo el perfil autorizado conforme a la política de privacidad; no es una cookie ni se guarda en localStorage para ofrecer el servicio. La cookie facilita autenticación, pero no contiene las respuestas de Nori, el contenido de un documento RAG ni el índice de búsqueda. Esta distinción permite explicar por qué borrar cookies puede cerrar la sesión sin borrar conversaciones guardadas en el servidor.

## 9. Elección y controles del navegador

El navegador permite inspeccionar, bloquear o borrar cookies por sitio. Bloquear todas las cookies puede impedir iniciar sesión, conservar la sesión entre solicitudes, completar formularios protegidos o realizar acciones que requieren CSRF. No existe una cookie de seguimiento opcional necesaria para usar la cuenta que la persona deba aceptar por separado en la implementación revisada. Si en el futuro se introduce analítica, publicidad, preferencias remotas u otra tecnología no esencial, esta política deberá actualizarse antes de activarla y describir finalidad, proveedor, duración y mecanismo de control.

La persona puede borrar datos locales del sitio desde las preferencias del navegador, abrir una ventana privada o utilizar otro dispositivo. Esto puede cerrar sesión, eliminar preferencias, invalidar la prueba CSRF disponible o provocar que tenga que ingresar de nuevo. No borra la información ya guardada en el backend, no revoca automáticamente una sesión que siga vigente en el servidor y no resuelve una solicitud de eliminación de cuenta. Para revocar una cuenta debe usarse el control de seguridad correspondiente.

Al usar una computadora compartida, la persona debe cerrar sesión, cerrar todas las ventanas del perfil y evitar guardar contraseñas en el navegador si otras personas tienen acceso a él. La configuración “recordarme” o sincronización del navegador puede copiar información al perfil del proveedor del navegador según sus opciones. La plataforma no controla esas preferencias del dispositivo.

## 10. Solicitudes externas y privacidad de red

Cuando se carga una página, el servidor recibe datos técnicos necesarios para responder a la conexión. Al consultar un mapa, el navegador puede comunicarse directamente con el servidor de teselas y enviar dirección IP, agente de usuario y región aproximada de la vista del mapa. La solicitud de Hacienda se hace desde el backend a su API pública; el navegador no necesita enviar sus cookies a Hacienda para consultar una tasa. Google recibe datos cuando el usuario decide utilizar el acceso con Google.

La composición exacta de las solicitudes puede cambiar si se actualizan dependencias, proveedores o rutas. El responsable técnico debe revisar las llamadas de red tras cambios de infraestructura y actualizar este documento si una nueva integración recoge identificadores, cookies o parámetros con datos personales. No se deben colocar identificadores privados, dirección exacta o información personal en parámetros de URL cuando no sean necesarios, porque los URL pueden copiarse, guardarse en el historial o aparecer en registros técnicos.

## 11. Errores y diagnóstico

Si una persona no puede entrar, primero puede permitir cookies para el dominio oficial, recargar la página y probar un acceso nuevo. Si el error CSRF persiste, debe reiniciar el flujo desde la página de Nuevo Origen; no debe reutilizar un enlace de origen no confiable. En caso de problemas, soporte puede pedir navegador, sistema, hora aproximada, página y pasos para reproducir. No debe solicitar valores de cookies, contenido del portapapeles, contraseñas ni archivos de almacenamiento del navegador.

Los mensajes visibles deben explicar si la sesión venció, el origen no es aceptado o el servicio no está disponible sin revelar el token ni otros datos secretos. Las capturas para soporte deben ocultar nombre, correo, empresa, direcciones y pestañas personales si no son necesarias. La persona puede describir el tipo de aviso y su código de solicitud, no copiar credenciales de DevTools.

## 12. Estado y referencias

Esta política se limita a las cookies y tecnologías locales comprobadas en la aplicación al preparar esta versión. No declara una auditoría exhaustiva de cada extensión, proveedor, navegador o librería; tampoco afirma que los servicios externos no usen cookies propias. Si se incorpora analítica, publicidad o un nuevo proveedor de identidad, se debe revisar el inventario y las obligaciones aplicables antes de activar la integración.

El marco de privacidad que debe revisarse para uso real incluye la Ley N.º 8968 y el Decreto Ejecutivo N.º 37554-JP, además de los avisos de cada proveedor y las normas que correspondan a la relación. Estas referencias no constituyen una conclusión jurídica sobre consentimiento para cookies ni sustituyen el análisis del tratamiento concreto.

- Ley N.º 8968: https://pgrweb.go.cr/DOCS/NORMAS/1/VIGENTE/L/2010-2019/2010-2014/2011/1153F/DCEF7.HTML
- Decreto Ejecutivo N.º 37554-JP: https://formatos.inamu.go.cr/SIDOC/DOCS/decreto_37554jp.pdf
