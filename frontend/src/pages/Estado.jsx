import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { consultarSalud } from "../services/api.js";
export default function Estado() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    setResult(null);
    setError(false);
    consultarSalud(controller.signal)
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);
  return (
    <section className="section status-page">
      <p className="eyebrow">{uiText("SERVICIO")}</p>
      <h1>{uiText("Estado del servicio")}</h1>
      <p>{uiText("Consultá si Nuevo Origen está disponible en este momento.")}</p>
      <div className="status" role="status" aria-live="polite">
        {error ? (
          <p>
            {uiText(
              "No pudimos consultar el estado en este momento. Intentá de nuevo más tarde.",
            )}
          </p>
        ) : !result ? (
          <p>{uiText("Consultando el estado\u2026")}</p>
        ) : (
          <>
            <h2>
              {result.status === "ready"
                ? uiText("Servicio disponible")
                : uiText("Servicio temporalmente no disponible")}
            </h2>
            <p>{uiText("Estado actualizado")}</p>
          </>
        )}
      </div>
      <button className="button" onClick={() => retry(attempt + 1)}>
        {uiText("Volver a consultar")}
      </button>
    </section>
  );
}
