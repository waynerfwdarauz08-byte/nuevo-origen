# Catálogo de agentes tras ADR 0036

Estado: catálogo vigente conforme a ADR 0036, actualizado 2026-12-13. La
implementación y sus controles automatizados están en el código; esto no equivale
a la evaluación humana de calidad de cuarenta casos del parcial. Proveedor autorizado: Groq; modelo
`openai/gpt-oss-120b`. Los ocho agentes llaman al proveedor desde backend,
con sesión vigente, permisos, cuotas, esquema de respuesta y fuentes validadas.
Las preguntas de Nori persisten solo en el historial SQL del titular; las
ejecuciones registran metadatos y hashes, sin prompts completos en auditoría.
ZDR debe mantenerse configurado en la cuenta de Groq antes de enviar datos
privados. Las consultas generativas registran su uso y metadatos en PostgreSQL;
las aclaraciones deterministas de Nori quedan como turnos y eventos de
orquestación. Todos generan respuestas o borradores; ninguno ejecuta acciones
de negocio ni SQL arbitrario. La matriz pendiente de evaluación semántica está
en [evaluacion-40-casos.md](evaluacion-40-casos.md).

## AG-01 — Nori, orquestador

**Objetivo:** orientar y derivar cada consulta al especialista permitido.
**Roles:** cualquier usuario autenticado con `ag01.usar`.
**Entrada:** pregunta y contexto seleccionado por el usuario.
**Salida:** orientación o derivación; las aclaraciones deterministas se
identifican como coordinación, no como respuesta del modelo.
**Fuentes y protección:** catálogo de capacidades de la sesión. No amplía
permisos; el backend vuelve a verificar la identidad antes de la respuesta.

## AG-02 — Materiales

**Objetivo:** reunir ficha, compatibilidad y posibles aprovechamientos.
**Roles:** funciones empresariales con `ag02.usar`.
**Entrada:** oferta propia o necesidad propia activa, nunca ambas; pregunta.
**Salida:** caracterización, candidatos filtrados o ideas basadas en guías.
**Fuentes y protección:** fichas propias y ofertas publicadas; las ideas de
aprovechamiento requieren guías vigentes autorizadas en RAG. Desconocidos se
explican; no certifica seguridad, composición ni aptitud. El backend rechaza
recomendaciones de medición, análisis, certificación, normativa o conversión
técnica que no estén expresamente respaldadas por una fuente autorizada.

## AG-05 — Asistente documental RAG

**Objetivo:** responder desde fragmentos aprobados del ámbito autorizado.
**Roles:** funciones con `ag05.usar` y acceso vigente al documento.
**Entrada:** pregunta textual.
**Salida:** respuesta con citas o abstención si falta evidencia.
**Fuentes y protección:** documentos globales y, para una empresa, solo sus
documentos permitidos. La autorización precede la recuperación y se revalida
al entregar; retirar una versión invalida su índice y su cita.

## AG-06 — Seguimiento de acuerdos

**Objetivo:** explicar el estado de una solicitud participante y su acuerdo.
**Roles:** funciones empresariales con `ag06.usar` y acceso a la solicitud.
**Entrada:** identificador de solicitud y pregunta.
**Salida:** resumen o borrador editable; no acepta condiciones ni envía mensajes.
**Fuentes y protección:** solicitud, historial y entregas autorizadas,
consultadas por servicios del backend, sin acceso a negociaciones ajenas.

## AG-08 — Revisor de publicaciones

**Objetivo:** señalar datos faltantes o riesgos de una ficha.
**Roles:** `ag08.borrador` sobre oferta propia o `ag08.caso` sobre caso asignado.
**Entrada:** borrador propio o caso de moderación asignado.
**Salida:** observaciones; no publica, sanciona ni certifica cumplimiento.
**Fuentes y protección:** revisión determinista y contenido autorizado, sin
abrir evidencia privada excepcional automáticamente.

## AG-09 — Administración de plataforma

**Objetivo:** explicar métricas agregadas y documentos globales aprobados.
**Roles:** administración de plataforma con `ag09.global`.
**Entrada:** pregunta, sin SQL ni identificador empresarial libre.
**Salida:** respuesta citada sobre conteos o documentos; no cambia ajustes.
**Fuentes y protección:** consultas preparadas para conteos y RAG global
autorizado. No recibe textos de soporte ni documentos privados de empresas.

## AG-10 — Comparación de materiales

**Objetivo:** comparar candidatos para una necesidad propia activa.
**Roles:** funciones empresariales con `ag10.usar`.
**Entrada:** necesidad propia y pregunta.
**Salida:** ventajas, limitaciones y ajuste orientativo cuando hay datos
suficientes. La fórmula visible da 60 puntos por cantidad suficiente y 40
por coincidencia de categoría, unidad y restricciones explícitas; si hay
propiedades por verificar, se omite el porcentaje. No mide probabilidad,
precio final ni aptitud técnica.
**Fuentes y protección:** hasta 100 ofertas preseleccionadas y seis candidatos
publicados por la herramienta autorizada. No consulta necesidades ajenas.

## AG-11 — Ayuda y soporte

**Objetivo:** orientar sobre casos de soporte accesibles.
**Roles:** integrantes activos con `ag11.usar` y administración de plataforma.
**Entrada:** pregunta y opcionalmente caso de soporte autorizado.
**Salida:** orientación o resumen, nunca respuesta enviada ni cierre del caso.
**Fuentes y protección:** lista o detalle del ámbito autorizado por el servicio
de soporte; una empresa no puede leer un caso de otra.

AG-03, AG-04 y AG-07 permanecen identificables solo en ejecuciones históricas.
AG-07 no se ofrece como agente activo; los indicadores deterministas continúan
en su pantalla propia. Las capacidades AG-03/04 se reunieron en AG-02. Los
permisos antiguos no otorgan acceso a nuevos agentes por sí mismos.
