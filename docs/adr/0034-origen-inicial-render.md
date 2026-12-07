# ADR 0034 — Origen inicial del backend en Render

Estado: aceptado. Fecha: 2026-12-07.

## Contexto

ADR 0033 exige orígenes HTTPS exactos en producción. La URL definitiva del
frontend Vercel se conoce después de crear ese proyecto, mientras Render
necesita iniciar el backend antes para proporcionar su URL. Inventar un
dominio o relajar la validación impediría comprobar la configuración real.

## Decisión

Si `APP_ORIGINS` está vacío, `NODE_ENV=production` y Render marca el entorno
con `RENDER=true`, el backend admite exclusivamente el valor exacto de
`RENDER_EXTERNAL_URL` suministrado por Render, con forma
`https://<nombre>.onrender.com`. Rechaza otros hosts, rutas, credenciales,
puertos y HTTP. Si `APP_ORIGINS` tiene valor, ese valor explícito prevalece y
mantiene las validaciones previas. Los secretos de sesión y proxy siguen
siendo obligatorios. No se habilitan orígenes Vercel desconocidos.

Este mecanismo permite comprobar la salud del backend en la fase inicial;
no acredita registro, correo, acceso de usuarios ni publicación completa.
Antes del recorrido público se configura `APP_ORIGINS` con el dominio real de
Vercel, y se comprueban los enlaces de invitación y recuperación.

## Evidencia y límites

Prueba automatizada de origen asignado, preferencia del valor explícito y
rechazo de variantes inseguras. La URL y los recursos reales de Render aún
requieren verificación. Los ADR aceptados anteriores se conservan.
