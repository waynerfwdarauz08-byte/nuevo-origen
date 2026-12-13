const { test } = require("node:test");
const assert = require("node:assert/strict");
const { comparisonReply } = require("../src/services/agents/ag10-reply");

test("AG-10 explains the computed weights consistently and cites only compared data", () => {
  const sources = [
    {
      id: "necesidad:2",
      titulo: "Cartón",
      ruta: "/mi-espacio/necesidades/2",
      datos: {
        cantidad: "3.000",
        unidad: { nombre: "metro" },
        categoria: { nombre: "Papel y cartón" },
      },
    },
    {
      id: "oferta:4",
      titulo: "Cartón recuperado",
      ruta: "/materiales/4",
      datos: {
        cantidad_disponible: "15.000",
        unidad: { nombre: "metro" },
        categoria: { nombre: "Papel y cartón" },
        cantidad_suficiente: true,
      },
    },
  ];
  const result = comparisonReply(sources, {
    comparacion: [
      {
        id: "oferta:4",
        titulo: "Cartón recuperado",
        porcentaje_orientativo: 100,
        ventajas: ["Cantidad declarada suficiente."],
        limitaciones: [],
      },
    ],
  });

  assert.match(result.respuesta, /40 puntos por coincidencia de categoría, unidad y restricciones/);
  assert.match(result.respuesta, /60 puntos por cantidad suficiente/);
  assert.doesNotMatch(result.respuesta, /Declaraciones de no peligrosidad|aprovechabilidad cumplidas/);
  assert.doesNotMatch(result.respuesta, /60 puntos por coincidencia/);
  assert.match(result.limitaciones[0], /no evalúa calidad técnica, seguridad, precio total, logística/);
});

test("AG-10 does not invent a score when explicit need properties remain unknown", () => {
  const result = comparisonReply(
    [
      {
        id: "necesidad:2",
        titulo: "Cartón",
        ruta: "/mi-espacio/necesidades/2",
        datos: { cantidad: "3", unidad: { nombre: "metro" } },
      },
      {
        id: "oferta:4",
        titulo: "Cartón recuperado",
        ruta: "/materiales/4",
        datos: {
          cantidad_disponible: "15",
          unidad: { nombre: "metro" },
          propiedades_por_validar: ["propiedad-1"],
        },
      },
    ],
    {
      comparacion: [
        {
          id: "oferta:4",
          titulo: "Cartón recuperado",
          porcentaje_orientativo: null,
          ventajas: [],
          limitaciones: ["Hay propiedades sin verificar."],
        },
      ],
    },
  );

  assert.match(result.respuesta, /Porcentaje: no calculado porque faltan datos/);
  assert.doesNotMatch(result.respuesta, /Ajuste orientativo: \d+%/);
});
