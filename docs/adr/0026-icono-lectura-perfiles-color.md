# ADR 0026 — Icono de lectura y perfiles de visión del color

Fecha: 2026-12-03
Estado: DECISIÓN AUTORIZADA por el responsable

El responsable pide compactar el botón de lectura, identificar los tipos de
daltonismo al cambiar colores y pulir los controles relacionados. Sustituye la
ubicación del botón grande del ADR 0025; conserva su reproductor y límites.

- Icono de altavoz en cabecera, etiqueta accesible y ayuda al pasar el cursor.
  Área de 44 × 44 px con pictograma de 20 px. Sin franja de instrucciones fija.
  Durante la lectura permite pausar/continuar; los controles de parada permanecen.
- Enlace de salto de teclado al icono, foco visible, cabecera móvil con espacio
  entre controles y acción contextual de selección conservada.
- Selector opcional: protanopia, deuteranopia, tritanopia, acromatopsia, sin perfil
  y personalizado. Nomenclatura contrastada con el
  [National Eye Institute](https://www.nei.nih.gov/espanol/informacion-sobre-la-salud-ocular/enfermedades-y-afecciones-de-los-ojos/daltonismo/tipos-de-daltonismo).
- Son presets de interfaz, no diagnósticos o correcciones médicas: protanopia y
  deuteranopia inician azul/naranja; tritanopia violeta/turquesa; acromatopsia neutro.
  La persona puede cambiar la paleta, pasando a personalizado. No afirmar que la
  combinación está validada para todas las personas de un tipo.
- Compatibilidad con preferencias anteriores, persistencia solo local y
  restablecimiento. No enviar el perfil al backend ni añadir información clínica
  a la cuenta. Fotos y logo sin filtros; estados con texto y símbolos conservados.
