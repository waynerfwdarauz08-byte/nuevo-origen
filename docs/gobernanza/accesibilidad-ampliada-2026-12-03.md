# Accesibilidad ampliada y scroll — 2026-12-03

## Cambio observado y solución

El responsable informó que la rueda y el desplazamiento de notificaciones y
accesibilidad movían el documento de fondo. Se agregó bloqueo compartido del
scroll, conservación de posición, compensación del espacio de barra y limpieza
de estilos al cerrar la última ventana. El contenido interno conserva su propio
scroll mediante límites de altura y overscroll-behavior. Se conserva el cuadro
no modal de notificaciones del ADR 0023; no vuelve a ser un módulo.

## Funciones

Tema claro/oscuro, contraste, texto, espaciado de lectura, enlaces resaltados,
movimiento y restablecimiento. Preferencias públicas en el mismo almacenamiento
local existente, con valores permitidos; sin credenciales ni textos empresariales.
El logo oficial no se recolorea: se apoya sobre una superficie clara en tema oscuro.

Español/inglés con catálogo explícito de 979 entradas, lang y fechas localizados.
Los cambios de idioma provocan renderizado sin desmontar formularios o sesiones.
La traducción está en componentes/atributos de interfaz y etiquetas controladas,
no en una reescritura del DOM ni un servicio de traducción. Valores de formulario,
IDs, estados internos y códigos conservan el contrato original. Se corrigió el
valor explícito de la categoría del inicio para no enviar su etiqueta traducida.

Mensajes de empresas, material, respuestas de IA y documentos permanecen en su
idioma original. La política almacenada sigue en español y se identifica con lang.
Los mensajes dinámicos sin entrada explícita conservan el original; esto no
certifica traducción exhaustiva de todos los errores posibles del backend.

Lectura de selección o texto visible del contenido principal, bajo acción expresa.
Voces locales del idioma únicamente; elección de voz y velocidad. Pausa, continuar,
parada y controles flotantes mientras lee. Se cancela por cambio de ruta/idioma o
al desmontar. No toma valores de input, textarea o select ni contenido oculto.
El texto no se guarda en logs, localStorage o backend. No usa micrófono o IA.
Sin voz local, se informa la limitación; no se selecciona una voz remota.

## Evidencia ejecutada

- `frontend: npm test`: **10/10**, cero fallos y omisiones. Pruebas nuevas de
  cobertura de claves registradas, interpolaciones exactas, idioma/fallback,
  bloqueo con dos ventanas y restitución de estilos/posición.
- `frontend: npm run build`: correcto, 110 módulos. Catálogo en archivo separado
  (62,68 kB) y JS principal 453,65 kB; sin aviso de chunk mayor de 500 kB.
- Análisis de traducciones: 952 llamadas estáticas registradas, sin claves faltantes.
  Esto mide cobertura técnica del catálogo, no calidad lingüística humana.
- Edge headless y API real en PostgreSQL exclusivo de pruebas, con personas
  ficticias: circuito de soporte y notificaciones, preferencias persistidas,
  español/inglés, texto ampliado/espaciado/contraste/oscuro, Escape y foco.
- Dieciocho capturas: soporte, notificaciones, preferencias, soporte ampliado,
  inicio y Nori en inglés oscuro, cada uno a 360/768/1440. Medición de ancho del
  documento y ventanas sin desbordamiento horizontal. Imágenes locales cargadas.
- Rueda fuera de ambas ventanas sin mover el fondo; al abrir desde scroll
  intermedio se conserva la posición visual y la cabecera permanece visible.
- Revisión de muestras de capturas móvil/escritorio. Se detectaron y corrigieron
  buscador claro y textos de Nori con poco contraste en modo oscuro.
- Motor de voz ficticio solo para verificar selección local, pausa/continuación,
  parada y cancelación al cambiar idioma. Sin audio ficticio presentado como real.
- Prueba distinta con Web Speech NATIVO de Edge: «Prueba local de lectura.» tuvo
  eventos start y end con voz local es-MX, sin sustituir el motor. No se escuchó
  o calificó pronunciación por un operador. La inspección nativa solo encontró
  voz local es-MX; inglés requiere voz local disponible en el sistema/navegador.
- `git diff --check`: sin errores de espacios. Artefactos en
  `.local/accessibility-expanded-2026-12-03/`, excluidos de Git.

El backend y el esquema no se modificaron por esta tarea; no se atribuyen nuevas
ejecuciones de regresión SQL. Las pruebas de navegador usan su API existente y
base de pruebas, sin utilizar perfiles del responsable o llamar a Groq.

## Revisión manual pendiente

1. Recargar con Ctrl+F5 y abrir notificaciones; desplazar dentro y fuera del cuadro.
2. Repetir con accesibilidad desde mitad de página; cerrar y comprobar posición.
3. Alternar oscuro/claro y contraste, texto/espaciado y enlaces; revisar pantallas
   propias con contenido real a 360/768/1440 y teclado.
4. Cambiar a English; recorrer acceso, formularios y navegación. Volver a Español
   y verificar que no se borren campos en edición. Recargar preferencias.
5. En «Lectura en voz alta», elegir voz local, leer selección o página, pausar,
   continuar y detener. Cambiar idioma/ruta y comprobar que se detenga.
6. Escuchar pronunciación y volumen. Si falta voz local de un idioma, instalar
   una voz compatible en el sistema y reabrir el navegador; no enviar documentos
   privados a una voz remota como solución implícita.

Pendientes: lector de pantalla, medición integral de contraste, dispositivo táctil
real, navegadores adicionales, evaluación lingüística y errores dinámicos sin
traducción explícita. No se declara conformidad completa WCAG ni se cierran los
ajustes visuales históricos. No hubo despliegue o push a GitHub.
