import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { useLanguage, uiText } from "../services/i18n";
import {
  currentSelection,
  readableContent,
  speechChunks,
} from "../services/reading";
const ReadingContext = createContext(null);
export function useReading() {
  return useContext(ReadingContext);
}
export default function ReadingProvider({ children }) {
  const language = useLanguage(),
    location = useLocation();
  const [voices, setVoices] = useState([]),
    [voiceName, setVoiceName] = useState(""),
    [rate, setRate] = useState("1"),
    [state, setState] = useState("idle"),
    [error, setError] = useState(""),
    [selection, setSelection] = useState(null),
    [dismissed, setDismissed] = useState(false);
  const generation = useRef(0),
    utterance = useRef(null),
    selectionText = useRef("");
  const supported =
    typeof window.speechSynthesis !== "undefined" &&
    typeof window.SpeechSynthesisUtterance !== "undefined";
  const local = voices.filter(
    (v) => v.localService && v.lang.toLowerCase().startsWith(language),
  );
  function stop() {
    generation.current++;
    if (supported) window.speechSynthesis.cancel();
    utterance.current = null;
    setState("idle");
  }
  useEffect(() => {
    if (!supported) return;
    const update = () => setVoices(window.speechSynthesis.getVoices());
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", update);
      generation.current++;
      window.speechSynthesis.cancel();
    };
  }, [supported]);
  useEffect(() => {
    stop();
    setError("");
    setSelection(null);
    selectionText.current = "";
    setDismissed(false);
  }, [location.key, language]);
  useEffect(() => {
    setVoiceName("");
  }, [language]);
  useEffect(() => {
    function update() {
      // No perder la selección al enfocar sus propios controles con teclado.
      if (document.activeElement?.closest("[data-reading-controls]")) return;
      if (
        document.activeElement?.matches(
          'input,textarea,select,[contenteditable="true"]',
        )
      ) {
        selectionText.current = "";
        setSelection(null);
        return;
      }
      const next = currentSelection(document.getElementById("contenido"));
      if (next?.text !== selectionText.current) setDismissed(false);
      selectionText.current = next?.text || "";
      setSelection(next);
    }
    const escape = (e) => {
      if (e.key === "Escape") setDismissed(true);
    };
    document.addEventListener("selectionchange", update);
    document.addEventListener("pointerup", update);
    document.addEventListener("keyup", update);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      document.removeEventListener("selectionchange", update);
      document.removeEventListener("pointerup", update);
      document.removeEventListener("keyup", update);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, []);
  function readText(text) {
    stop();
    setError("");
    if (!supported) {
      setError("Este navegador no ofrece lectura en voz alta.");
      return;
    }
    const voice = local.find((v) => v.voiceURI === voiceName) || local[0];
    if (!voice) {
      setError(
        "No hay una voz local para este idioma. Instalá una voz del sistema y volvé a abrir el navegador.",
      );
      return;
    }
    if (!text) {
      setError("No hay texto visible para leer en esta página.");
      return;
    }
    if (text.length > 100000) {
      setError(
        "La página es muy extensa. Seleccioná el texto que querés escuchar.",
      );
      return;
    }
    const chunks = speechChunks(text),
      token = generation.current;
    setState("speaking");
    setDismissed(true);
    function next() {
      if (generation.current !== token) return;
      const text = chunks.shift();
      if (!text) {
        utterance.current = null;
        setState("idle");
        return;
      }
      const item = new SpeechSynthesisUtterance(text);
      item.voice = voice;
      item.lang = voice.lang;
      item.rate = Number(rate);
      item.onend = next;
      item.onerror = (event) => {
        if (
          generation.current !== token ||
          ["interrupted", "canceled"].includes(event.error)
        )
          return;
        setError("No pudimos reproducir la lectura. Probá otra voz local.");
        stop();
      };
      utterance.current = item;
      window.speechSynthesis.speak(item);
    }
    next();
  }
  const readPage = () => {
    const main = document.getElementById("contenido");
    readText(readableContent(main?.querySelector(".workspace-content") || main));
  };
  const readSelection = () => readText(selection?.text || "");
  const read = () => (selection?.text ? readSelection() : readPage());
  function pause() {
    if (state === "paused") {
      window.speechSynthesis.resume();
      setState("speaking");
    } else {
      window.speechSynthesis.pause();
      setState("paused");
    }
  }
  const value = {
    supported,
    local,
    voiceName,
    setVoiceName,
    rate,
    setRate,
    state,
    error,
    selection,
    dismissed,
    dismissSelection: () => setDismissed(true),
    readPage,
    readSelection,
    read,
    pause,
    stop,
  };
  return (
    <ReadingContext.Provider value={value}>
      {children}
      {state !== "idle" &&
        createPortal(
          <div
            className="reader-toolbar"
            data-reading-controls
            role="region"
            aria-label={uiText("Control de lectura")}
          >
            <span role="status">
              {uiText(
                state === "paused" ? "Lectura en pausa" : "Lectura en curso",
              )}
            </span>
            <button onClick={pause}>
              {uiText(
                state === "paused" ? "Continuar lectura" : "Pausar lectura",
              )}
            </button>
            <button onClick={stop}>{uiText("Detener lectura")}</button>
          </div>,
          document.body,
        )}
    </ReadingContext.Provider>
  );
}
