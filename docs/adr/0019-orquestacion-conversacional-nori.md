# ADR 0019 — Derivación conversacional de Nori

Estado: aceptado. Fecha: 2026-12-02.

El responsable autorizó continuar los módulos locales y solicitó a Nori como
orquestador. Complementa ADR 0018: Nori es AG-01 y coordina siete especialistas;
no existe un noveno agente. El chat inicial interpreta intenciones mediante
reglas explícitas, solicita el recurso o periodo faltante y deriva mediante
herramientas autorizadas. No ejecuta operaciones empresariales.

La selección se vincula al turno y se valida en backend. Una aclaración del
coordinador se identifica como tal y no se presenta como respuesta de Groq.
La búsqueda de opciones es acotada y permite indicar un identificador explícito.
Las expresiones no reconocidas conservan la orientación general; no se declara
comprensión universal de lenguaje natural.

Sustituye el contexto fijo obligatorio de ADR 0018 para chats nuevos AG-01.
Cada turno conserva su contexto. Al recuperar historial se comprueban permisos
y fuentes actuales; un cambio legítimo no bloquea todo el chat. Los turnos sin
autorización se ocultan. La idempotencia y el historial exclusivo del titular se
conservan. El presupuesto de 30 segundos comprende herramientas y proveedor.

La compilación y las pruebas de rutas no acreditan revisión visual ni calidad
semántica del banco académico de 40 casos.
