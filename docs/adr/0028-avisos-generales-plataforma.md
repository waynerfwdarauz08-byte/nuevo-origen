# ADR 0028 — Avisos generales desde administración de plataforma

Estado: aceptado. Fecha: 2026-12-03.

## Autorización

El responsable autoriza que administración publique avisos para todas las cuentas
registradas, como cambios visuales o mantenimiento. Amplía RF-18 por instrucción
actual y conserva ADR 0023: las personas reciben los avisos en la campanita,
sin módulo de lectura independiente. No autoriza correo ni anuncios a visitantes.

## Comportamiento

- Solo cuenta global activa con función administrador_plataforma y permiso
  plataforma.configurar puede listar/crear/editar/publicar/retirar avisos.
  Moderación y administraciones empresariales no heredan esa capacidad.
- Borradores con título, mensaje de texto y vencimiento opcional. Vista previa y
  confirmación explícita antes de publicar. La publicación es inmediata, no
  programada; queda registrada su fecha real. Fechas se almacenan UTC y la interfaz
  indica que la entrada usa hora del dispositivo.
- Solo se editan borradores. Publicados son inmutables: retirar y crear otro para
  corregir contenido sin cambiar silenciosamente un aviso ya leído. Versiones
  previenen publicación de una vista previa obsoleta.
- Aviso vigente: publicado, fecha de publicación alcanzada y no vencido/retirado.
  Disponible para toda cuenta autenticada, incluidas cuentas incorporadas o
  reactivadas mientras esté vigente; no solo quienes estaban al publicarlo.
- Entrega por interfaz al consultar el feed, usando INSERT SELECT y unicidad por
  usuario/canal/evento. No hay fanout a correos ni consultas de datos empresariales
  para destinatarios. La lectura es individual y persistida en notificaciones.
- La campanita incluye título/mensaje/fechas y contador existente. Contenido
  renderizado como texto, sin HTML ejecutable. Actualización por consulta periódica
  y al abrir; no se promete recepción instantánea con WebSockets.
- Retiro/vencimiento excluyen aviso y contador en la siguiente consulta. Filtrar
  vigencia también al marcar lectura; no borrar historial ni exponer borradores.
- Gestión transaccional con bloqueo administrativo, revalidación de autorización,
  sesión y auditoría. Reintentos de creación/publicación/retiro no duplican eventos.
  Auditoría conserva acción/actor/fecha/versión y motivo de retiro, no copia mensajes.

## Persistencia y límites

Migración aditiva PostgreSQL 20261203000200-avisos-plataforma: tabla
avisos_plataforma, FK nullable notificaciones.aviso_id, restricciones e índices.
No se reinician bases ni se modifican usuarios o notificaciones anteriores.
Sin borrado automático; reversión destructiva requiere decisión y respaldo.

Se conserva diseño, acceso y navegación actuales. Publicación programada, correo,
audiencias segmentadas y avisos públicos quedan fuera de esta entrega. La revisión
manual del responsable y accesibilidad con lector/otros navegadores permanecen
pendientes aunque pasen las pruebas automatizadas.
