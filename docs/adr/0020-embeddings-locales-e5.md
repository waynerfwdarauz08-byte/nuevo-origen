# ADR 0020 — Embeddings locales con multilingual-e5-small

Estado: aceptado. Fecha: 2026-12-02.

El responsable autorizó expresamente `multilingual-e5-small` para embeddings
locales, sin enviar documentos a otro servicio. No modifica la elección de
Groq ni autoriza Drive, correo o despliegue.

Se utiliza la conversión ONNX `Xenova/multilingual-e5-small` con Transformers.js,
CPU y cuantización q8, revisión fijada
`761b726dd34fb83930e26aab4e9ac3899aa1fa78`. Modelo original
`intfloat/multilingual-e5-small`, licencia MIT, vectores de 384 dimensiones.
La instalación explícita descarga únicamente recursos públicos; la inferencia
deshabilita modelos remotos. Pesos y manifiesto local quedan fuera de Git.

El modelo admite como máximo 512 tokens. Se usarán fragmentos menores con
solapamiento y validación del tokenizador, evitando truncamiento silencioso.
Esto ajusta la propuesta inicial de 700 tokens del anteproyecto: ese tamaño
supera la ventana del modelo autorizado. Consultas con prefijo `query:` y
fragmentos con `passage:`, normalizados. La recuperación debe filtrar autorización
antes de comparar vectores; una fuente retirada debe dejar de recuperarse.

Descargar y obtener vectores no termina RF-16, AG-04/05 ni RNF-19. Requieren
corpus aprobado, citas trazables, pruebas de aislamiento/retiro y evaluación
semántica. Los documentos ficticios pertenecen exclusivamente a pruebas.

Fuentes: [modelo original](https://huggingface.co/intfloat/multilingual-e5-small),
[conversión ONNX](https://huggingface.co/Xenova/multilingual-e5-small),
[ejecución local](https://huggingface.co/docs/transformers.js/main/tutorials/node).
