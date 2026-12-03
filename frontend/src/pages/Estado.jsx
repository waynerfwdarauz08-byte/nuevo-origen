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
      <p className="eyebrow">{uiText("ENTORNO DE DESARROLLO")}</p>
      <h1>{uiText("Estado de la base local")}</h1>
      <p>
        {uiText(
          "Esta consulta comprueba la API y su conexi\xF3n a PostgreSQL. No acredita autenticaci\xF3n ni permisos operativos.",
        )}
      </p>
      <div className="status" role="status" aria-live="polite">
        {error ? (
          <p>
            {uiText(
              "No pudimos contactar con la API. Comprob\xE1 que el servidor local est\xE9 iniciado e intent\xE1 de nuevo.",
            )}
          </p>
        ) : !result ? (
          <p>{uiText("Consultando el estado\u2026")}</p>
        ) : (
          <>
            <h2>
              {result.status === "ready"
                ? uiText("Base local disponible")
                : uiText("La base de datos no est\xE1 disponible")}
            </h2>
            <p>
              {uiText("API: disponible \xB7 PostgreSQL:")}{" "}
              {result.database === "up"
                ? uiText("conectado")
                : uiText("sin conexi\xF3n")}
            </p>
            <small>
              {uiText("Referencia de consulta:") + " "}
              {result.requestId}
            </small>
          </>
        )}
      </div>
      <button className="button" onClick={() => retry(attempt + 1)}>
        {uiText("Volver a consultar")}
      </button>
    </section>
  );
}
