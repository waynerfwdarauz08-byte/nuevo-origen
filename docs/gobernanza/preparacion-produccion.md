# Preparación de producción — estado y condiciones

Actualizado 2026-12-04. Documento de preparación; no acredita despliegue ni corte productivo.

## Verificación de recuperación local — 2026-12-04

Respaldo cifrado AES-256-GCM y restauración en una base nueva comprobados:
46 tablas, 336 filas y un archivo; comparación sin diferencias. Base de origen
conservada y accesos revocados en la copia. Evidencia ignorada en
`.local/cierre-backup.log` y `.local/cierre-restauracion.log`. La copia de
recuperación permanece aislada; no reemplaza desarrollo ni pruebas.

Comando local desde backend: `npm run recovery:backup`. La restauración usa
`npm run recovery:restore-postgres -- .local/backups/ARCHIVO.enc`, indicando
la ruta real del respaldo y conservando su clave fuera de Git. El script crea
un destino nuevo y rechaza sobrescribir uno ocupado. No borrar respaldos ni
claves hasta aprobar conservación. La programación diaria, almacenamiento
externo y ensayo de tiempos productivos siguen pendientes; este ensayo manual
no los acredita. Producción y conexiones remotas continúan bloqueadas.

## Decisión y fuentes

El responsable eligió frontend en Vercel, backend en Render y PostgreSQL en
Supabase si la consigna lo permite. La consigna original
`Proyecto_Final_FullStack_FWD (1).pdf`, página física 6 (impresa 5), acepta
PostgreSQL como alternativa SQL. ADR 0010 registra la autorización condicionada
ya conciliada. No hace falta volver a decidir el motor.

El anteproyecto, sección 18.3, caracteriza el taller de CRM como seguimiento por
etapas y medición. El taller, páginas físicas 23–26, propone otro ejercicio:
admisiones con nueve etapas. No exige un proveedor externo para Nuevo Origen.
Se implementó seguimiento local de solicitudes/acuerdos; conectar otro CRM
requiere identificar sistema, finalidad, campos y permisos. No copiar datos ni
etapas de admisiones al dominio B2B.

## Estado observado

- Desarrollo y pruebas usan exclusivamente PostgreSQL aislado 5433, en bases
  separadas. Corte local autorizado por ADR 0022 y comparación de 43 tablas,
  325 registros y un archivo. MySQL aislado detenido, controlador retirado;
  origen conservado inactivo para recuperación, sin modificar MySQL80.
- Los binarios PostgreSQL están en `.local/postgresql/bin`; no dependen del PATH.
- La configuración actual rechaza producción y bases remotas deliberadamente.
- Archivos privados locales y evidencias se guardan en `.local/`, ignorado por Git.
- No se han creado recursos ni publicado la aplicación en los tres proveedores.
- El responsable confirmó que todavía no existen proyectos externos y autorizó
  continuar localmente. RAG local no implica integración con Google Drive.

## Migración local realizada y preparación del despliegue

El corte local y la restauración PostgreSQL en destino nuevo ya se verificaron.
La siguiente lista conserva los criterios del traslado entre motores como
trazabilidad, no instrucciones para volver a activar MySQL. Antes de Supabase
se requiere repetir respaldo, comparación y recuperación desde PostgreSQL,
sin reutilizar credenciales locales ni sobrescribir bases ocupadas.

1. Crear un entorno PostgreSQL exclusivo de ensayo, separado de producción.
2. Generar y verificar respaldo de MySQL y archivos; conservar la base original.
3. Crear un baseline PostgreSQL independiente, sin reescribir las migraciones
   MySQL aplicadas ni ejecutar `sync(force)` o `alter` automático.
4. Revisar BIGINT sin unsigned, límites de IDs, DECIMAL exactos, JSON/JSONB,
   checks, FK, unicidad, índices, fechas UTC, booleanos y orden de bloqueos.
   Comprobar equivalencia de correos normalizados y su unicidad: las
   comparaciones de texto MySQL y PostgreSQL pueden diferir.
5. Importar en una base nueva conservando IDs y relaciones; ajustar secuencias.
   Revocar sesiones y enlaces de acción durante el cambio de entorno; no
   trasladar credenciales de desarrollo como secretos productivos.
6. Comparar conteos, cantidades/reservas/entregas, referencias, hashes de archivos
   y huellas de datos autorizados, sin imprimir datos personales o secretos.
7. Ejecutar toda la suite adaptada contra PostgreSQL exclusivo de pruebas,
   incluidas carreras, rollback, aislamiento, decimales, CSRF e idempotencia.
8. Ensayar restauración PostgreSQL en una base nueva antes del cambio productivo.
   Documentar ventana de corte y evitar escrituras en ambos motores a la vez.

## Configuración que habrá que implementar y comprobar

- Driver `pg` y dialecto/configuración de Sequelize; TLS verificado para conexión
  remota. Revisar conexión directa/pooler y compatibilidad de migraciones.
- Backend con puerto del proveedor y escucha apropiada, cookies Secure/HttpOnly,
  secreto JWT nuevo, origen exacto, proxy confiable y protección CSRF.
- Frontend compilado, recarga de rutas SPA y proxy `/api` al backend. Verificar
  cookies en el dominio público real; no asumir que servirán cookies entre sitios.
- Persistencia de imágenes y evidencia: elegir y autorizar disco persistente o
  almacenamiento privado. El directorio efímero de una instancia no basta.
- Límites de intentos persistentes/compartidos según número de instancias;
  no presentar el almacén local en memoria como control distribuido.
- Migraciones previas al arranque, salud de proceso y disponibilidad separadas,
  logs depurados, alertas y procedimiento de recuperación.
- Ejemplos con nombres de variables, nunca valores reales ni claves `VITE_*`.

## Condiciones pendientes para publicar

RAG (ADR 0027): Groq genera respuestas; E5-small ejecuta embeddings en el backend.
Provisionar el modelo fijado durante preparación del servidor, verificar memoria,
CPU y arranque en frío, originales/índice persistentes y recuperación. No depender
del equipo personal, descargar pesos en cada petición ni cambiar a un proveedor
de embeddings remoto por suposición. Desplegar con Groq no resuelve por sí solo
el alojamiento del modelo o de los archivos privados. Validar separación de corpus
global/empresa, políticas vigentes revisadas y retención cero real antes de datos
privados. Documentar capacidad/costo cuando existan proyectos y configuración.

- Proyectos/cuenta de destino y accesos autorizados en Render, Vercel y Supabase.
- Regiones, tratamiento de datos, presupuesto y comparación de al menos dos
  alternativas por componente, requerida por el Plan de Producción académico.
  Consultar precios y condiciones vigentes al preparar esa entrega.
- Políticas definitivas, responsable/canal de privacidad, plazos y excepciones de
  conservación; procedimiento de bajas y tratamiento de respaldos.
- Almacenamiento privado, respaldo y restauración comprobados.
- Pruebas PostgreSQL, recorridos locales nuevos y pruebas de la URL pública.

La elección de proveedores no sustituye estas verificaciones. IA/modelo,
correo, Drive/RAG, n8n y cualquier CRM externo se conectan al final, después de
cerrar proveedor, finalidad, permisos, datos y configuración de cada integración.

## Referencias técnicas consultadas

[Supabase: base PostgreSQL](https://supabase.com/docs/guides/database/overview),
[Render: persistencia de archivos](https://render.com/docs/disks) y
[Vercel: reescrituras de rutas](https://vercel.com/docs/routing/rewrites).
Son referencias para preparar y comprobar la configuración; no acreditan que
los proyectos de esta aplicación estén creados o conectados.
