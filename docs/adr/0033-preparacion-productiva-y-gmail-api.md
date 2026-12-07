# ADR 0033 — Preparación productiva y Gmail API

Fecha: 2026-12-04. Estado: aceptado para preparación por el responsable.
No acredita publicación, recursos creados ni aprobación de políticas.

## Decisión

El responsable solicita producción, conserva Vercel/Render/Supabase, elige
inicialmente servicios gratuitos y confirma que aún no tiene proyectos creados.
Autoriza conservar Gmail mediante su API HTTPS con `gmail.send`, sin lectura
de mensajes. Amplía ADR 0032; conserva el SMTP local mientras no se configure
el transporte nuevo. No se reescriben ADR anteriores.

- API del mismo origen mediante proxy Vercel, secreto solo en servidores,
  IP validada y límites persistentes en PostgreSQL. Multipart conserva su límite
  de 5 MiB por rewrites CDN separados del límite de 4 MB del middleware; mantiene
  sesión, CSRF, autorización y límites por usuario.
- Supabase PostgreSQL con CA/nombre verificados, puerto 5432 directo o pooler
  de sesión. Rol de ejecución separado del operador de migraciones. Preparar
  RLS y revocar acceso directo público; verificar en destino antes de publicar.
- Archivos Supabase Storage privados, entregados mediante autorización backend,
  sin fallback al disco efímero. Desarrollo mantiene almacenamiento local.
  Migrar datos/archivos requiere respaldo e integridad; no se ejecuta aún.
- Gmail OAuth del remitente separado del acceso Google empresarial, con
  consentimiento, PKCE/state y credenciales privadas. Reutiliza cola cifrada.
  Configurar no demuestra recepción ni estado productivo de Google OAuth.
- E5 conserva revisión fijada y ejecución offline. Pesos preparados en servidor,
  sin depender del equipo local. Medir capacidad antes de habilitar RAG.

## Condiciones pendientes

No prometer disponibilidad continua con planes gratuitos. Render suspende por
inactividad y no conserva cargas locales. Vercel Hobby es personal no comercial;
revisar encaje académico antes de operación comercial. La inferencia local E5
midió pico de 504 MiB sin Express completo: no acredita capacidad en Render
Free de 512 MB. Resolver recursos antes de declarar todo operativo.

Publicación condicionada a recursos exclusivos, secretos nuevos, migraciones y
seguridad verificadas, entrega real de correo, pruebas HTTPS y recuperación de
respaldos. Siguen pendientes políticas definitivas, conservación, corpus real,
calidad de agentes y n8n. No purgar datos ni simular cumplimiento.

Ver [procedimiento y fuentes](../gobernanza/despliegue-produccion.md).
