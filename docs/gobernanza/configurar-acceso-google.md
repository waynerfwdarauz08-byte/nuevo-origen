# Activar acceso con Google — configuración local pendiente

El código está preparado. Sin cliente OAuth, Google permanece desactivado.
No se ha probado todavía un acceso con una cuenta Google real.

## 1. Crear la aplicación en Google

1. Abrir [Google Cloud Console](https://console.cloud.google.com/) con tu cuenta.
2. Crear o seleccionar un proyecto propio para el entorno de desarrollo.
3. En Google Auth Platform, completar Branding y Audience según corresponda.
   Usar Nuevo Origen como nombre y un correo de contacto que controles. Si el
   proyecto queda limitado a pruebas, autorizar las cuentas de prueba en su consola.
4. En Clients, crear un cliente de tipo **Web application / Aplicación web**.
5. En **Authorized JavaScript origins**, registrar el origen exacto del frontend
   que vas a abrir, incluido el puerto: normalmente `http://127.0.0.1:5173`.
   Para localhost, Google indica registrar `http://localhost` y
   `http://localhost:5173`; no intercambiar hostnames sin ajustar APP_ORIGINS del
   backend. No agregar rutas como /acceso ni comodines.
6. Este flujo usa callback JavaScript/popup: no requiere inventar una ruta de
   redirección ni habilitar APIs Gmail o Drive. Identidad básica (openid, email,
   profile), sin permisos adicionales. La publicación y verificación que Google
   eventualmente solicite se resuelven antes del uso productivo.
7. Copiar únicamente **Client ID / ID de cliente**, terminado en
   `.apps.googleusercontent.com`. No copiar un secreto de cliente ni contraseña.

Referencia consultada: [configuración oficial de Google Identity Services](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
No inventar URLs productivas, publicar borradores de políticas como definitivos
ni introducir datos personales en la documentación del repositorio.

## 2. Guardar el identificador localmente

Desde PowerShell:

```powershell
cd "C:\Users\FWD8D\OneDrive\Desktop\Nuevo Origen\backend"
npm run google:configure
```

Pegar el ID de cliente cuando el comando lo solicite. Se actualiza únicamente
GOOGLE_CLIENT_ID en backend/.env; otras variables se conservan. No enviar el
archivo .env por chat ni versionarlo. Vacío desactiva la integración.

Reiniciar backend en esa carpeta:

```powershell
npm run dev
```

En otra terminal:

```powershell
cd "C:\Users\FWD8D\OneDrive\Desktop\Nuevo Origen\frontend"
npm run dev
```

Abrir `http://127.0.0.1:5173/acceso`. El botón aparece solo cuando backend tiene
el cliente configurado. Según ADR 0031, el SDK se carga al mostrar el control;
usar directamente el botón oficial Iniciar sesión con Google. No depende de una variable
VITE_* ni hay credenciales de Google dentro del código fuente del frontend.

## 3. Comprobaciones reales pendientes del responsable

- Cuenta existente: iniciar con contraseña; en el perfil, Acceso con Google,
  confirmar contraseña de Nuevo Origen y elegir Google con el mismo correo.
  Cerrar sesión y entrar nuevamente mediante Google; revisar empresa y funciones.
- Cuenta nueva: elegir Google, completar empresa, contraseña propia, aceptaciones
  y consentimiento opcional sin premarcar. Solo crea administración empresarial.
- Si el correo ya tiene cuenta, usar el proceso de vinculación. No se crean dos
  cuentas ni se incorpora una persona automáticamente a una empresa existente.
- Cancelar el selector y reintentar, renovar un desafío vencido, recargar antes
  de completar registro y comprobar que se pide Google otra vez. La credencial
  temporal no se guarda en URL, historial ni almacenamiento del navegador.
- Desvincular con contraseña y confirmación: otras sesiones deben cerrarse y
  debe mantenerse el acceso por contraseña. No equivale a eliminar la cuenta.
- Verificar bloqueo de ventanas, teclado, nombres accesibles, español/inglés y
  anchos 360/768/1440 con el SDK real; la prueba con SDK ficticio no lo sustituye.

Para producción faltan proyectos/dominios reales, HTTPS, revisión de CSP y COOP
para ventanas Google, cookies/proxy, contacto y políticas aprobadas. Continúa el
bloqueo productivo actual; preparar Google local no autoriza desplegar.
