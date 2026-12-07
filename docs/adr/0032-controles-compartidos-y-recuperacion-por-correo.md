# ADR 0032 — Controles compartidos y recuperación por correo preparada

Fecha: 2026-12-04
Estado: autorizado; proveedor SMTP y entrega real pendientes.

El responsable solicita mejorar botones de toda la aplicación y recuperación
de cuenta/contraseña. Confirma que no tiene servicio de correo y solicita preparar
el código y una guía. No se elige proveedor ni se despliega.

- Estilos compartidos para botones principales, secundarios/outline, peligro,
  enlaces de acción, foco, estados deshabilitados y áreas táctiles. Corregir
  colisiones de hover y tema oscuro conservando logo, fuentes, paletas y diseño.
  No equivale a revisar manualmente todas las pantallas o certificar accesibilidad.
- Campo de contraseña reutilizable con mostrar/ocultar y nombre accesible;
  recuperación/restablecimiento con estados claros y sin mostrar envíos ficticios.
- SMTP configurable con Nodemailer, desactivado por defecto. TLS obligatorio,
  validación de certificados y tiempos acotados; sin logging de protocolo, acceso
  a archivos remotos ni datos empresariales dentro del mensaje de recuperación.
- Cola SQL con dirección y enlace cifrados AES-256-GCM mediante clave independiente
  fuera de Git. La respuesta pública se emite tras encolar para cualquier correo
  válido, sin consultar si existe cuenta. CSRF y límite de intentos se conservan.
- Worker del backend procesa solo si correo habilitado: resuelve cuentas activas,
  verifica empresa, genera token aleatorio y guarda su hash en TokenAccion. Uso
  único, una hora, cierre de sesiones y revocación mediante mecanismo existente.
- Bloqueo/lease evitan procesamiento normal simultáneo; hasta tres intentos con
  el mismo enlace y Message-ID, pausa creciente y enfriamiento por usuario. No se
  promete exactamente una entrega: un fallo tras aceptación SMTP puede causar
  duplicado. SMTP aceptado tampoco acredita recepción en bandeja de entrada.
- Cifrado temporal retirado después de aceptación SMTP, descarte o fallo final.
  Se conserva metadata de cola; no se purgan datos de negocio ni se aprueban plazos
  definitivos. Respaldar la clave cifrada por un mecanismo autorizado antes de
  producción; rotarla sin plan puede impedir procesar trabajos pendientes.
- Sin configuración, interfaz ofrece alternativas reales: acceso Google previamente
  vinculado o ayuda administrativa, sin recoger una solicitud como si fuera envío.
  Entrega manual existente sigue limitada a administración autorizada en desarrollo.

Migración aditiva `20261204000200-correo-recuperacion.js`: correos_recuperacion,
FK, CHECK de estados/intentos e índice. No reinicios o eliminaciones de bases.
ADR 0012 se amplía con el mecanismo preparado, sin reescribir la decisión aceptada.

Pendientes: proveedor/remitente, contacto y políticas aprobadas, configuración,
entrega real, SPF/DKIM/DMARC según proveedor, supervisión y capacidad productivas.
Las pruebas utilizan transporte ficticio y datos exclusivos de pruebas.

Referencia: [SMTP de Nodemailer](https://nodemailer.com/smtp).
