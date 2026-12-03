import { useSyncExternalStore } from "react";
import english from "../locales/en.js";
const listeners = new Set();
let locale = "es";
try {
  locale =
    JSON.parse(localStorage.getItem("nuevo-origen-accesibilidad"))?.language ===
    "en"
      ? "en"
      : "es";
} catch {
  /* Sin almacenamiento. */
}
export function setLanguage(value) {
  const next = value === "en" ? "en" : "es";
  document.documentElement.lang = next;
  if (locale === next) return;
  locale = next;
  for (const notify of listeners) notify();
}
export function useLanguage() {
  return useSyncExternalStore(
    (callback) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    () => locale,
  );
}
export function uiText(text, values = {}) {
  if (text == null) return "";
  const translated = locale === "en" ? english[text] || text : text;
  return String(translated).replace(/\{(p\d+)\}/g, (match, key) =>
    key in values ? String(values[key]) : match,
  );
}
export const dateLocale = () => (locale === "en" ? "en-US" : "es-CR");
