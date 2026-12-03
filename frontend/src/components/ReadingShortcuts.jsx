import { createPortal } from "react-dom";
import { useReading } from "./ReadingProvider";
import { uiText } from "../services/i18n";
function Speaker() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M4 9h4l5-4v14l-5-4H4V9Zm12-1c3 2 3 6 0 8m3-11c5 4 5 10 0 14" />
    </svg>
  );
}
export function ReadingButton() {
  const reader = useReading();
  const label = uiText(
    reader.state === "idle"
      ? "Escuchar esta página"
      : reader.state === "paused"
        ? "Continuar lectura"
        : "Pausar lectura",
  );
  return (
    <button
      id="listen-current-page"
      type="button"
      className="header-tool listen-page"
      data-reading-controls
      aria-label={label}
      title={label}
      onClick={reader.state === "idle" ? reader.readPage : reader.pause}
    >
      {reader.state === "idle" ? (
        <Speaker />
      ) : (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          {reader.state === "paused" ? (
            <path d="m8 4 12 8-12 8V4Z" />
          ) : (
            <path d="M6 4h4v16H6V4Zm8 0h4v16h-4V4Z" />
          )}
        </svg>
      )}
    </button>
  );
}
export default function ReadingShortcuts() {
  const reader = useReading();
  function readSelected() {
    reader.readSelection();
    requestAnimationFrame(() =>
      document
        .querySelector(".reader-toolbar button")
        ?.focus({ preventScroll: true }),
    );
  }
  const width = Math.min(320, window.innerWidth - 24);
  const popup =
    reader.selection &&
    !reader.dismissed &&
    reader.selection.bottom > 0 &&
    reader.selection.top < window.innerHeight;
  return (
    <>
      {reader.error && (
        <div className="reading-shortcuts page-width" data-reading-controls>
          <p className="reading-error" role="alert">
            {uiText(reader.error)}
          </p>
        </div>
      )}
      {popup &&
        createPortal(
          <div
            data-reading-controls
            className="selection-reader"
            role="group"
            aria-label={uiText("Leer texto seleccionado")}
            style={{
              width,
              left: Math.max(
                12,
                Math.min(reader.selection.left, window.innerWidth - width - 12),
              ),
              top: Math.max(
                12,
                Math.min(reader.selection.bottom + 8, window.innerHeight - 90),
              ),
            }}
          >
            <button
              type="button"
              onPointerDown={(e) => e.preventDefault()}
              onClick={readSelected}
            >
              <Speaker />
              {uiText("Escuchar selección")}
            </button>
            <button
              type="button"
              aria-label={uiText("Ocultar lectura de selección")}
              onPointerDown={(e) => e.preventDefault()}
              onClick={reader.dismissSelection}
            >
              ×
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
