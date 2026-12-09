# ADR 0036 — Reorganización de agentes y trabajo académico pendiente

Fecha: 2026-12-08
Estado: ACEPTADO por instrucción del responsable

## Decisión

Nori conserva AG-01 y coordina siete especialistas activos. Las capacidades
anteriores de AG-02 (caracterización), AG-03 (compatibilidad) y AG-04
(aprovechamiento) se reúnen en un solo especialista de materiales, sin ampliar
sus permisos ni convertir sus sugerencias en certificaciones. AG-07 deja de
ofrecerse como agente. La consulta de indicadores sigue disponible en los
paneles deterministas y no se borra su historial de ejecuciones.

Se incorporan especialistas de administración de plataforma, comparación de
materiales y soporte. El de administración solo consulta datos agregados o
recursos autorizados y documentos globales vigentes; no ejecuta SQL generado
por un modelo ni obtiene documentos privados empresariales por defecto. El
comparador usa candidatos reales filtrados por backend, presenta ventajas,
limitaciones y fuentes; cualquier porcentaje tendrá fórmula y pesos visibles,
datos suficientes y advertencia de que es orientación, no aptitud certificada.
Soporte orienta sobre uso de la aplicación y casos propios/autorizados, sin
revelar datos de otras empresas ni resolver tickets automáticamente.

Los identificadores históricos y los ADR 0017–0019 se conservan para explicar
las decisiones vigentes entonces. Una migración aditiva debe preservar registros
de agentes, ejecuciones y permisos anteriores. La interfaz y la configuración
de agentes deben mostrar exactamente los ocho activos; no basta con renombrar
el catálogo o simular respuestas.

## Otros trabajos autorizados

Recuperación por correo, accesibilidad visual, políticas y términos, consulta
BCCR, mapa de ubicaciones autorizadas y tres workflows n8n se entregan con
pruebas separadas. No se activa correo, BCCR, mapas o n8n fingiendo conexión.
La recuperación solo se ofrece si el backend confirma un transporte funcional.
Los documentos legales siguen como borradores hasta identificar responsable,
contacto, versiones y conservación, y obtener revisión humana. La eliminación
definitiva permanece bloqueada por la política de conservación pendiente.

El mapa no muestra direcciones privadas por defecto. El tipo de cambio BCCR
debe incluir indicador, fecha de publicación y error si no hay dato vigente;
consultar un indicador no constituye cobro ni conversión contractual automática.
Los workflows actúan por eventos persistidos, con idempotencia y evidencia de
entrega; tres archivos exportados no acreditan tres ejecuciones reales.
