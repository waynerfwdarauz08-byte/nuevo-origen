# ADR 0025 — Lectura directa, selección y colores accesibles

Fecha: 2026-12-03
Estado: DECISIÓN AUTORIZADA por solicitud del responsable

Complementa ADR 0024. El responsable pide escuchar la sección actual sin buscar
la función dentro de preferencias, ofrecer lectura al seleccionar texto y mejorar
la experiencia para personas con daltonismo.

- Botón visible «Escuchar esta página» al inicio del contenido principal. Acceso
  por teclado también después de «Saltar al contenido».
- Acción junto a una selección válida, sin iniciar voz o mover foco por seleccionar.
  También disponible desde el acceso de lectura. Conservar snapshot temporal para
  activación con mouse/teclado; descartarlo al cambiar ruta/idioma o entrar en campos.
- Un reproductor compartido por atajos, selección y preferencias. Voz local,
  pausa/continuación/parada y cancelación de ADR 0024. No guardar selección ni voz
  en logs/backend; no leer campos, texto oculto o contenido fuera del ámbito actual.
- Preferencias agrupadas por lectura, idioma y ayudas visuales. Paletas alternativas
  azul/naranja, violeta/turquesa y neutra, con foco reforzado. No presentar estas
  opciones como corrección clínica del daltonismo ni como filtros sobre las fotos.
- Los estados conservan sus nombres y suman símbolos/bordes. No usar solo color
  para comunicar resultado. Entrega no se representa como uso confirmado.
- Mantener preferencias claras/oscuras y español/inglés. Sin alterar operaciones,
  permisos, modelos o integraciones. Validación humana de accesibilidad pendiente.

Referencia: [W3C, uso del color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color).
