import { dateLocale } from "../services/i18n.js";
import { uiText } from "../services/i18n.js";
import StatusBadge from "../components/StatusBadge";
import { statusLabel } from "../services/presentation";
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
import {
  ProposalForm,
  ProposalSummary,
  ReasonForm,
  useOperation,
  OperationStatus,
} from "../components/OperationForms";
export function CrearSolicitud() {
  const { session } = useSession(),
    [params] = useSearchParams(),
    navigate = useNavigate(),
    [offer, setOffer] = useState(null),
    [own, setOwn] = useState([]),
    [page, setPage] = useState(1),
    [hasMore, setHasMore] = useState(false),
    [loadAttempt, reload] = useState(0),
    [error, setError] = useState(""),
    op = useOperation(),
    id = params.get("oferta"),
    allowed = session.permisos.includes("acuerdos.gestionar");
  useEffect(() => {
    if (!allowed) return;
    const c = new AbortController();
    setError("");
    api("/catalogo/ofertas/" + id, {
      signal: c.signal,
    })
      .then(setOffer)
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos cargar el material.");
      });
    return () => c.abort();
  }, [id, allowed, loadAttempt]);
  useEffect(() => {
    if (!allowed) return;
    const c = new AbortController();
    if (offer?.modalidad !== "intercambio") return () => c.abort();
    api("/ofertas?pagina=" + page, {
      signal: c.signal,
    })
      .then((r) => {
        setOwn((old) => (page === 1 ? r.registros : [...old, ...r.registros]));
        setHasMore(r.pagina < r.paginas);
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setError("No pudimos cargar las ofertas propias.");
      });
    return () => c.abort();
  }, [allowed, page, offer?.modalidad, loadAttempt]);
  async function save(body) {
    const r = await op.run("/solicitudes", {
      ...body,
      oferta_id: id,
    });
    if (r) navigate("/mi-espacio/solicitudes/" + r.id);
  }
  return (
    <section className="section identity-page">
      <Link to={"/materiales/" + id}>{uiText("Volver al material")}</Link>
      <h1>{uiText("Solicitar material")}</h1>
      <OperationStatus operation={op} />
      {!allowed ? (
        <p role="alert">
          {uiText("Tu funci\xF3n no permite gestionar solicitudes.")}
        </p>
      ) : error ? (
        <div role="alert">
          <p>{uiText(error)}</p>
          <button onClick={() => reload((v) => v + 1)}>
            {uiText("Reintentar")}
          </button>
        </div>
      ) : !offer ? (
        <p role="status">{uiText("Cargando material\u2026")}</p>
      ) : offer.empresa.id === session.empresa.id ? (
        <p>{uiText("No pod\xE9s solicitar a tu propia empresa.")}</p>
      ) : (
        <>
          <h2>{offer.titulo}</h2>
          <p>
            {uiText("Disponible:") + " "}
            {offer.cantidad_disponible} {offer.unidad.codigo}
            {uiText(". Empresa:") + " "}
            {offer.empresa.nombre}.
          </p>
          <p>
            {uiText(
              "Enviar una solicitud no reserva cantidades. Las condiciones se revisan antes del acuerdo.",
            )}
          </p>
          <ProposalForm
            offer={offer}
            ownOffers={own}
            onSave={save}
            busy={op.busy}
          />
          {hasMore && (
            <button onClick={() => setPage((v) => v + 1)}>
              {uiText("Cargar m\xE1s ofertas propias para intercambio")}
            </button>
          )}
        </>
      )}
    </section>
  );
}
export default function Solicitudes() {
  const { session } = useSession(),
    [data, setData] = useState(null),
    [page, setPage] = useState(1),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0),
    allowed = session.permisos.includes("acuerdos.gestionar");
  useEffect(() => {
    if (!allowed) return;
    const c = new AbortController();
    setData(null);
    setError("");
    api("/solicitudes?pagina=" + page, {
      signal: c.signal,
    })
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos cargar las solicitudes.");
      });
    return () => c.abort();
  }, [allowed, page, attempt]);
  return (
    <section className="section materials-page">
      <Link to="/mi-espacio">{uiText("Volver a mi espacio")}</Link>
      <div className="material-heading">
        <h1>{uiText("Solicitudes y seguimiento")}</h1>
        <Link className="button" to="/catalogo">
          {uiText("Buscar materiales")}
        </Link>
      </div>
      {!allowed ? (
        <p role="alert">
          {uiText("Tu funci\xF3n no permite consultar negociaciones privadas.")}
        </p>
      ) : error ? (
        <div role="alert">
          <p>{uiText(error)}</p>
          <button onClick={() => retry((v) => v + 1)}>
            {uiText("Reintentar")}
          </button>
        </div>
      ) : !data ? (
        <p role="status">{uiText("Cargando solicitudes\u2026")}</p>
      ) : (
        <>
          <p>
            {data.total}
            {" " +
              uiText(
                "solicitudes propias y recibidas. La propuesta no reserva stock.",
              )}
          </p>
          <div className="team-grid">
            {data.solicitudes.map((r) => (
              <article className="team-card" key={r.id}>
                <p>
                  {r.solicitante.id === session.empresa.id
                    ? uiText("Enviada")
                    : uiText("Recibida")}{" "}
                  · <StatusBadge value={r.estado} />
                </p>
                <h2>{r.titulo}</h2>
                <p>
                  {uiText("Cantidad solicitada:") + " "}
                  {r.cantidad}
                  {" " + uiText("\xB7 Versi\xF3n") + " "}
                  {r.version}
                </p>
                <p>
                  {uiText("Empresa solicitante:") + " "}
                  {r.solicitante.nombre}
                </p>
                <div className="material-actions">
                  <Link
                    className="button secondary"
                    to={"/mi-espacio/solicitudes/" + r.id}
                  >
                    {uiText("Ver solicitud")}
                  </Link>
                  <Link
                    className="button secondary"
                    to={"/mi-espacio/mensajes/" + r.id}
                  >
                    {uiText("Abrir chat")}
                  </Link>
                  {r.acuerdo && (
                    <Link to={"/mi-espacio/acuerdos/" + r.acuerdo.id}>
                      {uiText("Ver acuerdo")}
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
          {!data.total && (
            <p>
              {uiText(
                "No hay solicitudes todav\xEDa. Pod\xE9s iniciar una desde un material publicado por otra empresa.",
              )}
            </p>
          )}
          <div className="material-actions">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              {uiText("Anterior")}
            </button>
            <span>
              {uiText("P\xE1gina") + " "}
              {page}
              {" " + uiText("de") + " "}
              {data.paginas}
            </span>
            <button
              disabled={page >= data.paginas}
              onClick={() => setPage(page + 1)}
            >
              {uiText("Siguiente")}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
export function SolicitudDetalle() {
  const { id } = useParams(),
    { session } = useSession(),
    navigate = useNavigate(),
    [data, setData] = useState(null),
    [attempt, retry] = useState(0),
    [error, setError] = useState(""),
    [revising, setRevising] = useState(false),
    op = useOperation();
  useEffect(() => {
    const c = new AbortController();
    setError("");
    setData(null);
    api("/solicitudes/" + id, {
      signal: c.signal,
    })
      .then((r) => {
        if (!c.signal.aborted) setData(r);
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos cargar la solicitud.");
      });
    return () => c.abort();
  }, [id, attempt]);
  async function action(path, body, method = "POST") {
    const r = await op.run(path, body, method);
    if (r) {
      retry((v) => v + 1);
      setRevising(false);
    }
    return r;
  }
  const open = data && ["enviada", "en_negociacion"].includes(data.estado),
    proponent = data?.proponente_empresa_id === session.empresa?.id;
  return (
    <section className="section materials-page">
      <Link to="/mi-espacio/solicitudes">{uiText("Volver a solicitudes")}</Link>
      <h1>
        {uiText("Solicitud #")}
        {id}
      </h1>
      {error && <p role="alert">{uiText(error)}</p>}
      <OperationStatus operation={op} />
      {!data ? (
        <p role="status">
          {error ? (
            <button onClick={() => retry((v) => v + 1)}>
              {uiText("Reintentar")}
            </button>
          ) : (
            uiText("Cargando\u2026")
          )}
        </p>
      ) : (
        <>
          <p>
            {data.titulo} · <StatusBadge value={data.estado} />
            {" " + uiText("\xB7 Versi\xF3n")} {data.version}
          </p>
          <div className="request-chat-link">
            <div>
              <h2>{uiText("Conversaci\xF3n de esta solicitud")}</h2>
              <p>
                {uiText(
                  "Coordin\xE1 detalles con la otra empresa. Los mensajes no modifican las condiciones aceptadas.",
                )}
              </p>
            </div>
            <Link className="button" to={"/mi-espacio/mensajes/" + id}>
              {uiText("Abrir chat")}
            </Link>
          </div>
          <ProposalSummary proposal={data.propuesta} />
          {data.acuerdo && (
            <p>
              <Link
                className="button"
                to={"/mi-espacio/acuerdos/" + data.acuerdo.id}
              >
                {uiText("Ver acuerdo y entregas")}
              </Link>
            </p>
          )}
          {open && (
            <>
              <p>
                {proponent
                  ? uiText(
                      "Tu empresa present\xF3 esta propuesta. Falta la revisi\xF3n de la contraparte.",
                    )
                  : uiText(
                      "La contraparte present\xF3 estas condiciones. Revis\xE1 la versi\xF3n antes de aceptar.",
                    )}
              </p>
              {!proponent && (
                <form
                  className="identity-form draft-notice"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const r = await op.run(`/solicitudes/${id}/aceptar`, {
                      version: data.version,
                    });
                    if (r) navigate("/mi-espacio/acuerdos/" + r.id);
                  }}
                >
                  <label className="check-label">
                    <input type="checkbox" required />
                    <span>
                      {uiText(
                        "Revis\xE9 y acepto las cantidades, precios y condiciones de la versi\xF3n",
                      ) + " "}
                      {data.version}
                      {uiText(". La aceptaci\xF3n reservar\xE1 el material.")}
                    </span>
                  </label>
                  <button className="button" disabled={op.busy}>
                    {uiText("Aceptar versi\xF3n") + " "}
                    {data.version}
                    {" " + uiText("y crear acuerdo")}
                  </button>
                </form>
              )}
              <button
                className="button secondary"
                onClick={() => setRevising((v) => !v)}
              >
                {revising
                  ? uiText("Cerrar edici\xF3n de propuesta")
                  : uiText("Proponer otras condiciones")}
              </button>
              {revising && (
                <ProposalForm
                  key={data.version}
                  request={data}
                  onSave={(body) =>
                    action(`/solicitudes/${id}/condiciones`, body, "PUT")
                  }
                  busy={op.busy}
                />
              )}
              <ReasonForm
                title={
                  data.solicitante.id === session.empresa.id
                    ? uiText("Cancelar solicitud")
                    : uiText("Rechazar solicitud")
                }
                explanation="Cierra la solicitud sin reservar ni borrar el historial."
                busy={op.busy}
                onSave={(body) =>
                  action(
                    `/solicitudes/${id}/${data.solicitante.id === session.empresa.id ? "cancelar" : "rechazar"}`,
                    body,
                  )
                }
              />
            </>
          )}
          <section className="request-history">
            <h2>{uiText("Historial")}</h2>
            {data.historial.map((h) => (
              <article className="team-card" key={h.id}>
                <p>
                  {h.estado_anterior
                    ? statusLabel(h.estado_anterior)
                    : uiText("Inicio")}{" "}
                  → {statusLabel(h.estado_nuevo)}
                </p>
                <p>{h.motivo}</p>
                <p className="presentation-note">
                  {new Date(h.fecha).toLocaleString(dateLocale())}
                  {" " + uiText("\xB7 Actor #")}
                  {h.actor_id}
                </p>
              </article>
            ))}
          </section>
        </>
      )}
    </section>
  );
}
