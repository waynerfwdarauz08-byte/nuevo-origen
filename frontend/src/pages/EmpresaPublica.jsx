import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../services/identity";
export default function EmpresaPublica() {
  const { id } = useParams(),
    [data, setData] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    const c = new AbortController();
    api("/catalogo/empresas/" + id, {
      signal: c.signal,
    })
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos cargar la empresa.");
      });
    return () => c.abort();
  }, [id]);
  return (
    <section className="section identity-page">
      <Link to="/catalogo">{uiText("Volver al cat\xE1logo")}</Link>
      {error ? (
        <p role="alert">{uiText(error)}</p>
      ) : !data ? (
        <p role="status">{uiText("Cargando empresa\u2026")}</p>
      ) : (
        <>
          <h1>{data.nombre}</h1>
          <p>{data.sector}</p>
          <p>
            {data.descripcion ||
              uiText("La empresa todav\xEDa no agreg\xF3 una descripci\xF3n.")}
          </p>
          <p>
            {uiText("Ubicaci\xF3n aproximada:") + " "}
            {data.ubicacion_publica}
          </p>
          <p className="presentation-note">
            {uiText(
              "Los contactos internos y la direcci\xF3n privada no forman parte del perfil p\xFAblico.",
            )}
          </p>
        </>
      )}
    </section>
  );
}
