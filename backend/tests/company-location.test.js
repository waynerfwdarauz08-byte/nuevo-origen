const { test } = require("node:test");
const assert = require("node:assert/strict");
const { registro, perfilEmpresa } = require("../src/schemas/identity");

const base = { empresa: { nombre: "Empresa ficticia", sector: "Reciclaje", correo_contacto: "ficticia@example.test", ubicacion_publica: "Puntarenas", direccion_privada: "Referencia ficticia", latitud_privada: 9.975, longitud_privada: -84.839 }, usuario: { nombre: "Persona ficticia", correo: "persona@example.test", password: "clave-de-prueba-123" }, aceptaciones: [{ tipo: "terminos", version: "borrador", aceptada: true }, { tipo: "privacidad", version: "borrador", aceptada: true }] };
test("registro acepta ubicación privada completa y rechaza punto incompleto o fuera de rango", () => {
  assert.equal(registro.safeParse(base).success, true);
  assert.equal(registro.safeParse({ ...base, empresa: { ...base.empresa, longitud_privada: undefined } }).success, false);
  assert.equal(registro.safeParse({ ...base, empresa: { ...base.empresa, latitud_privada: 20 } }).success, false);
});
test("perfil empresarial permite cambios sin ubicación y valida los cambios de coordenadas", () => {
  assert.equal(perfilEmpresa.safeParse({ nombre: "Nuevo nombre" }).success, true);
  assert.equal(perfilEmpresa.safeParse({ latitud_privada: 9.9 }).success, false);
});
