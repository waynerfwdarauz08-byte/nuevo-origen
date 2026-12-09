# ADR 0038 — Ubicación privada y análisis provincial

Fecha: 2026-12-09  
Estado: aceptado para desarrollo local

## Contexto

El mapa anterior mostraba puntos provinciales aproximados, pero el registro no
permitía señalar la ubicación de la empresa. La administración necesita conocer
cuántas empresas activas hay en cada provincia sin exponer domicilios.

## Decisión

- El registro solicita una provincia pública, una dirección escrita privada y
  un punto privado marcado en OpenStreetMap; los campos de coordenadas ofrecen
  una alternativa de teclado. No se consulta un geocodificador externo.
- Las coordenadas se añaden como columnas anulables a `empresas` para conservar
  las cuentas existentes. El backend exige que lleguen juntas y dentro del
  rango configurado. Este rango no verifica límites administrativos exactos.
- Solo el perfil privado de la empresa devuelve dirección y coordenadas. El
  mapa público y el administrativo usan únicamente provincia y puntos en su
  cabecera aproximada; nunca publican el punto elegido.
- Administración ve totales de empresas activas y distribución por provincia
  basados en PostgreSQL. Las empresas sin provincia reconocible se cuentan y
  listan, sin fabricarles un punto en el mapa. El mapa público sigue limitado
  a empresas con ofertas publicadas.

## Verificación pendiente

Comprobar con el responsable registro real, persistencia, teselas con red,
teclado y presentación a 360, 768 y 1440 px. Los textos de privacidad deberán
revisar expresamente esta nueva captura de ubicación antes de uso real.
