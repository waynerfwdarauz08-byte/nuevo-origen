# ADR 0037 — Memoria conversacional acotada de Nori

Fecha: 2026-12-09. Estado: ACEPTADO por solicitud del responsable.

El responsable observó que Nori no conservaba suficiente continuidad dentro
del mismo chat. Se amplía la memoria inmediata desde dos hasta ocho turnos
completados, con un máximo de 18 000 bytes para el contexto enviado al modelo.
Se incluyen las aclaraciones del orquestador, además de respuestas generadas.
La memoria se reconstruye desde PostgreSQL en el backend; el navegador no puede
añadir mensajes de sistema ni un historial externo.

Cada turno anterior se comprueba con los permisos y la vigencia de sus fuentes
actuales antes de incorporarse. Un turno oculto o retirado no entra en memoria.
La conversación anterior sirve para continuar el diálogo y resolver referencias
como «eso»; no acredita hechos sobre materiales, empresas o documentos. Toda
afirmación factual requiere fuentes actuales autorizadas. Ante ambigüedad, Nori
debe pedir precisión. La memoria sigue limitada al mismo chat y a su titular.

Las preguntas de recuerdo conversacional se dirigen a Nori AG-01 y no heredan
por accidente el especialista del mensaje previo. No se promete recordar todo
el historial: los turnos más antiguos quedan visibles en el chat, pero fuera
del contexto inmediato del modelo. No se altera la política de conservación,
que sigue pendiente de aprobación.

Verificación local: prueba SQL con tres aclaraciones consecutivas y consulta
«¿Qué hablamos antes?», prueba de saludo tras consulta de indicadores y banco
de clasificación. La calidad de las respuestas reales de Groq todavía requiere
revisión manual con el responsable.
