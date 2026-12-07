# Política de privacidad — Nuevo Origen

Versión: 0.1
Estado: BORRADOR NO PUBLICABLE

Actualización técnica ADR 0032, aún sin proveedor de correo: recuperación opcional
preparada mediante SMTP. Si se habilita, se encola dirección cifrada y se genera
un enlace de uso único para cuentas activas. El destinatario y enlace temporal
se eliminan del payload tras aceptación SMTP, descarte o fallo definitivo; queda
metadata de operación sujeta a conservación pendiente de aprobar. La respuesta
pública no revela si existe cuenta. El proveedor recibirá dirección y mensaje
necesarios para el envío, sin conversaciones o documentos empresariales. Identidad
del proveedor, condiciones y configuración deben revisarse antes de activarlo;
esto no aprueba la política ni acredita una entrega real.
Fecha: 2026-11-24

Actualización técnica 2026-12-04 (ADR 0030), pendiente de aprobación de este
borrador: acceso opcional con Google Identity Services. La implementación
preparada verifica identidad básica y conserva identificador externo y fecha de
vínculo para cuentas que lo elijan. Según ADR 0031, el SDK oficial se carga al
mostrar el botón en acceso, registro o perfil si Google está habilitado;
Google recibe la interacción del navegador necesaria para autenticar. No se
solicitan mensajes de Gmail, archivos Drive o documentos empresariales. No se
guardan tokens Google; desafíos temporales de diez minutos persisten como hash.
El titular puede desvincular Google confirmando su contraseña propia. Plazos
definitivos de conservación, contacto, configuración real y uso productivo
siguen pendientes. Esta nota no convierte la política en documento definitivo.

## 1. Responsable

Responsable del tratamiento: PENDIENTE.
Canal de privacidad: PENDIENTE.
Fecha de entrada en vigor: PENDIENTE.

No publicar hasta identificar al responsable y un canal funcional.

## 2. Alcance

Esta política describe el tratamiento previsto de datos personales
en Nuevo Origen.

Debe actualizarse para reflejar proveedores, ubicaciones,
funciones y controles efectivamente implementados.

## 3. Datos tratados

Según la función utilizada:
- Nombre y correo de usuarios.
- Empresa y funciones asignadas.
- Información empresarial y ubicación.
- Publicaciones y fotografías.
- Solicitudes, conversaciones, acuerdos y entregas.
- Documentos aportados.
- Aceptaciones y solicitudes de derechos.
- Metadatos técnicos y de uso de IA.

No se solicitan datos personales sensibles como requisito general.

## 4. Finalidades

- Registrar y autenticar usuarios.
- Administrar empresas y equipos.
- Publicar y encontrar materiales.
- Gestionar solicitudes, acuerdos y entregas.
- Prestar asistencia de IA autorizada.
- Enviar avisos operativos.
- Proteger el servicio y atender solicitudes.
- Calcular indicadores a partir de operaciones registradas.

Las finalidades opcionales deben explicarse y gestionarse
por separado, con posibilidad de revocación.

## 5. Visibilidad

El catálogo mostrará únicamente campos definidos como públicos.
Documentos privados, contactos internos y conversaciones tendrán
acceso limitado por empresa, participación y función.

La ubicación exacta no será pública por defecto.

## 6. IA y servicios externos

El contexto enviado a IA debe limitarse a información necesaria
y autorizada.

Proveedores, países o regiones y condiciones de tratamiento:
PENDIENTES DE DEFINICIÓN.

No afirmar que los proveedores no conservan datos ni los utilizan
para entrenamiento sin verificar las condiciones contratadas.

## 7. Conservación

Aplicar la política de conservación y eliminación.
Los plazos iniciales son propuestas operativas sujetas
a revisión de necesidad y normativa aplicable.

## 8. Solicitudes de las personas

El sistema deberá permitir:
- Consultar información propia.
- Corregir datos.
- Solicitar exportación.
- Solicitar eliminación o anonimización.
- Revocar consentimientos opcionales.

Debe verificarse la identidad y limitar la respuesta a información
que la persona tenga derecho a recibir.

Las solicitudes sobre una empresa o acuerdos compartidos requieren
evaluar representación y datos de terceros.

Canal y procedimiento definitivo: PENDIENTES.

## 9. Seguridad

El diseño contempla control de acceso, protección de credenciales,
validación, registros depurados y recuperación.

Antes de publicar, sustituir esta descripción por controles
implementados y verificados.

No prometer seguridad absoluta.

## 10. Cambios

Mantener versiones y fecha de vigencia.
Registrar las aceptaciones que correspondan.
Informar cambios relevantes mediante un mecanismo definido.

## 11. Revisión previa a publicación

- Responsable y contacto.
- Proveedores y regiones.
- Campos y finalidades reales.
- Conservación.
- Procedimiento de derechos.
- Funcionamiento de consentimientos.
- Revisión frente a normativa vigente.
