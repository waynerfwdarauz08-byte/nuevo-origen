# Revisión de textos de interfaz — 2026-12-03

## Alcance realizado

Simplificación del lenguaje de inicio, registro, perfil, equipo, derechos,
documentos y Centro de IA, sin incorporar módulos de negocio. Se conservaron
la identidad visual, las rutas y los contratos de las operaciones existentes.

- Nombres de asistentes y errores de IA expresados en español comprensible.
  La presentación conserva los códigos y estados HTTP para soporte.
- Modelo, tokens y otros datos de diagnóstico bajo «Detalle para soporte»;
  los permisos de consulta no se ampliaron.
- Documentos explica aprobación, retiro y acceso. El aviso sobre compartir
  fragmentos con el servicio de IA sigue visible; el detalle identifica Groq.
- Políticas identificadas como documentos en revisión, sin alterar versiones
  aceptadas. Invitaciones y recuperación no afirman haber enviado correo.
- Inicio conserva la identificación de ejemplos ilustrativos. El estado técnico
  permanece en su pantalla separada; su enlace de pie requiere administración.
- Fotografías y recuperación administrativa usan instrucciones más claras.

## Evidencia ejecutada

- `cd frontend; npm run build`: correcto, 102 módulos.
- `cd frontend; npm test`: 6 aprobadas, 0 fallos, 0 omitidas.
- Revisión automatizada con Edge headless: Documentos, Actividad de Nori
  empresarial, chat Nori y configuración de plataforma, cada uno a 360, 768 y
  1440 px. Doce casos sin desplazamiento horizontal detectado.
- Apertura y cierre del menú privado con Enter a 360 y 768 px.
- Inspección de muestras de capturas: Documentos móvil, Nori móvil y actividad
  de plataforma en escritorio; detalles de soporte plegados inicialmente.
- `git diff --check`: sin errores de espacios; avisos de normalización LF/CRLF.

Artefactos locales excluidos de Git: `.local/text-review-2026-12-03/`.
La revisión usa cuentas ficticias en la base exclusiva de pruebas y un proveedor
ficticio para aislar la presentación. No utiliza sesiones del responsable ni
acredita respuestas reales de Groq o calidad semántica de los agentes.

## Pendiente

Revisión manual integral de todos los recorridos, lector de pantalla, contraste
y navegadores adicionales. Los ajustes visuales históricos siguen pendientes.
La cobertura anterior no certifica accesibilidad completa ni ausencia de errores
en todas las pantallas. No se publicó ni se subieron cambios a GitHub en esta tarea.
