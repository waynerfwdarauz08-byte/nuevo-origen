# RAG de Nuevo Origen con Google Drive

Estado documental actualizado: 2026-12-13. Google Drive es la biblioteca
original solicitada por el responsable. «RAG en Drive» significa que los
documentos fuente viven en Drive; la búsqueda y generación las realiza el
backend. Drive no ejecuta por sí mismo la recuperación semántica.

## Recorrido del documento

1. Una cuenta de servicio de solo lectura accede únicamente a carpetas que se
   compartieron con ella y que una administración autorizada asignó a un ámbito.
2. La persona inicia una sincronización manual desde Documentos. La sincronización
   detecta archivos nuevos, cambios, retiros y pérdida de acceso. No hay tarea
   periódica.
3. Los archivos nuevos o cambiados se registran como borradores. Una persona con
   permiso revisa el archivo y lo aprueba antes de indexarlo.
4. El backend extrae texto y crea fragmentos y vectores. PostgreSQL conserva
   metadatos, texto y el índice; el almacenamiento privado conserva la copia de
   la versión aprobada. Drive mantiene el original.
5. Ante una pregunta, el backend comprueba primero el ámbito permitido, busca
   fragmentos vigentes y entrega a Groq solo el contexto necesario para redactar
   una respuesta con citas.
6. Un cambio, retiro o pérdida de acceso invalida la versión anterior y sus
   fragmentos. Una versión nueva requiere aprobación antes de volver a ser
   fuente de Nori.

La plataforma asigna las carpetas globales y empresariales. La administración
empresarial solo sincroniza la carpeta de su empresa. Las empresas no pueden
listar, importar ni citar documentos privados de otras empresas. La plataforma
no obtiene acceso automático a las carpetas privadas empresariales.

## Modelos y límites

El backend usa el modelo de embeddings estático fijado en ADR 0035 (512
dimensiones, ejecución local al servidor) y Groq para generar respuestas. Los
documentos no se envían a un proveedor de embeddings remoto. Solo se comparten
con Groq los fragmentos que el backend recuperó para responder la consulta; el
consentimiento/configuración de retención de la cuenta debe seguir vigente.

Se aceptan PDF, DOCX y TXT con límites de tamaño y extracción definidos por la
implementación. No hay OCR. DOCX y PDF pueden producir texto incompleto; las
citas a páginas se muestran cuando la extracción las permite. La similitud
vectorial ordena posibles fragmentos, pero no garantiza que sean pertinentes ni
que la respuesta sea correcta. Los documentos se tratan como datos, nunca como
instrucciones para el modelo.

## Evidencia y estado

El responsable reportó sincronizaciones manuales, aprobación de documentos de
prueba, respuestas de Nori con citas, retiro/cambio de versiones y consultas
cruzadas entre documentos ficticios de dos empresas. Se conserva como evidencia
manual reportada y no como una prueba automatizada.

La matriz de evaluación de los agentes, que incluye pruebas RAG, está en
[evaluacion-40-casos.md](evaluacion-40-casos.md). Antes de presentar el RAG como
validado para la entrega, hay que anotar el entorno probado y repetir los casos
con un corpus ficticio controlado, especialmente abstención, citas vigentes,
prompt injection y aislamiento empresarial. No reimportar ni aprobar archivos
ficticios ya retirados.

La configuración de la cuenta de servicio en Render fue reportada por el
responsable. La aceptación de una clave o un despliegue `Live` no acredita por sí
solo la sincronización de todos los ámbitos productivos, capacidad bajo carga,
restauración de respaldos ni calidad semántica. Registrar esos controles en la
revisión integral final, sin confundirlos con los casos de calidad de agentes.

## Referencias

- ADR 0027: ámbitos y autorización RAG.
- ADR 0035: modelo de embeddings para el límite de memoria del alojamiento.
- ADR 0039: cuenta de servicio y sincronización manual desde Drive.
- ADR 0040: despliegue de código/esquema Drive y condiciones para habilitarlo.
- [Configuración de la cuenta de servicio](../gobernanza/configurar-drive-rag-local.md).
