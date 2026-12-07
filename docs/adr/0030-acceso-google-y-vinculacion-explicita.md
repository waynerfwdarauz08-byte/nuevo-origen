# ADR 0030 — Acceso con Google y vinculación explícita

Fecha: 2026-12-04
Estado: autorizado por el responsable; prueba real pendiente de configurar Google.

Se amplía el acceso actual mediante Google Identity Services. El responsable
todavía no tiene proyecto/cliente OAuth y solicita preparar el código y la guía.
No se modifica el proveedor de IA, no se integra Gmail/Drive ni se despliega.

- Cliente OAuth web configurado exclusivamente con GOOGLE_CLIENT_ID en backend.
  Vacío mantiene la función desactivada y oculta su botón. El identificador es
  público; este flujo no requiere secreto de cliente ni contraseña de Gmail.
- SDK oficial cargado solo tras acción expresa. Sin One Tap o selección
  automática. El backend usa google-auth-library para verificar firma, emisor,
  audiencia y vencimiento; exige correo verificado Gmail o Workspace, nonce y
  destinatario autorizado. El usuario se identifica por `sub`, no por el correo.
- Nonce aleatorio de 256 bits en cookie HttpOnly/SameSite y memoria del SDK;
  solo su hash persiste. Diez minutos de vigencia, finalidad y titular cuando
  corresponde. Registro o acceso exitosos consumen el desafío bajo bloqueo SQL.
  La consulta previa para completar registro no crea sesión ni lo consume.
- Registro nuevo reutiliza empresa/usuario/función empresarial/políticas y
  consentimiento opcional en una transacción que incluye identidad y auditoría.
  Se conserva una contraseña propia para las operaciones sensibles existentes;
  no es la contraseña de Google. No hay registro social incompleto persistido.
- Cuenta existente: autenticarse antes y confirmar contraseña para vincular
  Google desde el perfil; mismo correo de acceso, sin fusionar por coincidencia.
  No se asignan funciones, empresas ni roles globales desde el navegador.
  Las invitaciones conservan su aceptación y validaciones actuales.
- Desvincular exige contraseña y confirmación; revoca las otras sesiones de la
  cuenta. La sesión actual y el acceso por contraseña permanecen disponibles.
  No se revoca el consentimiento de Google en su cuenta externa por suposición.
- Las sesiones son las actuales de Nuevo Origen, con permisos recargados desde
  SQL. Usuario/empresa inactivos no recuperan acceso mediante Google. El logout
  cierra Nuevo Origen; no cierra la cuenta de Google en otros sitios.
- Sin tokens Google persistidos, secretos en localStorage, solicitudes de acceso
  a correo/Drive o contenido empresarial enviado a Google. Auditoría solo de
  vínculo/desvínculo, sin credenciales. Exportación propia incluye proveedor y
  fecha de vínculo, sin identificador externo. Conservación definitiva pendiente.

Migración aditiva `20261204000100-acceso-google.js`: identidades_google y
desafios_google, FK, unicidad por sujeto/usuario, CHECK de finalidad e índice de
vencimiento. Recuperación por respaldo previo; down no elimina tablas por defecto.
Las pruebas con SDK/identidades ficticias no acreditan una conexión real.

Fuentes: [configuración oficial](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid),
[verificación oficial](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
