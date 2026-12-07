# ADR 0031 — Botón Google directo y presentación del acceso

Fecha: 2026-12-04
Estado: cambio visual solicitado por el responsable; prueba real del selector pendiente.

Sustituye la preparación manual del botón descrita en ADR 0030, que se conserva
como decisión histórica. El responsable reporta doble botón y pantalla negra.

- Un solo botón oficial GIS, texto signin_with localizado, blanco con borde,
  ancho acotado al formulario y logo oficial. No se copia ni modifica el iframe.
- Con Google habilitado, cargar SDK al mostrar el control en acceso, registro o
  perfil. Esto reemplaza la carga tras un primer click. No se carga en las demás
  páginas ni si Google está deshabilitado. No se inicia sesión automáticamente.
- Nonce, cookies, CSRF, vinculación y permisos del ADR 0030 permanecen. Renovar
  el desafío antes de vencer; cancelar callbacks de componentes desmontados.
  El límite de emisión pasa a al menos 30/15 minutos para soportar recargas;
  el límite de validación de acceso conserva su configuración existente.
- Formulario de acceso centrado y compacto, con separación entre Google y
  correo/contraseña, respetando fuentes y colores. Estados locales de error y
  reintento, sin modal o capa negra de la aplicación.
- Vite local/preview declara COOP same-origin-allow-popups para compatibilidad
  con el flujo popup. Producción continúa pendiente, sin despliegue ni cambios
  a TLS, validación de identidad o cookies.

No se consiguió observar el selector real: control del navegador detenido al
no poder determinar su URL con seguridad. La pantalla negra reportada no tiene
causa confirmada y no se declara resuelta mediante pruebas con SDK ficticio.
Solicitar nueva comprobación del responsable tras reiniciar frontend.

Fuentes: [botón oficial](https://developers.google.com/identity/gsi/web/reference/js-reference),
[configuración y COOP](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
