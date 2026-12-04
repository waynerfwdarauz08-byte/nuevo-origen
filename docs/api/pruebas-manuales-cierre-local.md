# Revisión manual del cierre local — ADR 0029

Estas comprobaciones están pendientes del responsable. No equivalen a las
pruebas automatizadas registradas en TASKS.md.

1. Entrar como empresa y abrir una solicitud propia. Revisar historial, fechas
   y estados. Si tiene más de 50 eventos, usar **Cargar más** hasta el final;
   los eventos anteriores deben permanecer visibles, sin duplicarse.
2. Recargar: se vuelve al primer bloque sin borrar los eventos guardados.
   Los 206 eventos de las pruebas automáticas no se cargan en desarrollo.
3. Con otra empresa que no participe, intentar abrir esa solicitud: no debe
   mostrar su contenido. Sin sesión debe pedir acceso.
4. Escribir un mensaje propio en una conversación de prueba. Desde Mi cuenta,
   descargar los datos confirmando la contraseña actual. Buscar el mensaje en
   `mensajes_propios`; los mensajes de otras personas no deben incluirse.
5. Si hay un documento cargado por esa cuenta, comprobar sus metadatos en
   `documentos_propios`. El archivo original se descarga separadamente desde
   Documentos según permisos. Revisar el campo `exclusiones` del JSON.
6. Intentar descargar con contraseña incorrecta: no debe generar un archivo.
   No compartir la descarga: contiene datos personales propios.
7. Repetir navegación por teclado y revisión de estos controles a 360, 768 y
   1440 px. Comprobar errores, nombres de controles e idioma inglés/español.

La exportación integral de originales e historial de IA sigue pendiente. No se
ejecuta baja definitiva, no se envían correos y no se crean datos de demostración
en la base de desarrollo para facilitar estas comprobaciones.
