# ADR 0027 — RAG de plataforma y de cada empresa con Groq

Estado: aceptado. Fecha: 2026-12-03.

## Decisión del responsable

El responsable confirma dos ámbitos documentales y Groq para generar respuestas:
documentación de Nuevo Origen y corpus privado de cada empresa. Se conserva
`openai/gpt-oss-120b`, autorizado en ADR 0015. Esta confirmación no constituye
publicación ni configuración de Render, Vercel o Supabase.

Los embeddings continúan con multilingual-e5-small, revisión fijada y ejecución
sin red según ADR 0020. «Local» significa local al proceso/servidor backend: en
producción no depende de que la computadora del responsable esté encendida.
Antes de desplegar se deben verificar CPU, memoria, pesos, almacenamiento
persistente, tiempos y recuperación en el alojamiento autorizado.

## Separación y tratamiento

- El ámbito empresarial procede de la sesión, nunca de un ID de empresa enviado
  por el navegador. Listados filtrables por empresa/plataforma conservan ACL y
  cursores; no convierten un documento privado en público.
- Plataforma gestiona su corpus global. Cada empresa administra únicamente su
  corpus y las funciones empresariales permitidas. La administración global no
  obtiene acceso automático al corpus privado de otras empresas.
- Los documentos se cargan como borradores y requieren revisión/aprobación de
  la administración de su ámbito para indexarse. Aprobar un documento no lo
  convierte en política legal definitiva ni reemplaza aceptaciones del registro.
- Nori combina solo fragmentos vigentes autorizados de ambos ámbitos. Las fuentes
  identifican alcance, categoría, documento, versión y página/sección. Los documentos
  empresariales no sustituyen las reglas de Nuevo Origen. Si hay contradicción,
  debe señalarse y citarse, sin inventar precedencia legal o vigencia.
- Los fragmentos necesarios pueden enviarse a Groq. Inferencia de embeddings
  local no significa generación de respuestas completamente local. Mantener
  aviso visible y la confirmación real de retención cero antes de datos privados.
- Permisos y fuentes se revalidan antes de entregar respuestas e historial. Un
  vector de pregunta puede reutilizarse dentro de la misma ejecución; no se cachean
  documentos autorizados ni se omite la nueva consulta de ACL, estados y fragmentos.
- No hay carga automática de políticas del repositorio, corpus ficticio en
  desarrollo ni sincronización Drive por esta decisión. El responsable debe revisar
  y aprobar sus documentos reales. Las políticas actuales siguen siendo borradores.

## Verificación y pendientes

Probar dos empresas, documentos globales, funciones excluidas, descarga privada,
retiro durante respuesta, historial y citas. Mantener separadas las pruebas con
proveedor ficticio, inferencia E5 real y evaluaciones reales de Groq.

La selección de este diseño no cierra el banco semántico de cuarenta casos ni su
umbral del 80 %, la validación humana de políticas, los recursos de producción,
Drive, correo, n8n o conservación definitiva. Conservar ADR aceptados anteriores.
