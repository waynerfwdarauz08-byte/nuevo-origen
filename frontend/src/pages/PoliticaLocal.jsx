import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../services/identity";
export default function PoliticaLocal() {
  const { tipo } = useParams();
  const [policy, setPolicy] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setPolicy(null);
    setError("");
    const c = new AbortController();
    api("/politicas", {
      signal: c.signal,
    })
      .then((data) => {
        const p = data.politicas.find((x) => x.tipo === tipo);
        if (!p) throw new Error();
        setPolicy(p);
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setError("No pudimos cargar este borrador.");
      });
    return () => c.abort();
  }, [tipo]);
  return (
    <section className="section identity-page">
      <h1>
        {tipo === "terminos" ? uiText("T\xE9rminos") : uiText("Privacidad")}
      </h1>
      <p className="draft-notice">
        {uiText("Versión publicada para demostración académica. No constituye una política legal de producción.")}
      </p>
      {error ? (
        <p role="alert">{uiText(error)}</p>
      ) : !policy ? (
        <p role="status">{uiText("Cargando\u2026")}</p>
      ) : (
        <>
          <p>
            {uiText("Versi\xF3n:") + " "}
            {policy.version}
          </p>
          <div className="policy-copy" lang="es">
            {policy.contenido}
          </div>
        </>
      )}
    </section>
  );
}
