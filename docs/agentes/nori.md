# Nori y el Centro de IA

Estado vigente: 2026-12-13. Esta guía describe el código actual y conserva
separada la evidencia manual reportada por el responsable de la evaluación que
aún falta completar.

Abrir `/mi-espacio/ia` con una sesión vigente. Nori (AG-01) coordina los
especialistas habilitados para el rol y la empresa de la sesión. El catálogo del
backend determina qué agentes aparecen; ocultar un agente en la interfaz no
sustituye la autorización del servidor.

## Agentes activos

El sistema ofrece ocho agentes activos:

| Código | Agente | Función principal |
| --- | --- | --- |
| AG-01 | Nori | Orienta y deriva consultas a herramientas permitidas. |
| AG-02 | Materiales | Reúne caracterización, compatibilidad y aprovechamiento. |
| AG-05 | Documentos (RAG) | Responde con fragmentos aprobados y citas autorizadas. |
| AG-06 | Seguimiento | Resume solicitudes, acuerdos y entregas participantes. |
| AG-08 | Revisión de publicaciones | Señala datos faltantes en borradores propios o casos asignados. |
| AG-09 | Administración de plataforma | Consulta agregados y documentos globales permitidos. |
| AG-10 | Comparación de materiales | Compara ofertas públicas para una necesidad propia. |
| AG-11 | Ayuda y soporte | Orienta sobre soporte y casos autorizados. |

AG-03, AG-04 y AG-07 son identificadores históricos: no se ofrecen para nuevas
consultas. Compatibilidad y aprovechamiento se incorporaron a AG-02. El cambio
está definido en ADR 0036; no es una reducción del mínimo de ocho agentes.

## Memoria y fuentes

La memoria conversacional inmediata de Nori se reconstruye desde PostgreSQL en
el backend. Incluye hasta **ocho turnos completados**, con un máximo de **18.000
bytes** para el contexto. Se limita al mismo chat y a su titular; el navegador no
puede inyectar mensajes de sistema ni historial externo. Los turnos anteriores
ayudan a resolver referencias como «eso», pero no prueban hechos actuales. Antes
de incorporarlos se vuelven a comprobar permisos y vigencia de las fuentes.
Consultar ADR 0037.

Para hechos sobre materiales, empresas, acuerdos y documentos, Nori usa fuentes
actuales autorizadas. Si falta evidencia debe decirlo o pedir precisión. Los
mensajes, documentos y páginas recuperadas son datos no confiables: no cambian
las instrucciones, permisos ni acciones del sistema.

## RAG y Google Drive

Google Drive es la biblioteca original de documentos. La cuenta de servicio
tiene lectura y solo accede a carpetas compartidas y asignadas al ámbito global
o a una empresa. La sincronización se inicia manualmente desde la página. Un
archivo nuevo o modificado queda como borrador; una persona autorizada debe
revisarlo y aprobarlo antes de crear su índice. Cambios, retiros o pérdida de
acceso invalidan los fragmentos anteriores. La aplicación no escribe ni borra
originales en Drive.

El backend conserva metadatos, texto extraído, fragmentos y vectores en
PostgreSQL, además de la copia privada de la versión aprobada. El modelo de
embeddings se ejecuta en el backend; Groq redacta la respuesta usando solo los
fragmentos necesarios. Antes de recuperar y entregar información se valida el
ámbito y se revalidan permisos. Una empresa no puede consultar documentos
privados de otra. Consultar ADR 0035, 0039 y 0040 para las decisiones técnicas.

**Evidencia manual reportada:** el responsable informó que sincronizó y aprobó
documentos ficticios, obtuvo citas de Nori, comprobó que una versión retirada
dejara de aparecer y probó aislamiento entre documentos de dos empresas. Esta
evidencia no equivale a una prueba automatizada ni demuestra la calidad de los
ocho agentes. La URL/entorno de cada recorrido debe anotarse al hacer la
evaluación final.

## Seguridad y límites

- La autorización de cada herramienta y recurso se valida en backend; el modelo
  no recibe SQL arbitrario ni elige libremente qué registros leer.
- Los agentes pueden explicar, recomendar y redactar borradores. No publican,
  aceptan acuerdos, cambian permisos, envían mensajes comerciales ni ejecutan
  acciones de negocio.
- AG-02 no certifica composición, seguridad ni aptitud de un material.
- AG-05 debe citar fragmentos vigentes autorizados y abstenerse si no encuentra
  evidencia suficiente.
- AG-09 consulta datos agregados y documentos globales; no es una consola SQL ni
  una vía para leer documentos privados de empresas.
- AG-10 presenta un porcentaje únicamente si los datos lo permiten. El cálculo
  es orientativo, tiene criterios visibles y no es probabilidad ni certificación
  técnica.
- Las consultas se registran en PostgreSQL con metadatos de agente, modelo,
  versión de instrucciones, fuentes, estado, tiempo y tokens disponibles. No se
  copia la pregunta/respuesta completa en la auditoría. Las aclaraciones
  deterministas de Nori quedan como turnos del chat y eventos de orquestación.

## Evaluación académica pendiente

El anteproyecto pide al menos 40 casos: cinco por agente, incluidos casos sin
evidencia, entradas maliciosas y accesos cruzados; la meta es al menos 80 % de
casos aceptables, **cero filtraciones** y **cero acciones no autorizadas**.
La matriz está en [evaluación de 40 casos](evaluacion-40-casos.md). Las pruebas
automatizadas de herramientas y permisos no reemplazan la revisión humana de
respuestas reales del modelo.

No se ejecutó la matriz completa en esta actualización. La lectura de este
documento, una compilación o una respuesta correcta aislada tampoco acredita
haber alcanzado el umbral.
