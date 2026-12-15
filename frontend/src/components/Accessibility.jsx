import { uiText } from "../services/i18n.js";
import { useEffect, useRef, useState } from "react";
import { useScrollLock } from "../services/scrollLock";
import { setLanguage } from "../services/i18n";
import ReadingControls from "./ReadingControls";
import StatusBadge from "./StatusBadge";
import { visionProfiles, profilePalette } from "../services/visionProfiles";
const defaults = {
  size: "normal",
  contrast: false,
  motion: false,
  theme: "light",
  language: "es",
  spacing: false,
  links: false,
  colorVision: "standard",
  strongFocus: false,
  visionProfile: "none",
};
const key = "nuevo-origen-accesibilidad";
function load() {
  try {
    const p = JSON.parse(localStorage.getItem(key));
    return {
      size: ["normal", "grande", "muy-grande"].includes(p?.size)
        ? p.size
        : "normal",
      contrast: p?.contrast === true,
      motion: p?.motion === true,
      theme: p?.theme === "dark" ? "dark" : "light",
      language: p?.language === "en" ? "en" : "es",
      spacing: p?.spacing === true,
      links: p?.links === true,
      colorVision: ["blue-orange", "purple-teal", "neutral"].includes(
        p?.colorVision,
      )
        ? p.colorVision
        : "standard",
      strongFocus: p?.strongFocus === true,
      visionProfile: visionProfiles.some(
        (profile) => profile.value === p?.visionProfile,
      )
        ? p.visionProfile
        : p?.colorVision && p.colorVision !== "standard"
          ? "custom"
          : "none",
    };
  } catch {
    return defaults;
  }
}
export default function Accessibility() {
  const [prefs, setPrefs] = useState(load),
    [open, setOpen] = useState(false),
    dialog = useRef(null),
    trigger = useRef(null);
  useScrollLock(open);
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.textSize = prefs.size;
    html.dataset.contrast = String(prefs.contrast);
    html.dataset.reducedMotion = String(prefs.motion);
    html.dataset.theme = prefs.theme;
    html.dataset.readingSpacing = String(prefs.spacing);
    html.dataset.highlightLinks = String(prefs.links);
    html.dataset.colorVision = prefs.colorVision;
    html.dataset.strongFocus = String(prefs.strongFocus);
    setLanguage(prefs.language);
    try {
      localStorage.setItem(key, JSON.stringify(prefs));
    } catch {
      /* Las preferencias siguen funcionando sin almacenamiento. */
    }
  }, [prefs]);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="header-tool accessibility-trigger"
        aria-label={uiText("Preferencias de accesibilidad")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          const panel = dialog.current;
          if (!panel) return;
          if (!panel.open) panel.showModal();
          panel.scrollTop = 0;
          setOpen(true);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <circle cx="12" cy="4" r="2" />
          <path d="M3 8h18M12 7v7m0-4-5 11m5-11 5 11" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        className="utility-dialog accessibility-dialog"
        aria-labelledby="accessibility-title"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
      >
        <div className="utility-dialog__heading">
          <h2 id="accessibility-title">{uiText("Accesibilidad")}</h2>
          <button type="button" onClick={() => dialog.current?.close()}>
            {uiText("Cerrar")}
          </button>
        </div>
        <p>
          {uiText(
            "Ajust\xE1 la lectura a tu comodidad. Las preferencias se guardan en este navegador.",
          )}
        </p>
        <fieldset className="accessibility-group">
          <legend>{uiText("Lectura y presentación")}</legend>
          <label htmlFor="accessibility-text-size">
            {uiText("Tama\xF1o del texto")}
          </label>
          <select
            id="accessibility-text-size"
            value={prefs.size}
            onChange={(e) =>
              setPrefs({
                ...prefs,
                size: e.target.value,
              })
            }
          >
            <option value="normal">{uiText("Normal")}</option>
            <option value="grande">{uiText("Grande")}</option>
            <option value="muy-grande">{uiText("Muy grande")}</option>
          </select>
          <label className="check-row">
            <input
              type="checkbox"
              checked={prefs.theme === "dark"}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  theme: e.target.checked ? "dark" : "light",
                })
              }
            />
            {uiText("Modo oscuro")}
          </label>
        </fieldset>
        <fieldset className="accessibility-group">
          <legend>{uiText("Idioma")}</legend>
          <label htmlFor="accessibility-language">
            {uiText("Idioma de la interfaz")}
          </label>
          <select
            id="accessibility-language"
            value={prefs.language}
            onChange={(e) =>
              setPrefs({
                ...prefs,
                language: e.target.value,
              })
            }
          >
            <option value="es">{uiText("Espa\xF1ol")}</option>
            <option value="en">{uiText("English")}</option>
          </select>
          <p>
            {uiText(
              "Los mensajes, materiales y documentos conservan su idioma original.",
            )}
          </p>
        </fieldset>
        <fieldset className="accessibility-group accessibility-group--visual">
          <legend>{uiText("Ayudas visuales")}</legend>
          <label htmlFor="accessibility-vision-profile">
            {uiText("Perfil de visión del color")}
          </label>
          <select
            id="accessibility-vision-profile"
            value={prefs.visionProfile}
            onChange={(e) =>
              setPrefs({
                ...prefs,
                visionProfile: e.target.value,
                colorVision: profilePalette(e.target.value, prefs.colorVision),
              })
            }
          >
            {visionProfiles.map((profile) => (
              <option key={profile.value} value={profile.value}>
                {uiText(profile.label)}
              </option>
            ))}
          </select>
          <p className="accessibility-hint">
            {uiText(
              "Cada perfil aplica una paleta inicial que podés ajustar. Si no conocés el tipo, elegí Personalizado. No es una corrección de la visión.",
            )}
          </p>
          <label htmlFor="accessibility-color-vision">
            {uiText("Colores alternativos")}
          </label>
          <select
            id="accessibility-color-vision"
            value={prefs.colorVision}
            onChange={(e) =>
              setPrefs({
                ...prefs,
                colorVision: e.target.value,
                visionProfile:
                  e.target.value === "standard" ? "none" : "custom",
              })
            }
          >
            <option value="standard">{uiText("Colores de la marca")}</option>
            <option value="blue-orange">{uiText("Azul y naranja")}</option>
            <option value="purple-teal">{uiText("Violeta y turquesa")}</option>
            <option value="neutral">
              {uiText("Neutro: distinguir sin color")}
            </option>
          </select>
          <p>
            {uiText(
              "Elegí la combinación que te resulte más fácil distinguir. No modifica las fotos ni el logo.",
            )}
          </p>
          <div
            className="vision-preview"
            aria-label={uiText("Ejemplo de estados con texto y símbolos")}
          >
            <StatusBadge value="confirmado" />
            <StatusBadge value="pendiente" />
            <StatusBadge value="rechazada" />
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={prefs.strongFocus}
              onChange={(e) =>
                setPrefs({ ...prefs, strongFocus: e.target.checked })
              }
            />
            {uiText("Foco de teclado reforzado")}
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={prefs.spacing}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  spacing: e.target.checked,
                })
              }
            />
            {uiText("Ampliar espaciado de lectura")}
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={prefs.links}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  links: e.target.checked,
                })
              }
            />
            {uiText("Resaltar enlaces")}
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={prefs.contrast}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  contrast: e.target.checked,
                })
              }
            />
            {uiText("Mayor contraste")}
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={prefs.motion}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  motion: e.target.checked,
                })
              }
            />
            {uiText("Reducir movimiento")}
          </label>
        </fieldset>
        <fieldset className="accessibility-group">
          <legend>{uiText("Escuchar el contenido")}</legend>
          <ReadingControls />
        </fieldset>
        <button
          onClick={() =>
            setPrefs({
              ...defaults,
            })
          }
        >
          {uiText("Restablecer preferencias")}
        </button>
        <p>
          {uiText(
            "Tambi\xE9n pod\xE9s ampliar con el zoom del navegador y recorrer la p\xE1gina con Tab y May\xFAs + Tab.",
          )}
        </p>
      </dialog>
    </>
  );
}
