import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { ReportarIncidencia } from "./Incidencias";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
import { labels } from "../components/MaterialCard";
import ExchangeRateNotice from "../components/ExchangeRateNotice";
export default function MaterialDetalle() {
  const { id } = useParams(),
    { session } = useSession(),
    location = useLocation();
  const [offer, setOffer] = useState(null),
    [meta, setMeta] = useState(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setOffer(null);
    setError("");
    Promise.all([
      api("/catalogo/ofertas/" + id, {
        signal: c.signal,
      }),
      api("/catalogos/materiales", {
        signal: c.signal,
      }),
    ])
      .then(([o, m]) => {
        setOffer(o);
        setMeta(m);
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos consultar el material.");
      });
    return () => c.abort();
  }, [id, attempt]);
  return (
    <section className="section materials-page">
      <p>
        <Link to="/catalogo">{uiText("Volver al cat\xE1logo")}</Link>
      </p>
      {error ? (
        <div role="alert">
          <p>{uiText(error)}</p>
          <button onClick={() => retry((v) => v + 1)}>
            {uiText("Reintentar")}
          </button>
        </div>
      ) : !offer ? (
        <p role="status">{uiText("Cargando material\u2026")}</p>
      ) : (
        <>
          <header className="material-detail-header">
            <div>
              <p className="material-detail-kicker">{offer.categoria.nombre}</p>
              <h1>{offer.titulo}</h1>
            </div>
            <span className="material-detail-status">{uiText(labels[offer.modalidad])}</span>
          </header>
          <p>
            {offer.categoria.nombre} · {uiText(labels[offer.estado_material])}
          </p>
          <div className="material-detail-grid">
            <div className="material-photos">
              {offer.fotos.map((f, i) => (
                <img
                  key={f.id}
                  src={f.url}
                  alt={uiText("{p0}, fotograf\xEDa {p1}", {
                    p0: offer.titulo,
                    p1: i + 1,
                  })}
                  loading={i ? "lazy" : "eager"}
                />
              ))}
            </div>
            <div className="team-card material-detail-card">
              <h2>{uiText("Ficha del material")}</h2>
              <dl>
                <dt>{uiText("Composici\xF3n declarada")}</dt>
                <dd>{offer.composicion}</dd>
                <dt>{uiText("Disponible")}</dt>
                <dd>
                  {offer.cantidad_disponible} {offer.unidad.codigo}
                </dd>
                <dt>{uiText("Modalidad")}</dt>
                <dd>
                  {uiText(labels[offer.modalidad])}
                  {offer.precio_unitario !== null
                    ? uiText("\xB7 {p0} {p1} / {p2}", {
                        p0: offer.precio_unitario,
                        p1: offer.moneda,
                        p2: offer.unidad.codigo,
                      })
                    : ""}
                </dd>
                <dt>{uiText("Frecuencia")}</dt>
                <dd>{uiText(labels[offer.frecuencia])}</dd>
                <dt>{uiText("Ubicaci\xF3n aproximada")}</dt>
                <dd>{offer.ubicacion}</dd>
                {offer.propiedades.map((p) => {
                  const def = meta.propiedades.find(
                      (d) => d.id === p.propiedad_id,
                    ),
                    unit = meta.unidades.find((u) => u.id === def?.unidad_id);
                  return (
                    <div key={p.propiedad_id}>
                      <dt>{def?.nombre || "Propiedad #" + p.propiedad_id}</dt>
                      <dd>
                        {p.valor_texto ?? p.valor_numero} {unit?.codigo}
                      </dd>
                    </div>
                  );
                })}
              </dl>
              {offer.modalidad === "venta" && offer.moneda === "USD" && <ExchangeRateNotice amountUsd={offer.precio_unitario} unit={offer.unidad.codigo} />}
              <div className="material-company-attribution">
                <span className="material-company-label">{uiText("Publicado por")}</span>
                <Link to={"/empresas/" + offer.empresa.id} className="material-company-name">
                  {offer.empresa.nombre}
                </Link>
                <span className="material-company-arrow" aria-hidden="true">→</span>
              </div>
              <p className="draft-notice material-disclaimer">
                <span className="material-disclaimer-icon" aria-hidden="true">⚠</span>
                {uiText(
                  "La empresa declara que el material es aprovechable y no peligroso. Esto no constituye una certificaci\xF3n t\xE9cnica. Confirm\xE1 condiciones y datos desconocidos.",
                )}
              </p>
              {!session ? (
                <Link
                  className="button"
                  to={
                    "/acceso?volver=" +
                    encodeURIComponent(
                      "/mi-espacio/solicitudes/nueva?oferta=" + id,
                    )
                  }
                >
                  {uiText("Iniciar sesi\xF3n para solicitar")}
                </Link>
              ) : session.empresa?.id === offer.empresa.id ? (
                <p>{uiText("Esta oferta pertenece a tu empresa.")}</p>
              ) : session.permisos.includes("acuerdos.gestionar") ? (
                <Link
                  className="button"
                  to={"/mi-espacio/solicitudes/nueva?oferta=" + id}
                >
                  {uiText("Preparar solicitud")}
                </Link>
              ) : (
                <p>{uiText("Tu funci\xF3n no permite enviar solicitudes.")}</p>
              )}
              {notice && <p role="status">{uiText(notice)}</p>}
              <ReportarIncidencia ofertaId={id} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
