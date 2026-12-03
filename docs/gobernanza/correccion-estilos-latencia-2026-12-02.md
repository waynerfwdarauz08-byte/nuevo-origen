# Corrección de estilos y latencia — 2026-12-02

El responsable reportó botones sin estilo y demora ante un saludo. Se corrigió
la base compartida de controles y la orientación de Nori, conservando arquitectura,
marca, modelo y datos. No se rediseñó el inicio ni se añadieron módulos de negocio.

## Hallazgos y cambios

Las reglas `.workspace button:not(...)` tenían más especificidad que varios
controles del chat. Se redujo su especificidad con `:where`, conservando el estilo
base para acciones que no tienen uno propio. Los botones sin clase en contenido
público reciben la base de marca. Se unificaron selectores, controles de archivo,
estados deshabilitados y foco; el envío del chat tiene 44 × 44 píxeles y no hereda
relleno de botones generales. Las etiquetas de funciones mantienen disposición
horizontal. El nombre del archivo se muestra completo con ajuste de línea.

La navegación privada móvil cortaba enlaces en una fila desplazable. Ahora tiene
un control desplegable accesible con `aria-expanded` y `aria-controls`; los enlaces
se distribuyen en varias líneas al abrirlo. El escritorio conserva su menú lateral.

Se observaron ejecuciones pendientes con antigüedad superior al presupuesto de
respuesta; una consulta anterior completada registraba 2520 ms y 813 tokens.
Estos metadatos no prueban por sí solos la causa de cada demora reportada.
Un saludo podía heredar el especialista anterior; ahora vuelve a AG-01 y omite
memoria innecesaria. La orientación solicita respuesta breve y utiliza esfuerzo
`low` y hasta 1024 tokens de generación; especialistas mantienen `medium` y 2048.
Se conservan Groq/openai/gpt-oss-120b, esquema estricto, permisos, cuotas y ZDR.
[Groq documenta estos niveles de razonamiento](https://console.groq.com/docs/reasoning).

La espera activa conserva treinta segundos. Las ejecuciones huérfanas con más de
cuarenta y cinco segundos se marcan interrumpidas/fallidas al reconciliar el chat
o reservar otra ejecución del titular. No se descuenta su consumo por suposición,
no se borran mensajes y no se repite una llamada automáticamente. Esto cubre
interrupciones del proceso local; no garantiza disponibilidad del proveedor.

## Evidencia

`npm run nori:evaluate -- --saludo`, base exclusiva de pruebas y datos ficticios:
respuesta real de Groq completada, 782 ms del servicio completo, 675 ms de ejecución,
77 tokens, persistencia comprobada. Es una muestra sin control estadístico; no
equivale a latencia del navegador ni a p95. No se afirma una reducción porcentual
comparando muestras de preguntas, estados o condiciones diferentes.

El canal CUA nativo continuó no disponible. Se utilizó Playwright temporal con
Edge headless instalado, sin acceder al perfil del usuario. Un backend efímero
apuntó exclusivamente a `nuevo_origen_test`; la interfaz utilizó sus API reales
de autenticación y persistencia. Solo el proveedor de IA de esa revisión visual
fue un fixture identificado. Ninguna respuesta ficticia se habilitó en desarrollo.

Doce capturas: Documentos, Nori, Supervisión empresarial y configuración de
plataforma, en 360/768/1440 px. Sin desbordamiento horizontal del documento en los
doce casos. Menú móvil activado con Enter; estilos calculados verificados.
Muestras inspeccionadas visualmente y artefactos ignorados por Git en
`.local/visual-review/`. No se extrapola esta evidencia a todas las pantallas,
todos los navegadores, contraste completo o lector de pantalla.

Pruebas técnicas focalizadas: 40/40 en MySQL y 40/40 en PostgreSQL, sin fallos ni
omisiones. Frontend: 6/6 y compilación de 101 módulos. Estos cuarenta tests no son
el banco académico de cuarenta casos semánticos. Resultados y límites en TASKS.md.
No hubo migraciones,
reinicios de bases, cambios de motor, push ni despliegue en esta corrección.
