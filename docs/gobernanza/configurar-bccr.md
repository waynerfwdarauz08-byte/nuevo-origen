# Consulta oficial BCCR — configuración pendiente

La aplicación consulta desde el backend los indicadores 317 (compra) y 318
(venta) en la API REST del BCCR. La consulta muestra fecha, fuente y ambos
valores. No procesa pagos ni convierte importes contractuales automáticamente.

1. Ingresar al [centro de ayuda del BCCR](https://sdd.bccr.fi.cr/es/IndicadoresEconomicos/Inicio/CentroDeAyuda) y solicitar el acceso al **API REST SDDE** documentado por el Banco. Confirmar con el BCCR cómo se obtiene su token Bearer; el token del web service anterior puede ser distinto.
2. Guardar el token exclusivamente como `BCCR_API_TOKEN` en el entorno privado del backend. No ponerlo en `VITE_*`, Git, capturas, comentarios o el chat.
3. Consultar `GET /api/tipo-cambio/usd` y comprobar que aparecen compra, venta, fechas válidas y la fuente. Si devuelve 503, revisar autorización, vigencia del token, formato de respuesta y disponibilidad oficial; no mostrar un valor ficticio.
4. Repetir la comprobación en Render cuando se configure allí. Los acuerdos siguen requiriendo aceptación expresa de las partes sobre monto y fecha aplicable.

Fuentes: [estándar REST del BCCR](https://gee.bccr.fi.cr/indicadoreseconomicos/Documentos/DocumentosMetodologiasNotasTecnicas/Estandar_API_SDDE.pdf) y [guía de indicadores 317/318](https://gee.bccr.fi.cr/indicadores/Documentos/WEBSERVICES%20DE%20INDICADORES%20ECONOMICOS.pdf).

**Estado:** código y pruebas con respuesta controlada preparados; token y consulta real pendientes.
