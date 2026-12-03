# Lectura directa y ayudas de color — 2026-12-03

ADR 0025 complementa la accesibilidad anterior por solicitud del responsable.
Esta entrega no cambia backend, modelos, permisos o integraciones.

## Comportamiento entregado

Un botón visible al inicio del contenido permite escuchar la página sin buscar
el lector dentro del panel. En privado toma `.workspace-content` para priorizar
el módulo actual y omitir navegación lateral. Saltar al contenido permite llegar
al botón con teclado. No se inicia voz por visitar una página.

Una selección dentro del contenido ofrece «Escuchar selección» junto al texto
y en la barra de lectura. Se conserva temporalmente para activar su botón con
mouse o Enter, sin mover el foco ni reproducir al seleccionar. Si la selección
cruza el límite del contenido, se recorta a ese ámbito. No se leen campos, texto
oculto, navegación ni controles del lector. La lectura iniciada desde el cuadro
lleva el foco al control de reproducción, en lugar de dejarlo en un botón retirado.

Todos los accesos y preferencias usan un único reproductor. Se mantienen voces
locales, velocidad, pausa/continuación/parada y cancelación al cambiar ruta/idioma.
La selección y el texto leído quedan solo en memoria; no se guardan ni se envían.
Falta de voz local sigue generando aviso, sin elegir una remota.

El panel agrupa lectura/presentación, idioma, ayudas visuales y voz. Se agregan
paletas alternativas azul/naranja, violeta/turquesa y neutra, más foco reforzado.
No son filtros de imágenes ni una corrección médica del daltonismo. El logo y
las fotografías mantienen sus archivos y colores originales.

Los estados mantienen etiquetas y suman símbolos ✓, !, ×, • con bordes distintos.
No se usa solamente color para comunicar éxito, atención, rechazo o neutralidad.
La clasificación es de presentación: no modifica estados ni cuenta una entrega
como aprovechamiento confirmado. Véase [W3C sobre uso del color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color).

## Evidencia ejecutada

- `frontend: npm test`: **12/12**, cero fallos y omisiones. Incluye conservación
  de texto al fragmentar y distinción de entrega frente a uso confirmado.
- Compilación correcta: **115 módulos**. Sin nuevas dependencias de aplicación.
- Edge con motor de voz ficticio aislado: texto de acceso sin contraseña ficticia
  ni instrucciones del lector; selección entre nodos que atraviesa ocultos y
  textarea sin leerlos; selección real con triple clic y activación del botón con
  Enter. Motor compartido y controles ya existentes conservados.
- No se acreditó creación de selección con Shift+flechas: sin modo de cursor,
  Edge no amplió esa selección. La aplicación ofrece el botón de página accesible
  por teclado y no fuerza configuraciones del navegador. La activación de una
  selección con Enter sí se comprobó.
- Tres paletas × claro/oscuro × 360/768/1440: **18 casos** sin desbordamiento
  horizontal detectado. Contraste calculado de texto/fondo del botón y los tres
  estados de muestra >=4,5:1. El botón dio mínimo 8,458:1 en estos casos; esto no
  mide todos los enlaces, gráficos, estados o configuraciones de la aplicación.
- Persistencia de paleta, restablecimiento, foco de cuatro píxeles e inglés
  comprobados. Capturas de páginas, selección y panel; inspección de muestras
  móvil/tablet/escritorio. No sustituye evaluación humana de daltonismo.
- Prueba DIFERENTE con Web Speech nativo de Edge y frase ficticia: botón de
  página y botón contextual registraron cada uno start y end con voz local es-MX.
  No se usó un motor simulado para afirmar este resultado. No hubo evaluación
  humana de sonido, pronunciación o volumen.
- Repetido el recorrido privado existente con API y PostgreSQL de pruebas,
  cuentas ficticias y motor de voz simulado para los controles: soporte,
  notificaciones, scroll bloqueado, idioma, preferencias y dieciocho capturas.
  No se utilizaron las cuentas del responsable ni se llamó a Groq.

La revisión detectó que se estaban leyendo las instrucciones de la propia barra
de lectura y que una selección del último párrafo podía cruzar al pie. Se
corrigieron la exclusión y el recorte y se repitieron las verificaciones.

Artefactos ignorados: `.local/reading-direct-2026-12-03/` y
`.local/accessibility-expanded-2026-12-03/`. Scripts/capturas son evidencia de
desarrollo, no contenidos ficticios introducidos en las pantallas del responsable.

## Revisión manual pendiente

1. Recargar con Ctrl+F5, entrar a un módulo y activar «Escuchar esta página».
2. Pausar, continuar y detener; cambiar de módulo y comprobar cancelación.
3. Seleccionar un párrafo con mouse/tacto y usar «Escuchar selección»; probar
   también la activación del botón con teclado.
4. En accesibilidad, comparar paletas y foco reforzado con claro/oscuro y texto
   ampliado. Verificar etiquetas y símbolos sin depender de rojo/verde.
5. Recargar y restablecer preferencias. Revisar sonido, lector de pantalla y
   contenido propio a 360/768/1440 en los navegadores objetivo.

Siguen pendientes pruebas con personas con daltonismo, tacto en dispositivo real,
lector de pantalla, contraste integral y otros navegadores. No se certifica WCAG
ni se cierran ajustes visuales históricos por esta entrega. Sin despliegue o push.
