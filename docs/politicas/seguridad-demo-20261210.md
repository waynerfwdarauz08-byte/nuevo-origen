# Política de seguridad

**Versión demo-académica-2026-12-10 · PUBLICADA SOLO PARA DEMOSTRACIÓN**

## Controles de acceso

Cada solicitud privada valida sesión, función, empresa y pertenencia del
recurso. Ocultar botones no reemplaza autorización. Las sesiones usan cookies
protegidas y pueden revocarse. Las contraseñas se almacenan como hashes
seguros; no se guardan en localStorage ni se muestran en logs.

## Datos y secretos

Las claves viven en variables privadas del backend. El frontend no recibe
tokens de proveedores. Los mensajes de error se depuran y no revelan si una
cuenta existe. Las consultas usan validación y parámetros para reducir
inyección y asignación masiva.

## Aplicación

PostgreSQL es el motor operativo. Migraciones son aditivas y se prueban en
entornos separados. Los respaldos son restringidos y se prueban en una base
nueva, nunca sobre el origen.

## Incidentes

Un incidente se registra con fecha, alcance, actor técnico, contención y
revisión. No se copian contraseñas, tokens ni textos privados en auditoría.
Las sesiones comprometidas se revocan y las credenciales afectadas se rotan.

Esta versión describe la demostración; no certifica cumplimiento, cifrado por
campo ni seguridad absoluta.
