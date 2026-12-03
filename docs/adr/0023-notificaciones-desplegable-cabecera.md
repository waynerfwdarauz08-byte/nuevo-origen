# ADR 0023 — Notificaciones en cuadro desplegable

Fecha: 2026-12-03
Estado: DECISIÓN AUTORIZADA por aclaración del responsable

El responsable solicita que notificaciones no se presente como módulo separado
ni ventana central. Esta decisión sustituye la presentación modal e historial
en pantalla independiente de ADR 0022; conserva persistencia, permisos y API.

- Cuadro no modal anclado junto a la campanita, sin oscurecer o bloquear la página.
- Contador rojo de no leídas, lectura explícita y paginación dentro del cuadro.
- Cierre con la campanita, botón cerrar, clic afuera o Escape. Controles con
  etiquetas y relación accesible entre botón y cuadro; ancho limitado al viewport.
- Retirar la página independiente y su enlace. La URL anterior se redirige al
  espacio privado con el cuadro abierto, para no romper referencias históricas.
- Usar Popover API nativa. Verificar navegadores objetivo antes de publicación;
  el alcance visual ejecutado se registra en TASKS.md, sin certificar todos ellos.
