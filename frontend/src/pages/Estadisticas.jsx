import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../components/SessionProvider";
import { api } from "../services/identity";
import { uiText } from "../services/i18n";
import "../styles/statistics.css";

const labels = {
  borrador: "Borrador", publicada: "Publicada", pausada: "Pausada", agotada: "Agotada", archivada: "Archivada",
  activa: "Activa", cerrada: "Cerrada", cancelada: "Cancelada",
};
const number = (value) => new Intl.NumberFormat("es-CR").format(value ?? 0);

function StateChart({ title, data }) {
  const max = Math.max(1, ...data.map((row) => row.total));
  return <section className="statistics-panel" aria-label={title}>
    <h2>{title}</h2>
    {data.length ? <div className="statistics-bars">{data.map((row) => <div className="statistics-bar-row" key={row.estado}>
      <span>{uiText(labels[row.estado] || row.estado.replaceAll("_", " "))}</span>
      <div className="statistics-bar-track" aria-hidden="true"><i style={{ width: `${row.total / max * 100}%` }} /></div>
      <strong>{number(row.total)}</strong>
    </div>)}</div> : <p>{uiText("Todavía no hay registros para este gráfico.")}</p>}
  </section>;
}

function MonthlyChart({ data }) {
  const parts = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "numeric", timeZone: "America/Costa_Rica" }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year").value);
  const month = Number(parts.find((part) => part.type === "month").value) - 1;
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 5 + index, 1));
    return date.toISOString().slice(0, 7);
  });
  const byMonth = (rows) => new Map(rows.map((row) => [row.mes, row.total]));
  const offers = byMonth(data.ofertas), second = byMonth(data.segundo);
  const maximum = Math.max(1, ...months.flatMap((month) => [offers.get(month) || 0, second.get(month) || 0]));
  const secondTitle = data.segundo_tipo === "empresas" ? "Empresas activas registradas" : "Necesidades creadas";
  return <section className="statistics-panel statistics-monthly" aria-labelledby="monthly-title">
    <h2 id="monthly-title">{uiText("Actividad de los últimos seis meses")}</h2>
    <p>{uiText("Altas por mes; las barras no representan cantidades de material ni pagos.")}</p>
    <div className="statistics-legend"><span><i className="statistics-key statistics-key--offers" />{uiText("Ofertas creadas")}</span><span><i className="statistics-key statistics-key--second" />{uiText(secondTitle)}</span></div>
    <div className="statistics-month-grid">{months.map((month) => <div className="statistics-month" key={month}>
      <div className="statistics-month-bars" aria-label={`${month}: ${offers.get(month) || 0} ${uiText("ofertas")}, ${second.get(month) || 0} ${uiText(data.segundo_tipo === "empresas" ? "empresas" : "necesidades")}`}>
        <i className="statistics-month-offers" style={{ height: `${(offers.get(month) || 0) / maximum * 100}%` }} />
        <i className="statistics-month-second" style={{ height: `${(second.get(month) || 0) / maximum * 100}%` }} />
      </div><strong>{month}</strong><small>{offers.get(month) || 0} / {second.get(month) || 0}</small>
    </div>)}</div>
  </section>;
}

export default function Estadisticas() {
  const { session } = useSession();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(""); setData(null);
    api("/estadisticas/resumen", { signal: controller.signal }).then(setData).catch((failure) => {
      if (failure.name !== "AbortError") setError(failure.status ? failure.message : "No pudimos cargar las estadísticas.");
    });
    return () => controller.abort();
  }, [attempt]);
  const company = Boolean(session.empresa);
  const cards = data ? [
    { label: company ? "Ofertas que subió mi empresa" : "Ofertas en la plataforma", value: data.ofertas.total },
    { label: company ? "Necesidades que subió mi empresa" : "Necesidades en la plataforma", value: data.necesidades.total },
    { label: company ? "Integrantes activos" : "Empresas activas", value: company ? data.integrantes_activos : data.empresas_activas },
    ...(!company ? [{ label: "Usuarios activos", value: data.integrantes_activos }] : []),
    { label: "Acuerdos no cancelados", value: data.operaciones.acuerdos },
    { label: "Entregas realizadas", value: data.operaciones.entregas },
    { label: "Ofertas de venta con entrega", value: data.operaciones.ofertas_venta_con_entrega },
    { label: "Entregas con uso confirmado", value: data.operaciones.aprovechamientos },
  ] : [];
  return <section className="section statistics-page">
    <p><Link to="/mi-espacio">{uiText("Volver a mi espacio")}</Link></p>
    <h1>{uiText(company ? "Estadísticas de mi empresa" : "Estadísticas de la plataforma")}</h1>
    <p>{uiText(company ? "Resumen de las publicaciones y operaciones de tu empresa." : "Resumen agregado de la actividad de Nuevo Origen, sin datos privados de empresas.")}</p>
    {error && <div role="alert"><p>{uiText(error)}</p><button className="button secondary" onClick={() => retry((value) => value + 1)}>{uiText("Reintentar")}</button></div>}
    {!data && !error && <p role="status">{uiText("Calculando estadísticas desde PostgreSQL…")}</p>}
    {data && <>
      <div className="statistics-cards">{cards.map((card) => <article className="statistics-card" key={card.label}><span>{uiText(card.label)}</span><strong>{number(card.value)}</strong></article>)}</div>
      <p className="statistics-criterion">{data.criterio}</p>
      <div className="statistics-chart-grid"><StateChart title={uiText("Ofertas por estado")} data={data.ofertas.estados} /><StateChart title={uiText("Necesidades por estado")} data={data.necesidades.estados} /></div>
      <MonthlyChart data={data.tendencia} />
      {company && <p><Link className="button secondary" to="/mi-espacio/indicadores">{uiText("Ver indicadores de aprovechamiento y seguimiento")}</Link></p>}
    </>}
  </section>;
}
