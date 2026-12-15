import { dateLocale } from "../services/i18n.js";
import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
import { agentName, userError } from "../services/userMessages";
import { statusLabel } from "../services/presentation";
import "../styles/documents.css";
const agents = [
  ["AG-01", "Nori · Coordinación"],
  ["AG-02", "Materiales, compatibilidad y aprovechamiento"],
  ["AG-05", "Documentos"],
  ["AG-06", "Acuerdos y seguimiento"],
  ["AG-08", "Publicaciones y moderación"],
  ["AG-09", "Administración de plataforma"],
  ["AG-10", "Comparación de materiales"],
  ["AG-11", "Soporte"],
];
export default function SupervisionIA() {
  const { session } = useSession(),
    global =
      !session.empresa && session.permisos.includes("plataforma.configurar");
  const [data, setData] = useState(null),
    [config, setConfig] = useState(null),
    [cursor, setCursor] = useState("");
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    Promise.all([
      api("/ia/supervision" + (cursor ? "?antes=" + cursor : ""), {
        signal: controller.signal,
      }),
      global
        ? api("/administracion/ia/configuracion", {
            signal: controller.signal,
          })
        : Promise.resolve(null),
    ])
      .then(([rows, settings]) => {
        setData(rows);
        setConfig(settings);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(e.status ? e.message : "No pudimos cargar la supervisión.");
      });
    return () => controller.abort();
  }, [cursor, attempt, global]);
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api("/administracion/ia/configuracion", {
        method: "PATCH",
        body: {
          usuario_dia: Number(config.usuario_dia),
          empresa_dia: Number(config.empresa_dia),
          agentes_activos: config.agentes_activos,
          motivo: reason,
        },
      });
      setConfig(result);
      setReason("");
      setNotice("Cambios guardados. Se aplicarán a las próximas consultas.");
    } catch (e) {
      setError(e.status ? e.message : "No pudimos guardar la configuración.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section identity-page identity-page--wide documents-page platform-admin-page">
      <Link to="/mi-espacio/ia">{uiText("Volver a Nori")}</Link>
      <p className="eyebrow">{uiText("Seguimiento de consultas")}</p>
      <h1>{uiText("Actividad de Nori")}</h1>
      <p>
        {uiText("Revis\xE1 el uso de Nori") + " "}
        {global ? uiText("en la plataforma") : uiText("en tu empresa")}
        {uiText(
          ". Las preguntas y respuestas de cada persona siguen siendo privadas.",
        )}
      </p>
      {error && <p role="alert">{uiText(error)}</p>}
      {notice && (
        <p role="status" className="documents-notice">
          {uiText(notice)}
        </p>
      )}
      {global && config && (
        <details className="documents-upload">
          <summary>{uiText("L\xEDmites y disponibilidad")}</summary>
          <form className="identity-form" onSubmit={save}>
            <label>
              {uiText("L\xEDmite diario por persona")}
              <input
                type="number"
                min="1"
                max="100"
                required
                value={config.usuario_dia}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    usuario_dia: e.target.value,
                  })
                }
              />
            </label>
            <label>
              {uiText("L\xEDmite diario por empresa")}
              <input
                type="number"
                min="1"
                max="1000"
                required
                value={config.empresa_dia}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    empresa_dia: e.target.value,
                  })
                }
              />
            </label>
            <fieldset disabled={busy}>
              <legend>{uiText("Asistentes disponibles")}</legend>
              {agents.map(([code, name]) => {
                return (
                  <label className="documents-role" key={code}>
                    <input
                      type="checkbox"
                      checked={config.agentes_activos.includes(code)}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          agentes_activos: e.target.checked
                            ? [...config.agentes_activos, code]
                            : config.agentes_activos.filter((a) => a !== code),
                        })
                      }
                    />
                    {uiText(name)}
                  </label>
                );
              })}
            </fieldset>
            <p>
              {uiText(
                "Eleg\xED qu\xE9 tipos de ayuda estar\xE1n disponibles. Cada persona conserva sus permisos. Si desactiv\xE1s Nori, no podr\xE1n iniciarse nuevas consultas en el chat. Los l\xEDmites diarios se renuevan a las 18:00 (Costa Rica).",
              )}
            </p>
            <label>
              {uiText("Motivo del cambio")}
              <textarea
                required
                minLength={10}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <button className="button button--primary" disabled={busy}>
              {busy
                ? uiText("Guardando\u2026")
                : uiText("Guardar configuraci\xF3n")}
            </button>
          </form>
        </details>
      )}
      {!data ? (
        <p role="status">
          {error ? (
            <button onClick={() => retry((v) => v + 1)}>
              {uiText("Reintentar")}
            </button>
          ) : (
            uiText("Cargando actividad\u2026")
          )}
        </p>
      ) : (
        <>
          {!data.ejecuciones.length && (
            <p>
              {uiText(
                "Todav\xEDa no hay consultas registradas en esta p\xE1gina.",
              )}
            </p>
          )}
          <div className="documents-grid">
            {data.ejecuciones.map((r) => (
              <article className="documents-card" key={r.id}>
                <p className="eyebrow">{statusLabel(r.estado)}</p>
                <h2>{agentName(r.agente)}</h2>
                <p>
                  {new Date(r.fecha).toLocaleString(dateLocale())}
                  <br />
                  {uiText("Usuario #")}
                  {r.usuario_id}
                  {global && r.empresa_id ? " · Empresa #" + r.empresa_id : ""}
                </p>
                <dl>
                  <dt>{uiText("Tiempo de respuesta")}</dt>
                  <dd>
                    {r.duracion_ms == null
                      ? uiText("Sin dato")
                      : (r.duracion_ms / 1000).toLocaleString(dateLocale(), {
                          maximumFractionDigits: 2,
                        }) + " s"}
                  </dd>
                  <dt>{uiText("Costo estimado")}</dt>
                  <dd>
                    {r.costo_estimado == null
                      ? uiText("Sin estimaci\xF3n disponible")
                      : r.costo_estimado}
                  </dd>
                </dl>
                {r.error_codigo && (
                  <p>
                    {userError(
                      r.error_codigo,
                      "No se pudo completar la consulta.",
                    )}
                  </p>
                )}
                <details>
                  <summary>{uiText("Detalle para soporte")}</summary>
                  <p>
                    {uiText("Referencia: #")}
                    {r.id}
                  </p>
                  <dl>
                    <dt>{uiText("Modelo y versi\xF3n de instrucciones")}</dt>
                    <dd>
                      {r.modelo} · {r.version_prompt}
                    </dd>
                    <dt>{uiText("Consumo (tokens de entrada / salida)")}</dt>
                    <dd>
                      {r.tokens_entrada ?? uiText("Sin dato")} /{" "}
                      {r.tokens_salida ?? uiText("Sin dato")}
                    </dd>
                  </dl>
                  {r.error_codigo && (
                    <p>
                      {uiText("C\xF3digo de seguimiento:") + " "}
                      {r.error_codigo}
                    </p>
                  )}
                  <p>
                    {uiText("Fuentes registradas (")}
                    {r.fuentes.length})
                  </p>
                  <ul>
                    {r.fuentes.map((s) => (
                      <li key={s.id}>{s.id}</li>
                    ))}
                  </ul>
                </details>
              </article>
            ))}
          </div>
          <div className="team-actions">
            {cursor && (
              <button onClick={() => setCursor("")}>
                {uiText("M\xE1s recientes")}
              </button>
            )}
            {data.anterior && (
              <button onClick={() => setCursor(data.anterior)}>
                {uiText("Anteriores")}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
