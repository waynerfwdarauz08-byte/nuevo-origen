# Workflows de correo en n8n

Tres exportaciones: `bienvenida.json`, `inicio_sesion.json` e
`invitacion_aceptada.json`. El disparador es un evento confirmado en
PostgreSQL: registro completado, sesión creada o invitación aceptada. La
aplicación guarda el evento en la misma transacción que su operación cuando
el correo está habilitado. Con el correo deshabilitado no crea una cola de
mensajes que luego se enviarían inesperadamente. El
trabajador entrega a n8n solo ID, tipo, intento y firma temporal. Cada
workflow pide al backend que envíe el correo; n8n no recibe direcciones,
contraseñas ni el contenido de mensajes. El backend comprueba la firma y el
estado del evento antes de enviar. El resultado queda en la cola SQL.

Problema de negocio: informar al titular que se creó su cuenta, que se
inició sesión o que se aceptó su invitación. Los correos son avisos
transaccionales; el consentimiento para comunicaciones opcionales no los
activa ni los sustituye. El transporte configurado puede ser Gmail API o
SMTP TLS. Un fallo deja el evento pendiente para hasta tres intentos;
no se presenta como correo enviado.

## Instancia local aislada

La instalación de prueba se mantiene en `.local/n8n/` y su estado en
`.local/n8n-data/`, fuera de Git. Se importan los tres JSON, se publican y
se inicia n8n solo en `127.0.0.1:5678`. Se requiere `WORKFLOW_SHARED_SECRET`
de 32 a 64 bytes aleatorios en hexadecimal, solo en `backend/.env`, y
`N8N_WEBHOOK_BASE=http://127.0.0.1:5678/webhook`. El backend debe estar
reiniciado con la migración aditiva aplicada. El trabajador se inicia desde
`backend/` con `npm run workflows:worker`; `-- --once` procesa como máximo
un evento. No ejecutar el trabajador de pruebas contra producción.

La exportación usa `http://127.0.0.1:3001/api/workflows/entregar` como
destino local. Para producción hay que reemplazar ese destino por HTTPS,
definir alojamiento de n8n y sus secretos, revisar términos del servicio,
importar/publicar los workflows y probar entrega real. No se ha realizado
esa conexión productiva. La instancia local se detiene tras la prueba; no
forma parte de Render, Vercel ni Supabase.

`build.mjs` regenera las exportaciones y debe revisarse antes de ejecutarlo.
