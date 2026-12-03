# PostgreSQL, notificaciones, soporte y accesibilidad — 2026-12-03

## Decisión y alcance

ADR 0022 registra la instrucción del responsable posterior a su revisión con el
profesor. Anteproyecto RF-18 exige avisos privados sin duplicar eventos y RNF-07
errores claros; accesibilidad y permisos siguen siendo requisitos transversales.
Soporte empresarial es una ampliación solicitada expresamente, separada de
moderación y de mensajes sobre solicitudes/acuerdos.

## PostgreSQL activo

- Corte desde MySQL aislado 3307 a una base PostgreSQL nueva
  `nuevo_origen_local_20261203` en 5433. Nunca se sobrescribió la base del ensayo
  anterior. Se preservaron las cuentas, hashes de contraseñas e IDs.
- Respaldo cifrado previo; comparación de las **43 tablas, 325 registros y un
  archivo**: coinciden, sin diferencias. Se restauró también el archivo a un
  directorio nuevo para comprobarlo; la aplicación conserva sus archivos originales.
- Después de comparar, revocación de sesiones, tokens de acción e invitaciones
  pendientes en la copia. Es necesario iniciar sesión nuevamente; no cambiaron
  las contraseñas. No trasladar enlaces anteriores como si siguieran vigentes.
- MySQL aislado detenido, `mysql2` y comandos de operación retirados. La
  configuración solo admite PostgreSQL. MySQL80 y bases ajenas no se tocaron.
  El directorio original y respaldo cifrado se conservan inactivos, excluidos de Git.
- Migración PostgreSQL aditiva `20261203000100-soporte.js`: casos y respuestas,
  FK, índices y CHECK de categoría, estado y origen. Aplicada a desarrollo y pruebas.
  Son **45 tablas de dominio** después de esta migración.
- Las definiciones históricas de `backend/migrations/` son dependencias del
  baseline PostgreSQL; se conservan sin reescribirlas. No permiten seleccionar
  MySQL como motor de la aplicación.
- Respaldo PostgreSQL posterior y restauración en destino nuevo
  `nuevo_origen_restore_4ba462de1742`: **45 tablas, 325 registros y un archivo
  coincidentes**. No cambió la base activa. Recuperación local, no backup productivo.
- Configurador `db:configure` ejecutado sin mostrar credenciales. Endpoint real
  `/api/health/ready`: `ready`, `database: up` tras retirar MySQL.

Los intentos iniciales de corte se detuvieron por protección de destino y de ruta
de recuperación. Se corrigió el directorio de restauración; solo se continuó al
comprobar que la copia ya existente coincidía íntegramente. No se eliminó ni
reinicializó ningún destino para sortear esos controles.

## Funciones entregadas

- Campanita en cabecera con contador rojo, ventana modal, enlaces, lectura
  explícita e historial completo. Contador total `no_leidas` en API existente.
  Consulta cada quince segundos con pestaña visible; sin WebSockets ni correo.
- Soporte: listado empresarial paginado, alta validada, detalle, respuestas con
  historial paginado, atención/resolución por plataforma, cierre y reapertura.
  Empresa obtenida desde sesión, nunca desde el cuerpo. Moderación no hereda
  acceso; administración requiere `plataforma.configurar` vigente. Cambios,
  auditoría sin textos privados y notificaciones comparten transacción.
- Preferencias de accesibilidad públicas: texto normal/grande/muy grande,
  contraste, movimiento y restablecimiento. Persistencia solo de preferencias
  en el navegador. Etiquetas, Escape y foco en ventanas; movimiento del sistema.
- README vigente, contrato API 0.10.0, AGENTS, PLAN y TASKS actualizados; README
  anterior identificado como archivo histórico. ADR aceptados conservados.

## Verificaciones ejecutadas

1. Regresión `npm run test:postgres`: **182/182**, cero fallos y omisiones.
   Incluye registro, sesiones, concurrencia de último administrador, cantidades,
   reservas, entregas, mensajería, documentos y E5 local real sin red.
2. Tras reforzar revalidación de una baja de plataforma durante una operación,
   pruebas focalizadas de soporte **9/9**, cero fallos/omisiones: aislamiento,
   CSRF, entradas, estados, revocación de acceso, notificaciones y rollback.
3. Frontend `npm run build`: correcto, **106 módulos**; `npm test`: **6/6**.
4. Edge headless contra PostgreSQL exclusivo de pruebas, con usuarios ficticios:
   alta de caso desde formulario, respuesta de plataforma, consulta empresarial
   tras recargar y lectura de notificación con desaparición del contador rojo.
5. **Doce capturas**: soporte, ventana de notificaciones, accesibilidad y soporte
   con texto ampliado, cada uno a **360, 768 y 1440 px**. Sin desbordamiento
   horizontal de documento o ventana detectado. Inspección de muestras móvil y
   escritorio; corregido encabezado para no dividir «Accesibilidad» en móvil.
6. Apertura con teclado, Escape y retorno de foco; preferencias persisten tras
   recarga y se restablecen. Accesibilidad disponible sin sesión, campanita ausente.

La primera regresión detectó un fixture incompleto de asignación de rol y una
expectativa antigua de saludo; se corrigieron y se repitieron las verificaciones.
No se presentan esos intentos fallidos como pruebas aprobadas.

Artefactos privados: `.local/cutover-postgres-report.json`, `.local/backups/`,
`.local/recovery-reports/` y `.local/utilities-review-2026-12-03/`. No contienen
evidencia publicable de calidad semántica de Groq. No se usaron cuentas del
responsable ni se enviaron correos o consultas externas de IA en estas pruebas.
El Vite temporal de revisión en 5174 se detuvo; no se detuvo la página del
responsable en 5173. PostgreSQL queda disponible.

## Prueba manual del responsable pendiente

1. Reiniciar el backend si sigue abierto y entrar con una empresa existente.
2. Crear un caso en Soporte sin datos sensibles; recargar y abrirlo.
3. Entrar con administración de plataforma: atender y responder el caso.
4. Volver a la empresa, esperar hasta quince segundos con pestaña visible y
   comprobar campanita roja, apertura, enlace y lectura; al leer todos desaparece.
5. Consultar con otra empresa: no debe ver ni abrir el caso anterior.
6. Resolver desde plataforma, cerrar desde empresa y reabrir antes de responder.
7. Probar tamaño de texto, contraste y movimiento, recargar y restablecer.
8. Repetir con teclado y a 360/768/1440; verificar el diseño con contenido propio.

## Pendiente sin atribuir cumplimiento

Revisión manual integral, lector de pantalla, contraste medido, otros navegadores
y conformidad WCAG. Ajustes visuales históricos no cerrados globalmente.
Correo, adjuntos de soporte y SLA no implementados en esta entrega.
Corpus real aprobado y evaluación semántica RAG de cuarenta casos pendientes;
las pruebas técnicas no sustituyen esa evaluación. Drive, n8n, infraestructura
productiva, Supabase y publicación permanecen pendientes. Eliminación definitiva
continúa bloqueada por la política de conservación aún no aprobada.
