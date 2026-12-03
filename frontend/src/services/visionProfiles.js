// Preferencias visuales iniciales, no diagnósticos ni correcciones clínicas.
export const visionProfiles = [
  { value: "none", label: "Sin perfil", palette: "standard" },
  { value: "protanopia", label: "Protanopia", palette: "blue-orange" },
  { value: "deuteranopia", label: "Deuteranopia", palette: "blue-orange" },
  { value: "tritanopia", label: "Tritanopia", palette: "purple-teal" },
  { value: "achromatopsia", label: "Acromatopsia", palette: "neutral" },
  { value: "custom", label: "Personalizado" },
];
export function profilePalette(value, current = "standard") {
  return (
    visionProfiles.find((profile) => profile.value === value)?.palette ||
    current
  );
}
