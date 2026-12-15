import { dateLocale } from "../services/i18n.js";
import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
const today = () =>
  new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Costa_Rica",
  });
const funnelLabels = {
  solicitudes: "Solicitudes propias y recibidas",
  aceptadas: "Solicitudes con acuerdo creado",
  entregadas: "Acuerdos con entrega registrada",
  aprovechadas: "Acuerdos con uso confirmado",
  cerradas_sin_acuerdo: "Solicitudes cerradas sin acuerdo",
};

function CurrentStagesChart({ counts }) {
  const rows = Object.entries(counts || {});
  const max = Math.max(1, ...rows.map(([, value]) => Number(value) || 0));
  return (
    <section className="indicators-stages" aria-labelledby="stages-title">
      <div>
        <p className="eyebrow">{uiText("ESTADO ACTUAL")}</p>
        <h2 id="stages-title">{uiText("Seguimiento de solicitudes")}</h2>
        <p>{uiText("Conteos actuales por etapa. No son un historial de eventos ni una predicción de cierre.")}</p>
      </div>
      <div className="indicators-stage-list">
        {rows.map(([key, value]) => (
          <div className="indicators-stage" key={key}>
            <span>{uiText(funnelLabels[key] || key.replaceAll("_", " "))}</span>
            <div className="statistics-bar-track" aria-hidden="true">
              <i style={{ width: `${((Number(value) || 0) / max) * 100}%` }} />
            </div>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Indicadores() {
  const { session } = useSession(),
    [period, setPeriod] = useState(() => ({
      desde: today().slice(0, 7) + "-01",
      hasta: today(),
    })),
    [data, setData] = useState(null),
    [funnel, setFunnel] = useState(null),
    [attention, setAttention] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [attempt, retry] = useState(0);
  const allowed = session.permisos.some((p) =>
    ["reportes.exportar", "indicadores.operativos"].includes(p),
  );
  useEffect(() => {
    if (!allowed) return;
    const c = new AbortController();
    setError("");
    setData(null);
    Promise.all([
      api("/indicadores?" + new URLSearchParams(period), {
        signal: c.signal,
      }),
      api("/seguimiento/embudo", {
        signal: c.signal,
      }),
      session.permisos.includes("acuerdos.gestionar")
        ? api("/seguimiento/atencion?dias=3", {
            signal: c.signal,
          })
        : Promise.resolve(null),
    ])
      .then(([m, f, a]) => {
        setData(m);
        setFunnel(f);
        setAttention(a);
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos calcular indicadores.");
      });
    return () => c.abort();
  }, [allowed, period, attempt]);
  async function download() {
    setBusy(true);
    setError("");
    try {
      const blob = await api(
          "/indicadores/exportacion?" + new URLSearchParams(period),
          {
            responseType: "blob",
          },
        ),
        url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "aprovechamiento.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e.status ? e.message : "No pudimos exportar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section materials-page indicators-page">
      <Link to="/mi-espacio">{uiText("Volver a mi espacio")}</Link>
      <header className="indicators-header">
        <div><p className="eyebrow">{uiText("USO CONFIRMADO")}</p><h1>{uiText("Indicadores y seguimiento")}</h1></div>
        <p>{uiText("Este informe resume los materiales que ambas empresas confirmaron como aprovechados y el avance de las solicitudes de tu empresa.")}</p>
      </header>
      {!allowed ? (
        <p role="alert">
          {uiText("Tu funci\xF3n no permite consultar indicadores.")}
        </p>
      ) : (
        <>
          <form
            className="identity-form catalog-filters"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setPeriod({
                desde: f.get("desde"),
                hasta: f.get("hasta"),
              });
            }}
          >
            <label>
              {uiText("Desde")}
              <input
                type="date"
                name="desde"
                defaultValue={period.desde}
                required
              />
            </label>
            <label>
              {uiText("Hasta")}
              <input
                type="date"
                name="hasta"
                defaultValue={period.hasta}
                required
              />
            </label>
            <button className="button">{uiText("Consultar periodo")}</button>
          </form>
          {error ? (
            <div role="alert">
              <p>{uiText(error)}</p>
              <button onClick={() => retry((v) => v + 1)}>
                {uiText("Reintentar")}
              </button>
            </div>
          ) : !data ? (
            <p role="status">
              {uiText("Calculando desde datos persistidos\u2026")}
            </p>
          ) : (
            <>
              <p className="statistics-criterion">{uiText(data.criterio)}</p>
              <div className="statistics-cards indicators-summary">
                <article className="statistics-card"><span>{uiText("Entregas con uso confirmado")}</span><strong>{data.entregas_con_uso_confirmado}</strong></article>
                <article className="statistics-card"><span>{uiText("Acuerdos con uso confirmado")}</span><strong>{data.acuerdos_con_uso_confirmado}</strong></article>
                <article className="statistics-card"><span>{uiText("Grupos de material y unidad")}</span><strong>{data.grupos.length}</strong></article>
              </div>
              <p>
                {data.entregas_con_uso_confirmado}
                {" " + uiText("entregas y")} {data.acuerdos_con_uso_confirmado}
                {" " + uiText("acuerdos con uso confirmado (Costa Rica).")}
              </p>
              <div className="team-grid">
                {data.grupos.map((g) => (
                  <article
                    key={g.direccion + g.unidad_id}
                    className="team-card"
                  >
                    <h2>
                      {g.direccion} · {g.unidad}
                    </h2>
                    <p>
                      {uiText("Cantidad:") + " "}
                      {g.cantidad} {g.unidad}
                    </p>
                    <p>
                      {uiText("Masa medida:") + " "}
                      {g.masa_medida_kg}
                      {" " + uiText("kg")}
                    </p>
                    <p>
                      {uiText("Masa estimada:") + " "}
                      {g.masa_estimada_kg}
                      {" " + uiText("kg")}
                    </p>
                    <p>
                      {g.lineas_sin_masa}
                      {" " + uiText("l\xEDneas sin masa declarada")}
                    </p>
                  </article>
                ))}
              </div>
              {!data.grupos.length && (
                <p>
                  {uiText(
                    "No hay aprovechamientos confirmados en el periodo. Entregar todav\xEDa no demuestra uso.",
                  )}
                </p>
              )}
              {session.permisos.includes("reportes.exportar") && (
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={download}
                >
                  {uiText("Descargar informe")}
                </button>
              )}
              {!!data.tendencia_diaria?.length && (
                <section>
                  <h2>{uiText("Tendencia diaria")}</h2>
                  <p>
                    {uiText(
                      "Fecha de la entrega en Costa Rica; cada unidad y direcci\xF3n se muestran por separado. D\xEDas sin registros no se interpretan como mediciones.",
                    )}
                  </p>
                  <div className="team-grid">
                    {data.tendencia_diaria.map((p) => (
                      <article
                        className="team-card"
                        key={p.fecha + p.unidad_id + p.direccion}
                      >
                        <h3>
                          {p.fecha} · {p.direccion}
                        </h3>
                        <p>
                          {p.cantidad} {p.unidad}
                        </p>
                        <p>
                          {uiText("Masa medida:") + " "}
                          {p.masa_medida_kg}
                          {" " + uiText("kg \xB7 estimada:")}{" "}
                          {p.masa_estimada_kg}
                          {" " + uiText("kg")}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              )}
              <CurrentStagesChart counts={funnel.conteos} />
              <p className="statistics-criterion">{uiText(funnel.criterio)}</p>
              <p>
                {uiText("Conversi\xF3n solicitud \u2192 acuerdo:")}{" "}
                {funnel.conversion_solicitud_acuerdo_pct === null
                  ? uiText("Sin solicitudes")
                  : funnel.conversion_solicitud_acuerdo_pct + " %"}
                .
              </p>
              {attention && (
                <section>
                  <h2>{uiText("Qu\xE9 atender")}</h2>
                  <p>
                    {attention.criterio}
                    {" " + uiText("Hasta") + " "}
                    {attention.limite}
                    {" " + uiText("pendientes.")}
                  </p>
                  {attention.pendientes.length ? (
                    attention.pendientes.map((r) => (
                      <p key={r.id}>
                        <Link to={"/mi-espacio/solicitudes/" + r.id}>
                          {r.titulo}
                        </Link>{" "}
                        · {r.estado} ·{" "}
                        {new Date(r.ultimo_movimiento).toLocaleString(
                          dateLocale(),
                        )}
                      </p>
                    ))
                  ) : (
                    <p>
                      {uiText(
                        "No hay solicitudes sin avance durante tres d\xEDas.",
                      )}
                    </p>
                  )}
                </section>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
