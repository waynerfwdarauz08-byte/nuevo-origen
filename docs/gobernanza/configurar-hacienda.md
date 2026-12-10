# Tipo de cambio de Hacienda

La integración vigente de USD/CRC usa el endpoint público del Ministerio de
Hacienda: `GET https://api.hacienda.go.cr/indicadores/tc/dolar`.

No requiere token. El backend consulta compra y venta, conserva la fecha,
aplica una caché de cuatro horas y devuelve 503 si el servicio está caído o la
respuesta no tiene valores válidos. La consulta es informativa y no procesa
pagos ni fija las condiciones de un acuerdo.

El servicio BCCR anterior se conserva como código y documentación histórica;
no es la integración activa.
