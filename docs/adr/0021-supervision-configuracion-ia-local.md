# ADR 0021 — Supervisión y configuración local de IA

Estado: aceptado. Fecha: 2026-12-02.

Dentro de la continuación local autorizada se implementan RF-23/24 de manera
acotada: administración empresarial consulta metadatos de su empresa;
administración de plataforma consulta metadatos globales. No acceden desde esta
pantalla a preguntas, respuestas ni textos de documentos privados. El chat sigue
siendo exclusivo del titular.

La administración de plataforma puede cambiar cuotas diarias y activar o
desactivar agentes, con validación, autorización vigente y auditoría transaccional.
Las cuotas iniciales de ADR 0017 se conservan; límites configurables de uno a
cien por usuario y de uno a mil por empresa, por día UTC. La cuota empresarial
no puede ser inferior a la individual. No se habilitan proveedores ni permisos
por activar un agente, y no se editan secretos desde el navegador.

Modelo, versión de prompt, duración, tokens y errores son observables. Un costo
sin tarifa verificada permanece desconocido, nunca cero por suposición. Esta
configuración no acredita conexión remota ni retención cero en la cuenta real.
