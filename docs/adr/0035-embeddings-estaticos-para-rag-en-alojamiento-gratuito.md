# ADR 0035 — Embeddings estáticos para el RAG del alojamiento gratuito

Estado: aceptado. Fecha: 2026-12-08.

## Contexto

ADR 0020 y 0027 aprobaron multilingual-e5-small en el backend. El proceso
Express junto a E5 alcanzó 549–553 MiB en una medición local Windows; Render
Free ofrece 512 MiB en ejecución. La construcción de los pesos en Render no
demuestra que el servicio pueda inferir con esa memoria. El responsable pidió
mantener los servicios gratuitos y autorizó probar una alternativa ligera que
funcione bien antes de cargar archivos.

Se evaluó `bekko-embedding-v1-a8m`: recuperó 4/4 fragmentos ficticios, pero
alcanzó 557 MiB con Express. La variante estática del mismo autor, con pesos
INT8 y vectores de 512 dimensiones, recuperó 4/4 fragmentos ficticios y midió
299 MiB de RSS con Express en Windows. Son pruebas exploratorias, no acreditan
calidad general ni memoria Linux/Render.
Una segunda evaluación sintética con ocho fragmentos y cuarenta consultas
en español e inglés obtuvo 34/40 aciertos en primer lugar y 40/40 dentro de
los cinco fragmentos recuperados. Persisten errores de ordenamiento. Esto no
sustituye el banco académico de respuestas ni la revisión de fuentes reales.

## Decisión

Sustituir E5 solo como motor de embeddings del RAG por
`hotchpotch/bekko-static-embedding-v1`, revisión
`c18167b8f244c1bc6de21ce9b710bac8a29c4615`, archivo
`onnx/model_int8_dim512.onnx` y tokenizador correspondiente. Fijar hashes,
descargar únicamente durante `rag:setup` y ejecutar sin red en el backend.
Conservar Groq para generar respuestas y las reglas de autorización y ámbitos
de ADR 0027. No enviar documentos ni fragmentos al proveedor de embeddings.

Cada fragmento registra modelo y revisión; un índice E5 anterior no se mezcla
con este índice. Los documentos ya aprobados con E5 requieren reindexación
controlada antes de volver a consultarse. No hay documentos ni fragmentos en
el despliegue académico actual. Una nueva aprobación genera vectores de 512
dimensiones. No convertir borradores en documentos aprobados automáticamente.

## Condiciones para habilitar documentos en el despliegue

Comprobar en Render una carga, aprobación, recuperación y retiro con documento
ficticio, dos empresas y memoria bajo el límite con margen. Luego evaluar
calidad de recuperación y abstención en un corpus revisado antes de tratar
respuestas como satisfactorias. El banco académico de cuarenta casos continúa
pendiente. Si el modelo no cumple, no cargar corpus real por presunción.

ADR 0020 y 0027 se conservan como historial. Este ADR sustituye únicamente
su elección del motor de embeddings; no cambia límites de IA, proveedor Groq,
permisos, almacenamiento ni separación entre plataforma y empresas.
