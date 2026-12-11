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

Groq genera la respuesta y puede recibir los fragmentos necesarios, aunque el
modelo estático calcule vectores sin red. En producción debe ejecutarse en el servidor backend,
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

Bekko static ONNX INT8 en CPU, revisión fijada en ADR 0035. Vectores de 512
dimensiones, sin prefijos query/passage y con normalización. Fragmentos iniciales de hasta mil caracteres,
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
En desarrollo, los originales privados se guardan en `.local/documents`; las
pruebas usan `.local/test-documents`. En el despliegue académico, el destino
configurado es un bucket privado de Supabase Storage. Los metadatos y vectores
quedan en PostgreSQL de Supabase. No hay rutas estáticas públicas. El bucket
privado y su acceso sin sesión se comprobaron, pero aún no se verificó allí un
ciclo real de carga, descarga, aprobación e indexación de documentos. No hay
antivirus integrado.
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
Drive y verificación del RAG en el despliegue. El responsable mantiene pendiente la eliminación definitiva
hasta aprobar conservación y excepciones. No hay conexión automática a su Drive.

## Actualización Drive — ADR 0038, 2026-12-11

El conector manual de Google Drive se implementa para desarrollo local. La
integración productiva y el aislamiento real entre empresas siguen pendientes.
Los archivos importados se copian como borradores y deben aprobarse antes de
fragmentarse o consultarse por Nori. No hay sincronización automática. Ver
`docs/gobernanza/configurar-drive-rag-local.md`.

## Actualización cuenta de servicio Drive — ADR 0039, 2026-12-11

ADR 0039 sustituye el OAuth de usuario descrito arriba. Google Drive es la
biblioteca original; el backend se autentica con una cuenta de servicio de
lectura compartida únicamente en las carpetas autorizadas. Su JSON local se
guarda bajo `.local/secrets/`, nunca en Git ni frontend. No hay callback OAuth.

La administración asigna carpeta global o de una empresa. **Sincronizar ahora**
detecta novedades, cambios, archivos quitados y pérdida de acceso, y actualiza
el registro de Drive. Los cambios invalidan fragmentos previos. Nuevos y
modificados se seleccionan desde Drive, se guardan como borradores y requieren
revisión y aprobación antes de reindexar. Drive es la fuente original; PostgreSQL
conserva metadatos, texto, fragmentos/vectores y el almacenamiento privado
conserva una copia de la versión revisada. No se ofrece carga local directa en
Documentos. Esta etapa tiene sincronización manual; no hay trabajo periódico ni
integración productiva verificada. La migración nueva tampoco se ha aplicado
localmente todavía.

## Capacidad del servidor gratuito — comprobación 2026-12-08

`npm run rag:setup` descarga y prueba el modelo durante la construcción de Render; ese
proceso dispone de recursos distintos a la instancia que atiende solicitudes.
En Windows, Express más tres inferencias ficticias con E5 q8 alcanzaron 553 MiB
en perfil normal y 549 MiB en perfil compacto. Render Free asigna 512 MiB a la
instancia. Es una señal de riesgo, no una medición de Linux/Render. No se ha
verificado una consulta documental completa en Render ni se han cargado allí
documentos al corpus. No dar por configurado el RAG productivo por el éxito de
la construcción o por una respuesta general de Nori.

Una evaluación exploratoria de `bekko-embedding-v1-a8m` recuperó 4/4
fragmentos ficticios, pero alcanzó 557 MiB de RSS con Express en Windows.
La variante estática de 512 dimensiones recuperó 4/4 y midió 299 MiB RSS
muestreado; el benchmark del proceso con Express registró 411 MiB de pico
con una inferencia ficticia. Se adoptó para desarrollo con ADR 0035. No se mezclan
vectores anteriores de E5 con los nuevos; las versiones indexadas con E5
requieren reindexación controlada. Sigue pendiente comprobar memoria y calidad
en Render con un documento ficticio y evaluar casos semánticos más amplios.
