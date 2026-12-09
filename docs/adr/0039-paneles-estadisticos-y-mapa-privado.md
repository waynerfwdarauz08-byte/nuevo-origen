# ADR 0039 — Paneles estadísticos y mapa privado

Fecha: 2026-12-09  
Estado: aceptado para desarrollo local

## Contexto

El enlace al mapa abría una ruta pública sin panel lateral. Los indicadores de
aprovechamiento existentes no mostraban recuentos de publicaciones y operaciones
para cada empresa ni un panorama agregado para administración de plataforma.

## Decisión

- Conservar `/mapa` público y añadir `/mi-espacio/mapa` dentro del marco privado.
  El menú lateral se puede contraer y expandir; la preferencia visual se guarda
  localmente. El mapa recalcula su tamaño cuando cambia el espacio disponible.
- Añadir estadísticas leídas de PostgreSQL: ofertas y necesidades por estado,
  altas mensuales, acuerdos no cancelados, entregas registradas y entregas con
  aprovechamiento confirmado. Empresa usa su ID de la sesión; plataforma ve
  solo agregados autorizados. Moderación no hereda acceso global.
- «Ofertas de venta con entrega» cuenta ofertas distintas en acuerdos de venta
  que tienen una entrega registrada de esa oferta. No representa cobro,
  facturación ni productos nuevos vendidos. Las cantidades de unidades
  incompatibles no se suman.
- Mostrar valores numéricos junto a cada gráfica; una barra o color por sí solo
  no comunica el dato.

## Pendiente

Validación manual con cuentas reales de desarrollo, contraste y teclado en los
tamaños previstos. No hay métricas de pagos porque la aplicación no procesa ni
verifica pagos.
