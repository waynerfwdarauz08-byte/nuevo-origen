# ADR 0029 — Historial paginado y ampliación de exportación propia

Fecha: 2026-12-04
Estado: alcance autorizado; verificaciones en TASKS.md.

El responsable solicita completar las mejoras locales y pospone RAG, IA y
workflows. No se contratan servicios, conectan proveedores ni despliega el sistema.
Los ADR aceptados se conservan.

- Historial de solicitudes por cursor BIGINT, en bloques de 50 eventos en orden
  ascendente. La API comprueba sesión, permiso y empresa en cada consulta.
  La interfaz permite cargar más, reintentar y descartar respuestas al cambiar
  de solicitud. Se conserva el historial persistido sin truncarlo ni borrarlo.
- La exportación requiere contraseña actual y agrega mensajes escritos por el
  titular en solicitudes de su empresa actual con permiso vigente. No exporta
  mensajes ajenos ni claves internas. Agrega metadatos de documentos cargados
  por el titular en su ámbito actual, sin texto, vectores o rutas de almacenamiento.
- La descarga JSON informa las exclusiones: archivos originales disponibles desde
  Documentos con autenticación e historial de IA pendiente de la siguiente etapa.
  Esta ampliación no equivale a exportación integral de todos los datos del sistema.
- Se conserva el bloqueo de configuración productiva hasta preparar y comprobar
  los entornos externos, TLS, cookies, almacenamiento y respaldos. La recuperación
  local existente es una herramienta de preparación, no respaldo productivo.
- La baja y anonimización definitivas siguen bloqueadas hasta aprobar conservación
  y excepciones. No se elimina información empresarial por esta entrega.

No se altera la identidad visual ni se amplían permisos de empresa o plataforma.
La evaluación de IA, corpus real y automatizaciones permanecen pendientes.
