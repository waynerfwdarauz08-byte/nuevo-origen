import { dateLocale } from "../services/i18n.js";
import { uiText } from "../services/i18n.js";
import StatusBadge from "../components/StatusBadge";
import ExchangeRateNotice from "../components/ExchangeRateNotice";
import { ReportarIncidencia } from "./Incidencias";
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../services/identity";
import {
  ProposalSummary,
  ReasonForm,
  useOperation,
  OperationStatus,
} from "../components/OperationForms";
function DeliveryForm({ agreement, onSave, busy }) {
  const [key, setKey] = useState(() => crypto.randomUUID()),
    [entries, setEntries] = useState({}),
    [date, setDate] = useState(() =>
      new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16),
    );
  const set = (id, k, v) =>
    setEntries((old) => ({
      ...old,
      [id]: {
        ...old[id],
        [k]: v,
      },
    }));
  async function submit(e) {
    e.preventDefault();
    const lineas = agreement.lineas.flatMap((l) => {
      const v = entries[l.id] || {};
      return v.cantidad
        ? [
            {
              acuerdo_linea_id: l.id,
              cantidad: v.cantidad,
              masa_kg: v.metodo === "medido" ? v.masa : null,
              metodo_masa: v.metodo || null,
              factor_kg: v.metodo === "estimado" ? v.factor : null,
              fuente_factor: v.metodo === "estimado" ? v.fuente : null,
            },
          ]
        : [];
    });
    if (
      await onSave({
        clave_idempotencia: key,
        fecha: new Date(date).toISOString(),
        lineas,
      })
    ) {
      setKey(crypto.randomUUID());
      setEntries({});
    }
  }
  return (
    <form className="identity-form draft-notice" onSubmit={submit}>
      <h2>{uiText("Registrar entrega")}</h2>
      <p>
        {uiText(
          "Conserva la reserva hasta que ambas empresas confirmen recepci\xF3n. No suma aprovechamiento autom\xE1ticamente.",
        )}
      </p>
      <label>
        {uiText("Fecha y hora")}
        <input
          type="datetime-local"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      {agreement.lineas
        .filter((l) => l.cantidad_pendiente_registro !== "0.000")
        .map((l) => {
          const v = entries[l.id] || {};
          return (
            <fieldset key={l.id} disabled={busy}>
              <legend>{l.ficha.titulo}</legend>
              <p>
                {uiText("Pendiente:") + " "}
                {l.cantidad_pendiente_registro} {l.ficha.unidad}.
              </p>
              <label>
                {uiText("Cantidad (vac\xEDo si no se entrega esta l\xEDnea)")}
                <input
                  inputMode="decimal"
                  pattern="(0|[1-9][0-9]*)(\.[0-9]{1,3})?"
                  value={v.cantidad || ""}
                  onChange={(e) => set(l.id, "cantidad", e.target.value)}
                />
              </label>
              <label>
                {uiText("Masa")}
                <select
                  value={v.metodo || ""}
                  onChange={(e) => set(l.id, "metodo", e.target.value)}
                >
                  <option value="">{uiText("No medida ni estimada")}</option>
                  <option value="medido">{uiText("Medida en kg")}</option>
                  <option value="estimado">
                    {uiText("Estimada con factor")}
                  </option>
                </select>
              </label>
              {v.metodo === "medido" && (
                <label>
                  {uiText("Masa medida en kg")}
                  <input
                    required
                    inputMode="decimal"
                    value={v.masa || ""}
                    onChange={(e) => set(l.id, "masa", e.target.value)}
                  />
                </label>
              )}
              {v.metodo === "estimado" && (
                <>
                  <label>
                    {uiText("Factor kg por unidad")}
                    <input
                      required
                      inputMode="decimal"
                      value={v.factor || ""}
                      onChange={(e) => set(l.id, "factor", e.target.value)}
                    />
                  </label>
                  <label>
                    {uiText("Fuente del factor")}
                    <input
                      required
                      maxLength={255}
                      value={v.fuente || ""}
                      onChange={(e) => set(l.id, "fuente", e.target.value)}
                    />
                  </label>
                  <p>
                    {uiText(
                      "La masa la calcula el servidor y se conserva como estimada.",
                    )}
                  </p>
                </>
              )}
            </fieldset>
          );
        })}
      <label className="check-label">
        <input type="checkbox" required />
        <span>{uiText("Revis\xE9 cantidades y m\xE9todo de masa.")}</span>
      </label>
      <button className="button" disabled={busy}>
        {uiText("Registrar entrega")}
      </button>
    </form>
  );
}
function Delivery({ delivery, agreement, run, busy }) {
  const type =
    delivery.estado === "pendiente" ? "recepcion" : "aprovechamiento";
  const [value, setValue] = useState("");
  return (
    <article className="team-card">
      <h2>
        {uiText("Entrega #")}
        {delivery.id}
      </h2>
      <p>
        <StatusBadge value={delivery.estado} /> ·{" "}
        {new Date(delivery.fecha).toLocaleString(dateLocale())}
      </p>
      {delivery.lineas.map((l) => (
        <p key={l.id}>
          {
            agreement.lineas.find((a) => a.id === l.acuerdo_linea_id)?.ficha
              .titulo
          }
          : {l.cantidad}
          {uiText(". Masa:")}{" "}
          {l.masa_kg === null
            ? uiText("No declarada")
            : l.masa_kg + " kg (" + l.metodo_masa + ")"}
          {l.fuente_factor ? " · Fuente: " + l.fuente_factor : ""}
        </p>
      ))}
      <h3>{uiText("Confirmaciones independientes")}</h3>
      {delivery.confirmaciones.length ? (
        delivery.confirmaciones.map((c) => (
          <div key={c.empresa_id + ":" + c.tipo}>
            <p>
              {uiText("Empresa #")}
              {c.empresa_id} · {c.tipo} ·{" "}
              {c.conforme ? uiText("Conforme") : uiText("No confirmado")}
            </p>
            <p className="operation-copy">{c.observacion}</p>
          </div>
        ))
      ) : (
        <p>{uiText("Sin confirmaciones todav\xEDa.")}</p>
      )}
      {!["disputada", "anulada", "aprovechamiento_confirmado"].includes(
        delivery.estado,
      ) &&
        agreement.estado !== "cancelado" && (
          <form
            className="identity-form"
            onSubmit={(e) => {
              e.preventDefault();
              run(`/entregas/${delivery.id}/confirmaciones`, {
                tipo: type,
                conforme: value === "si",
                observacion: new FormData(e.currentTarget).get("observacion"),
              });
            }}
          >
            <p>
              {uiText("Qu\xE9 confirm\xE1s:")}{" "}
              <strong>
                {type === "recepcion"
                  ? uiText("Recepci\xF3n o entrega del material")
                  : uiText("Aprovechamiento real del material")}
              </strong>
            </p>
            <label>
              {uiText("Resultado")}
              <select
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
              >
                <option value="">{uiText("Eleg\xED resultado")}</option>
                <option value="si">
                  {type === "recepcion"
                    ? uiText("Recib\xED o entregu\xE9 conforme")
                    : uiText("El material fue aprovechado")}
                </option>
                <option value="no">
                  {type === "recepcion"
                    ? uiText("Hay una discrepancia en la entrega")
                    : uiText("Todav\xEDa no se aprovech\xF3")}
                </option>
              </select>
            </label>
            <label>
              {uiText("Observaci\xF3n")}
              <textarea
                name="observacion"
                maxLength={4000}
                required={value === "no"}
              />
            </label>
            <p>
              {uiText(
                "Recepci\xF3n no conforme abre incidencia. Uso no confirmado conserva la entrega sin contabilizar aprovechamiento; pod\xE9s declararlo despu\xE9s.",
              )}
            </p>
            <label className="check-label">
              <input type="checkbox" required />
              <span>
                {uiText(
                  "Verifiqu\xE9 el resultado y confirmo esta declaraci\xF3n en nombre de mi empresa.",
                )}
              </span>
            </label>
            <button
              className="button secondary"
              disabled={busy}
              aria-busy={busy}
            >
              {uiText("Registrar mi confirmaci\xF3n")}
            </button>
          </form>
        )}
      {delivery.estado === "disputada" && (
        <p role="status">
          {uiText(
            "Hay una discrepancia. Las cantidades siguen reservadas hasta revisi\xF3n humana.",
          )}
        </p>
      )}
      <h3>{uiText("Evidencias privadas")}</h3>
      <div className="material-photo-grid">
        {delivery.evidencias.map((f) => (
          <a key={f.id} href={f.url} target="_blank" rel="noopener noreferrer">
            <img
              src={f.url}
              alt={f.descripcion || uiText("Evidencia de entrega")}
            />
          </a>
        ))}
      </div>
      {delivery.evidencias.length < 6 && (
        <form
          className="identity-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              data = new FormData();
            data.append("foto", form.elements.foto.files[0]);
            if (
              await run(
                `/entregas/${delivery.id}/evidencias`,
                undefined,
                "POST",
                data,
              )
            )
              form.reset();
          }}
        >
          <label>
            {uiText("Evidencia JPEG/PNG/WebP, hasta 5 MiB")}
            <input
              type="file"
              name="foto"
              accept="image/jpeg,image/png,image/webp"
              required
            />
          </label>
          <button className="button secondary" disabled={busy}>
            {uiText("Adjuntar evidencia privada")}
          </button>
        </form>
      )}
    </article>
  );
}
export default function AcuerdoDetalle() {
  const { id } = useParams(),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0),
    op = useOperation();
  useEffect(() => {
    const c = new AbortController();
    setError("");
    setData(null);
    api("/acuerdos/" + id, {
      signal: c.signal,
    })
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos cargar el acuerdo.");
      });
    return () => c.abort();
  }, [id, attempt]);
  async function run(path, body, method = "POST", formData) {
    const r = await op.run(path, body, method, formData);
    if (r) retry((v) => v + 1);
    return r;
  }
  return (
    <section className="section materials-page">
      <Link to="/mi-espacio/solicitudes">{uiText("Volver a solicitudes")}</Link>
      <h1>
        {uiText("Acuerdo #")}
        {id}
      </h1>
      <p className="policy-shortcut"><Link to="/politicas/gestion-acuerdos">{uiText("Política de gestión de acuerdos")}</Link></p>
      <OperationStatus operation={op} />
      {error && <p role="alert">{uiText(error)}</p>}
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
            {uiText("Estado:") + " "}
            <StatusBadge value={data.estado} />
            {" " + uiText("\xB7 Versi\xF3n aceptada")} {data.version_aceptada}
          </p>
          <div className="operation-actions">
            <Link
              className="button"
              to={"/mi-espacio/mensajes/" + data.solicitud_id}
            >
              {uiText("Abrir chat")}
            </Link>
            <Link
              className="button secondary"
              to={"/mi-espacio/solicitudes/" + data.solicitud_id}
            >
              {uiText("Ver solicitud e historial")}
            </Link>
          </div>
          <ProposalSummary
            proposal={{
              condiciones: data.condiciones,
              modalidad: data.modalidad,
              fecha_prevista: data.fecha_prevista,
              lineas: data.lineas,
            }}
          />
          {data.modalidad === "venta" && data.lineas.some((line) => line.moneda === "USD") && <ExchangeRateNotice />}
          {["confirmado", "entrega_pendiente"].includes(data.estado) &&
            data.lineas.some(
              (l) => l.cantidad_pendiente_registro !== "0.000",
            ) && (
              <DeliveryForm
                agreement={data}
                busy={op.busy}
                onSave={(body) => run(`/acuerdos/${id}/entregas`, body)}
              />
            )}
          <ReportarIncidencia acuerdoId={id} />
          <h2>{uiText("Entregas y aprovechamiento")}</h2>
          {data.entregas.length ? (
            data.entregas.map((d) => (
              <Delivery
                key={d.id}
                delivery={d}
                agreement={data}
                run={run}
                busy={op.busy}
              />
            ))
          ) : (
            <p>{uiText("No hay entregas registradas.")}</p>
          )}
          {["confirmado", "entrega_pendiente"].includes(data.estado) && (
            <ReasonForm
              title={uiText("Cancelar cantidades pendientes")}
              explanation="Libera solo la reserva restante. No borra entregas confirmadas; primero deben resolverse entregas pendientes y discrepancias."
              busy={op.busy}
              onSave={(body) => run(`/acuerdos/${id}/cancelar`, body)}
            />
          )}
        </>
      )}
    </section>
  );
}
