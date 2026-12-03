# RAG local, Nori y supervisión — 2026-12-02

Construcción técnica desde cero con el prototipo de AI Studio como referencia
visual; sin reutilización de su código. Inicio y módulos empresariales conservados.

## Comportamiento

ADR 0027 confirma dos ámbitos visibles: **Documentos de mi empresa** y
**Documentación de Nuevo Origen**. Cambiar de ámbito solo filtra el listado;
Nori consulta fuentes vigentes de ambos ámbitos según sus permisos actuales.
Plataforma no recibe acceso automático a documentos empresariales privados.
Empresa procede de sesión y el listado rechaza IDs empresariales enviados como
filtro. La aprobación y la carga siguen restringidas a la administración de su
ámbito; el gestor de materiales puede cargar fichas según sus permisos.

Groq genera la respuesta y puede recibir los fragmentos necesarios, aunque E5
calcule vectores sin red. En producción E5 debe ejecutarse en el servidor backend,
con pesos y almacenamiento preparados; no requiere la computadora del responsable.
Esto describe el destino autorizado, no un despliegue ya verificado. Las políticas
documentales se revisan y cargan expresamente: no se indexa automáticamente el
repositorio ni se convierten borradores en documentos legales definitivos.

- Nori (AG-01) interpreta intenciones mediante reglas, pide datos y deriva a siete
  especialistas. Puede cambiar de tema dentro del mismo chat. No ejecuta negocio.
- AG-05 recupera fragmentos vigentes autorizados. AG-04 combina una oferta propia
  con guías autorizadas. Sin corpus se devuelve un error comprensible, sin Groq.
- Cargar un archivo no lo aprueba. Un gestor de materiales carga fichas; la
  administración del ámbito aprueba funciones y genera el índice. Plataforma
  gestiona documentos globales; una empresa no puede aprobarlos ni asignar
  funciones globales. Titular y administración del ámbito conservan acceso a
  archivos retirados para trazabilidad; no se recuperan como evidencia vigente.
- La autorización filtra documentos antes de leer sus vectores. El índice exacto
  SQL local compara coseno de vectores normalizados; no requiere otro servicio.
  Recupera hasta cinco fragmentos. La similitud ordena resultados, no certifica
  relevancia factual. El modelo debe abstenerse si falta evidencia; verificar citas
  no demuestra por sí solo que toda afirmación esté respaldada.
- Fuentes construidas por backend incluyen documento, versión, página PDF o sección.
  DOCX/TXT no tienen paginación fiable: se identifican por fragmento. No inventar páginas.
- Antes de entregar una respuesta se vuelve a comprobar el contexto. Retirar una
  versión elimina fragmentos y oculta turnos que usaron esa fuente. Historial de
  otros temas permanece disponible si sus permisos y fuentes siguen vigentes.
- AG-07 admite cifras solo dentro de hechos completos construidos desde SQL, con
  métrica, dirección y unidad; no basta encontrar el mismo número en otro campo.
  La evaluación semántica de lenguaje natural sigue siendo necesaria.
- Un control conservador rechaza garantías de seguridad y obligaciones técnicas
  de alto impacto (certificados, firma física o estudios) que no reproduzcan
  texto exacto recuperado. Puede rechazar paráfrasis legítimas; no constituye un
  verificador general de verdad ni elimina la evaluación semántica pendiente.

## Límites y recursos

E5-small ONNX q8 en CPU, revisión fijada en ADR 0020. Vectores de 384 dimensiones,
prefijos query/passage y normalización. Fragmentos iniciales de hasta mil caracteres,
solapamiento de ciento cincuenta; el tokenizador comprueba 512 tokens incluyendo
prefijo y tokens especiales. Si se excede, se subdivide sin truncar silenciosamente.
No se sostiene que mil caracteres equivalgan siempre a una cantidad fija de tokens.

PDF/DOCX/TXT, cinco MiB, veinte a ochenta mil caracteres, cincuenta páginas PDF.
Sin OCR. Extracción en proceso separado, quince segundos y límite de heap V8;
ese heap no es un límite absoluto de memoria nativa. DOCX valida entradas ZIP,
tamaños descomprimidos, macros y cifrado, sin resolver archivos externos.
Máximo cien versiones por ámbito, ciento sesenta fragmentos por versión y cinco
mil fragmentos autorizados por búsqueda; excederlos produce error explícito.
El índice exacto local todavía no acredita rendimiento productivo.

Los metadatos y texto extraído viven en `documentos`; vectores/texto en
`fragmentos_documento`. Se utiliza metadata propia del documento para permitir
ámbito global sin alterar retroactivamente `archivos.empresa_id` obligatorio.
Originales privados en `.local/documents`; pruebas en `.local/test-documents`.
Sin rutas estáticas públicas. No hay antivirus ni almacenamiento productivo elegidos.
Los respaldos cifrados incluyen metadatos, texto, vectores y originales referenciados.

## Comprobación manual pendiente

1. Desde `backend/`: `npm run db:migrate`, `npm run rag:setup`, `npm run dev`.
   Desde otra terminal, carpeta `frontend/`: `npm run dev`.
2. Entrar como administración empresarial y abrir `/mi-espacio/documentos`.
3. Cargar una guía TXT propia, indicando versión y si es borrador. Comprobar que
   antes de aprobarla no aparece como fuente para Nori.
4. Seleccionar funciones, revisar contenido y aprobar. Recargar y comprobar estado.
5. Abrir Nori, preguntar por ese documento y comprobar citas y descarga autorizada.
6. Preguntar por aprovechamiento, elegir oferta propia y revisar límites técnicos.
   Una guía insuficiente no permite asumir seguridad ni aptitud del material.
7. Entrar con otra empresa: no debe listar, descargar ni recuperar el documento privado.
8. Retirar la versión como administración de su ámbito. Reabrir el chat: el turno
   afectado debe ocultarse; nuevas consultas no deben citar esa versión.
9. Administración empresarial: abrir `/mi-espacio/ia/supervision`. Comprobar que solo
   muestra metadatos propios y nunca preguntas/respuestas ajenas.
10. Administración de plataforma: cambiar cuota o desactivar agente con motivo;
    comprobar efecto en sesión abierta y restaurar el valor deseado.
11. Revisar foco, teclado, lector, errores y anchos 360/768/1440 en ambas pantallas.
    Estas comprobaciones no están realizadas por compilar o pasar pruebas de API.

## Pendientes y condiciones

Corpus técnico real revisado por sus responsables, calidad/abstención y ataques
de instrucciones ampliados, banco académico de cuarenta casos y umbral de calidad,
rendimiento, OCR si se solicita, purga/plazos y exportación integral, n8n, correo,
Drive y despliegue. El responsable mantiene pendiente la eliminación definitiva
hasta aprobar conservación y excepciones. No hay conexión automática a su Drive.
