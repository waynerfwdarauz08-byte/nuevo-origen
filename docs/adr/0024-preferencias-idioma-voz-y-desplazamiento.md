# ADR 0024 — Accesibilidad ampliada, idioma y control de desplazamiento

Fecha: 2026-12-03
Estado: DECISIÓN AUTORIZADA por solicitud del responsable

Complementa ADR 0022/0023. El responsable informa que al desplazar notificaciones
y accesibilidad se mueve el fondo, y solicita modo oscuro, inglés/español y voz.

- Bloqueo compartido del desplazamiento del documento mientras cualquiera de
  estas ventanas esté abierta; restaurar posición y estilos al cerrar la última.
  El contenido de la ventana conserva su propio scroll, sin propagación al fondo.
  Notificaciones sigue como cuadro no modal junto a la campanita, sin fondo oscuro.
- Preferencias locales: tema claro/oscuro, contraste, texto, espaciado, enlaces,
  movimiento e idioma. No guardar credenciales, textos leídos o datos empresariales
  en el navegador por esta función.
- Catálogo de traducciones propias de interfaz. Conservar claves de rutas, IDs,
  enums, valores de opciones y contratos enviados al backend. Cambiar idioma sin
  desmontar formularios ni reiniciar sesión. Actualizar lang y formato de fechas.
- Los contenidos empresariales, respuestas de Nori y documentos conservan su
  idioma original. Las políticas vigentes no se traducen o versionan automáticamente.
  Cualquier mensaje dinámico sin traducción explícita conserva el original.
- Lectura en voz alta iniciada expresamente por la persona, de selección o texto
  visible del contenido principal. Excluir campos de entrada y contenido oculto.
  Voces locales de Web Speech API únicamente; no integrar un proveedor remoto,
  pedir micrófono ni enviar el texto para sintetizarlo. Si falta voz local del
  idioma, explicar cómo habilitarla y no fingir audio o elegir una voz remota.
- Elegir voz y velocidad; pausar, continuar y detener. Cancelar al cambiar ruta
  o idioma. No leer automáticamente ni presentar esta ayuda como lector de pantalla.
- Modo oscuro conserva el logo oficial sin recolorearlo. Preferencias no equivalen
  a certificación WCAG. Ver evidencia y límites en TASKS.md.

Referencias técnicas consultadas: [scroll chaining](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overscroll-behavior),
[voces locales](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService)
y [síntesis de voz](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis).
