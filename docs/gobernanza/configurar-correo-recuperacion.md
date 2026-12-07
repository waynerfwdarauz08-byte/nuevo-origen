# Recuperación por correo

Actualización 2026-12-04: el responsable configuró Gmail SMTP local y reportó
funcionamiento del flujo; evidencia manual en TASKS.md. Para Render Free autorizó
preparar **Gmail API HTTPS**, solo envío, según ADR 0033. Ver
[guía productiva y autorización OAuth](despliegue-produccion.md#gmail-api-autorización-del-remitente).
El procedimiento SMTP siguiente se conserva como referencia local; no es la
configuración productiva de Render. Los pendientes históricos se leen con esta
actualización, sin atribuir la validación reportada al agente.

Estado: servicio y remitente pendientes de elección/configuración. No se envió
correo real ni se verificó bandeja de entrada. Google para iniciar sesión no es
un servicio de envío y su Client ID no sirve como clave SMTP.

## Lo que tenés que obtener

De un servicio de correo elegido por el responsable:

- Servidor SMTP y puerto 465 (TLS) o 587 (STARTTLS obligatorio).
- Usuario y credencial SMTP específica del servicio.
- Remitente autorizado y las comprobaciones de dominio que indique el proveedor.

No ingresar la contraseña habitual de Gmail ni compartir claves en el chat.
Un proveedor puede requerir una credencial de aplicación u otro mecanismo;
revisar sus instrucciones oficiales después de elegirlo. No se contrató ninguno.

## Configuración, cuando ya tengas esos datos

Desde PowerShell:

```powershell
cd "C:\Users\FWD8D\OneDrive\Desktop\Nuevo Origen\backend"
npm run mail:configure
```

El asistente pregunta los datos; la credencial se introduce oculta. Genera una
clave local de cifrado y conserva la existente si ya había una. Guarda únicamente
las variables de correo en backend/.env, conservando Google, IA y PostgreSQL.
No manda mensajes durante la configuración. No enviar .env por chat ni Git.

Reiniciar backend y verificar la conexión:

```powershell
npm run mail:check
npm run dev
```

mail:check comprueba TLS/autenticación sin enviar correo. Si el backend ya está
corriendo, detener esa terminal con Ctrl+C antes de reiniciarlo. No iniciar dos
servidores en el mismo puerto. Una conexión verificada no acredita remitente ni
entrega real; estas comprobaciones siguen pendientes.

## Prueba manual pendiente

1. Abrir `http://127.0.0.1:5173/recuperacion` y solicitar un enlace para una cuenta
   propia de prueba. La respuesta es genérica y no afirma que el correo ya llegó.
2. Con backend en ejecución, el worker revisa trabajos cada diez segundos. Revisar
   bandeja de entrada/spam; no pegar el enlace recibido en el chat.
3. Abrir el enlace, escribir y repetir una nueva contraseña. Mostrar/ocultar es
   opcional. Debe eliminarse el token de la barra y no guardarse en el navegador.
4. Confirmar acceso con la contraseña nueva y cierre de sesiones anteriores.
5. Reabrir el mismo enlace: debe rechazarse por uso único. Probar otro vencido.
6. Solicitar con un correo inexistente: misma respuesta, sin revelar existencia.

Desactivar con mail:configure respondiendo sin activar y reiniciar backend.
Se conservan credenciales y clave, para no inutilizar trabajos pendientes. La
interfaz entonces ofrece Google previamente vinculado o ayuda administrativa;
no muestra un envío exitoso ni crea cuentas de prueba en desarrollo.

## Operación y límites

Cola cifrada en PostgreSQL, máximo tres intentos, enlace estable en reintentos,
cinco minutos entre nuevos enlaces por cuenta y descartes si ya se usó/revocó.
No purgar la cola o cambiar MAIL_OUTBOX_KEY sin recuperación planificada.
Los fallos se guardan como código genérico, nunca contenido/credenciales SMTP.
SMTP puede aceptar un mensaje sin que llegue a la bandeja de entrada, y una caída
tras aceptar puede producir duplicados. Probar rebotes, reputación, dominio,
monitoreo y capacidad antes de producción. No hay despliegue autorizado aquí.
