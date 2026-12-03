# Evidencia local — 2026-12-02

## Alcance observado

Nori deriva por turno con selecciones autorizadas y conserva historial vigente.
Se incorporaron documentos locales PDF/DOCX/TXT, aprobación por ámbito y funciones,
embeddings E5-small sin red, recuperación SQL, citas de versiones y retiro.
AG-04/05 se integraron con Groq mediante fuentes autorizadas. La administración
dispone de supervisión de metadatos y cuotas/agentes configurables.

No se modificó el inicio. No se crearon proyectos externos, no se publicaron
servicios ni se cambió el motor activo. MySQL aislado 3307 permanece activo;
PostgreSQL 5433 es un entorno paralelo de ensayo. MySQL80 no se modificó.

## Migraciones aditivas

- `20261202000100-orquestacion-nori.js`: contexto de derivación por turno.
- `20261202000200-documentos-rag.js`: documentos y fragmentos con FK e índices.
- `20261202000300-configuracion-ia.js`: configuración local, inicialmente con
  cuotas de veinte/cien y los ocho agentes habilitados según permisos/corpus.

Aplicadas en desarrollo y pruebas MySQL/PostgreSQL. No hubo reinicios de bases
ni alteración de migraciones históricas anteriores a esta entrega.

## Evidencia ejecutada

Los resultados finales de regresión se registran en TASKS.md. Además:

`npm run test:mysql`: 169/169; `npm run test:postgres`: 169/169, sin fallos ni
omisiones. Refuerzo final del bloqueo global y autorización de corpus: 6/6
focalizadas adicionales en cada motor. Frontend: seis pruebas y compilación.

- Extracción real de PDF y DOCX ficticios; rechazo de texto inválido, archivos
  falsos, campos extra y límites. El proceso de extracción separado contiene
  fallos nativos del lector PDF observados durante el desarrollo.
- Prueba de embeddings reales con `fetch` bloqueado: 384 dimensiones,
  normalización y rechazo de entradas superiores a la ventana, sin llamadas de red.
- Aislamiento entre empresas y funciones, aprobación concurrente única,
  rollback de fragmentos si falla auditoría, citas inventadas rechazadas,
  retiro durante generación y ocultación del historial afectado.
- Supervisión sin preguntas/respuestas privadas, cuotas persistidas, efecto en
  sesiones abiertas, denegación empresarial/global y rollback de configuración.
- Diez documentos ficticios por ensayo real, exclusivamente en la base de pruebas.
  Se completaron los cuatro tipos de consulta previstos de AG-04/05 en llamadas
  reales; hubo un fallo adicional `AI_RATE_LIMITED`, conservado. Se respetó su
  espera y se ejecutó por separado el caso pendiente. Una consulta documental
  también completó con el control conservador final activado.
- La inspección puntual detectó una obligación de certificación no sustentada
  en una respuesta inicial. Se afinó el prompt y se añadió rechazo conservador de
  obligaciones técnicas sin texto exacto de evidencia y garantías de seguridad.
  Pruebas unitarias y de API verifican que el ejemplo se rechaza. No equivale a
  alcanzar la calidad semántica del banco de cuarenta casos ni a probar todos los
  ataques de instrucciones. Las respuestas continúan siendo borradores.
- Respaldo final cifrado AES-256-GCM de 43 tablas, 266 registros y un archivo.
  Restaurado en una base MySQL nueva en 5,149 segundos: conteos y huellas coinciden;
  origen conservado. Artefacto local ignorado:
  `.local/backups/2026-12-02T17-33-35-686Z-6a81cc31.enc`.
  Informe en `.local/recovery-reports/`; no contiene secretos de conexión.
- La captura identifica archivos regulares de OneDrive con `lstat` y verifica
  confinamiento canónico; no confunde un indicador de directorio con un enlace
  real. La restauración solo adapta la fila inicial de configuración al crear un
  destino nuevo en ese mismo proceso; destinos existentes continúan rechazados.
- `npm audit --omit=dev` del backend: cero avisos en la consulta ejecutada. No es
  auditoría exhaustiva de la aplicación ni garantía futura de dependencias.

Resultados reales de IA y manifiesto del modelo quedan exclusivamente en `.local/`.
Nunca se utilizaron documentos privados de empresas reales en esos ensayos.

## Pendiente explícito

El responsable confirmó el 2026-12-02 que la eliminación definitiva debe permanecer
pendiente hasta aprobar plazos y excepciones de conservación. Siguen pendientes
exportación integral, n8n, correo, Drive, producción y banco semántico. No extender
validaciones manuales de módulos anteriores a Documentos o Supervisión.
CUA no pudo conectar al canal nativo en el cierre inicial. La posterior revisión
con Edge headless y sus límites se registran en
`correccion-estilos-latencia-2026-12-02.md`; lector y contraste completo siguen pendientes.
