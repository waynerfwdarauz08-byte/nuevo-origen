# Workflows de Nuevo Origen

## Flujos seleccionados para la demostración

1. `bienvenida.json`: registro de empresa y cuenta completado.
2. `inicio_sesion.json`: inicio de sesión confirmado.
3. `invitacion_aceptada.json`: invitación empresarial aceptada.

Los tres son avisos transaccionales; no dependen del consentimiento opcional
para comunicaciones. El backend conserva el evento en PostgreSQL y entrega a
n8n solo su ID, tipo, intento y firma temporal. El workflow devuelve el evento
al backend, que verifica firma y estado antes de enviar. n8n no recibe correo,
contraseña ni contenido del mensaje. Los fallos pueden reintentarse hasta tres
veces y no se presentan como entregas exitosas.

## Verificación local — 2026-12-11

Se importaron y publicaron copias de los tres flujos en una instancia local
n8n 2.50.8 aislada, enlazada solo a `127.0.0.1`. Los webhooks respondieron
HTTP 200 y llegaron a un receptor ficticio local en el puerto 3101. No se usó
el backend de Nuevo Origen, no se procesó la cola PostgreSQL y no se envió
ningún correo. La instancia y el receptor temporales se detuvieron al terminar.
El inicio de n8n también registró un intento bloqueado de consultar el registro
MCP externo (`EACCES`); no se estableció esa conexión y no afecta estos flujos.

Esto verifica la ruta webhook → nodo HTTP Request → receptor ficticio; no es una
prueba de extremo a extremo de firma, reintentos, idempotencia, estado SQL o
entrega Gmail. En la comprobación manual posterior, el webhook de bienvenida
llegó al backend y recibió `503 WORKFLOW_UNAVAILABLE` porque el correo estaba
deshabilitado. Después, el responsable verificó Gmail API sin enviar correo,
habilitó el correo local y reinició el backend. No se inició el worker.

Una consulta de solo lectura encontró 18 eventos locales pendientes (1
bienvenida y 17 inicios de sesión). No procesarlos en bloque. Desde `backend/`,
`npm run workflows:pending` lista IDs, tipos y estados sin destinatarios;
`npm run workflows:worker -- --event-id=<ID>` procesa solamente el evento
seleccionado. Ese comando puede enviar un correo real al usuario del evento.

## Entrega dirigida — 2026-12-12

El responsable reportó publicados los tres workflows en su instancia habitual.
`npm run mail:check` verificó Gmail API sin enviar correo. Después se procesó
solo el evento 19 (`bienvenida`) con `--event-id=19`; una consulta posterior de
PostgreSQL mostró estado `enviado`, un intento y sin error. Gmail aceptó el
mensaje y el responsable confirmó manualmente que lo recibió. Los 18 eventos
previos no se procesaron. La suite SQL automatizada no se ejecutó en
esta sesión porque falta la configuración local de la base exclusiva de pruebas.

Después se probaron de forma dirigida los eventos nuevos 20 (`inicio_sesion`)
y 22 (`invitacion_aceptada`); el responsable confirmó manualmente la recepción
de ambos correos. Esto completa la comprobación manual de entrega de los tres
tipos de evento en local. Quedaron pendientes los eventos históricos 1–18 y
un evento de inicio de sesión 21 generado durante las pruebas. No procesar ni
eliminar esos eventos sin decidir primero su destino. No se ha verificado el
alojamiento ni la entrega productiva de n8n.

Se incorporó un despachador automático al backend local: al arrancar establece
un límite con el mayor ID ya existente y sondea cada cinco segundos solo eventos
posteriores a ese límite. Así los registros nuevos del sitio pueden iniciar
ejecuciones en n8n sin ejecutar `workflows:worker` en otra terminal, y la cola
histórica no se envía por accidente. Tras reiniciar el backend y generar eventos
nuevos desde la página, el responsable confirmó manualmente que recibe los
correos automáticos. La revisión visual de esas ejecuciones en **Executions**
de n8n también fue confirmada manualmente por el responsable. Queda verificada
la ruta local página → backend → ejecución n8n → correo.

## Diferencia con el anteproyecto

El anteproyecto enumera tres automatizaciones de negocio: coincidencias,
seguimiento de solicitudes e informe de aprovechamiento. Los flujos de
bienvenida, inicio de sesión e invitación aceptada fueron elegidos después por
el responsable para la demostración. No se deben marcar como equivalentes a
los requisitos académicos sin confirmación del profesor; pueden requerirse los
flujos originales además de estos avisos.

## Pendiente antes de producción

- Determinar el destino de los eventos pendientes antiguos sin enviarlos por
  accidente.
- Verificar el despachador automático local observando una ejecución nueva en
  la interfaz de n8n, sin invocar el worker desde PowerShell.
- Mantener la prueba local de extremo a extremo documentada; el responsable ya
  confirmó la recepción controlada de bienvenida, inicio de sesión e invitación.
- Decidir el alojamiento productivo de n8n y configurar sus secretos/origen
  HTTPS sin compartirlos con el frontend.
- Confirmar qué tres workflows satisfacen la consigna académica y describir
  disparador, pasos y problema de negocio de cada uno.
- Probar fallos HTTP, timeout, reintentos e idempotencia sin duplicar mensajes.

No se ha elegido un proveedor de alojamiento para n8n ni se han habilitado
estos workflows en producción. Las exportaciones fuente están en esta carpeta;
las copias de prueba y el estado local se mantienen fuera de Git en `.local/`.
