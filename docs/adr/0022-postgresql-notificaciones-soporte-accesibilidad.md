# ADR 0022 — PostgreSQL principal, notificaciones, soporte y accesibilidad

Fecha: 2026-12-03
Estado: DECISIÓN AUTORIZADA; comprobar resultados en TASKS.md

El responsable exige PostgreSQL como único motor de la aplicación y autoriza
campanita de notificaciones con indicador rojo, soporte empresarial y preferencias
de accesibilidad. Esta decisión sustituye la coexistencia operativa de ADR 0016;
los ADR anteriores se conservan como antecedentes.

- Respaldar el origen cifrado, copiar en una base PostgreSQL nueva y comparar
  todas las filas, IDs, cantidades y archivos antes de cambiar la configuración.
  Retirar el controlador y comandos MySQL de la aplicación. Detener únicamente
  la instancia aislada del proyecto; conservar sus datos inactivos para recuperación.
  No desinstalar MySQL80, modificar bases ajenas ni borrar datos por este cambio.
- Desarrollo y pruebas PostgreSQL separados. Supabase y publicación siguen
  pendientes; no se contratan servicios.
- Campanita en cabecera, contador rojo de no leídas, ventana accesible con
  paginación, lectura explícita e historial. Actualización periódica, sin fingir
  WebSockets ni correo. Los avisos siguen siendo privados de cada destinatario.
- Soporte separado de mensajes comerciales y moderación: miembros activos
  consultan los casos de su empresa; administración de plataforma con permiso
  plataforma.configurar atiende todos. Moderación no recibe acceso automático.
  Categoría, asunto, descripción, respuestas y estados abierto/en_atencion/
  resuelto/cerrado. Caso cerrado no admite respuestas; se permite reabrir con
  confirmación explícita. Cambios auditados sin copiar textos privados al log.
  No adjuntos, correo ni tiempos de respuesta prometidos en esta entrega.
- Accesibilidad disponible también sin sesión: tamaño de texto, contraste,
  reducción de movimiento y restablecimiento. Solo preferencias visuales en
  localStorage; nunca identidad ni tokens. Navegación por teclado y foco visible
  en controles nuevos. No sustituye evaluación integral WCAG ni lector de pantalla.
- No ampliar el alcance RAG en esta entrega: corpus real aprobado, evaluación
  semántica y Drive permanecen pendientes, sin fuentes o resultados ficticios.
