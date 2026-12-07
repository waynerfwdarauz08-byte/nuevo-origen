# Storage privado de Supabase

Actualizado 2026-12-07. Amplía la operación de ADR 0033 sin sustituirlo.
Bucket privado y acceso autenticado verificados; carga/descarga de archivos
reales y traslado de originales todavía pendientes. La página local conserva
su almacenamiento local. Ver TASKS.md para evidencia y límites.

## Configuración privada

Usar backend/.env.production, ignorado por Git. Completar previamente:

- STORAGE_PROVIDER=supabase.
- SUPABASE_URL: origen HTTPS del proyecto elegido, sin rutas ni query.
- SUPABASE_PRIVATE_BUCKET: nombre exacto del bucket privado.
- DB_HOST y DB_USER: destino productivo ya verificado, coherente con el proyecto.

En Supabase: Project Settings → API Keys → Secret keys. Copiar una clave que
empiece con sb_secret_; no usar Publishable key, contraseña PostgreSQL, secreto
Google OAuth ni JWT signing key. No generar/rotar otras claves por este trámite.
La clave secreta es privilegiada: solo se entrega al backend y nunca al navegador,
variables VITE_*, Git, chat, logs o respuestas de la API.

Desde backend:

```powershell
npm run storage:configure
```

El asistente solicita la clave oculta, consulta el bucket real, exige id/nombre
coincidentes y public=false, y comprueba rechazo de metadatos sin autorización.
Solo entonces guarda SUPABASE_SECRET_KEY y limpia la alternativa legacy,
conservando PostgreSQL, Gmail/Groq y las demás variables. Si el archivo cambia
durante la comprobación, no sobrescribe los cambios. No sube ni elimina archivos.

Supabase responde actualmente con HTTP 400 e InvalidRequest cuando falta la
cabecera authorization en la consulta anónima. Se acepta únicamente ese mensaje
específico como rechazo, además de 401/403/404. Un 400 genérico no acredita
protección. El primer intento del operador falló por clasificación demasiado
estricta; se corrigió y volvió a verificar, sin atribuirlo a una clave incorrecta.

Las claves nuevas se envían únicamente en apikey. La compatibilidad legacy
service_role usa apikey y Authorization Bearer; no enviar sb_secret_ como JWT.
La lectura del payload legacy identifica tipo/proyecto, pero no verifica una
firma: la autenticación efectiva la realiza Supabase en la consulta real.
Configuración ambigua con dos claves diferentes, claves públicas/anon, destinos
no autorizados y credenciales legacy vencidas se rechazan sin mostrar valores.

## Qué se verificó y qué falta

- El operador ejecutó el asistente, que verificó el bucket privado y guardó la
  clave. El agente repitió la consulta usando el adaptador backend y verificó
  listado autenticado. La raíz no tenía objetos en esa consulta.
- Acceso anónimo a metadatos rechazado; no equivale a una prueba de descarga
  de archivos de otra empresa. Los archivos siguen pasando por autorización
  de recursos en la API; la clave privilegiada no debe llegar al cliente.
- Regresión de transporte con respuestas controladas y PostgreSQL exclusivo de
  pruebas: claves modernas/legacy, carga/lectura/retiro simulados, bucket público
  rechazado y preservación de credenciales. No se sembraron objetos ficticios
  en el bucket productivo para declarar verificada una transferencia real.
- Pendientes: carga/descarga real autorizada, denegaciones entre empresas en el
  entorno desplegado, traslado con hashes/respaldo/restauración, límites/cuotas
  y comprobación tras redeploy. No borrar originales ni activar producción por
  el solo hecho de contar con un bucket.

Evidencia sin clave: .local/supabase-storage-check.json, fuera de Git.

Fuentes oficiales:
[API keys](https://supabase.com/docs/guides/getting-started/api-keys),
[migración de claves](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys),
[privacidad de buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals).
