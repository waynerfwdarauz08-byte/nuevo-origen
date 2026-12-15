import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../components/SessionProvider";
import { api } from "../services/identity";
import { dateLocale, uiText } from "../services/i18n";
import "../styles/statistics.css";

const labels = {
  borrador: "Borrador", publicada: "Publicada", pausada: "Pausada", agotada: "Agotada", archivada: "Archivada",
  activa: "Activa", cerrada: "Cerrada", cancelada: "Cancelada",
};
const colors = [
  "var(--chart-color-1)", "var(--chart-color-2)", "var(--chart-color-3)",
  "var(--chart-color-4)", "var(--chart-color-5)", "var(--chart-color-6)",
];
const number = (value) => new Intl.NumberFormat(dateLocale()).format(value ?? 0);
const percent = (value) => new Intl.NumberFormat(dateLocale(), { maximumFractionDigits: 1 }).format(value);

function StateChart({ title, data }) {
  const total = data.reduce((sum, row) => sum + row.total, 0);
  const max = Math.max(1, ...data.map((row) => row.total));
  let offset = 0;
  const stops = data.map((row, index) => {
    const start = offset;
    offset += total ? (row.total / total) * 100 : 0;
    return `${colors[index % colors.length]} ${start}% ${offset}%`;
  });
  return (
    <section className="statistics-panel" aria-label={title}>
      <h2>{title}</h2>
      {data.length ? (
        <div className="statistics-state-layout">
          <div className="statistics-donut" role="img" aria-label={`${uiText(title)}: ${number(total)} ${uiText("registros")}`} style={{ background: total ? `conic-gradient(${stops.join(", ")})` : "var(--line)" }}>
            <span><strong>{number(total)}</strong><small>{uiText("registros")}</small></span>
          </div>
          <div className="statistics-bars">
            {data.map((row, index) => (
              <div className="statistics-bar-row" key={row.estado}>
                <span><i className="statistics-state-key" style={{ "--chart-color": colors[index % colors.length] }} />{uiText(labels[row.estado] || row.estado.replaceAll("_", " "))}</span>
                <div className="statistics-bar-track" aria-hidden="true"><i style={{ width: `${(row.total / max) * 100}%`, "--chart-color": colors[index % colors.length] }} /></div>
                <strong>{number(row.total)} <small>{total ? `${percent((row.total / total) * 100)}%` : "0%"}</small></strong>
              </div>
            ))}
          </div>
        </div>
      ) : <p>{uiText("Todav\u00eda no hay registros para este gr\u00e1fico.")}</p>}
    </section>
  );
}

function UsageChart({ data }) {
  const deliveries = Number(data.entregas || 0);
  const confirmed = Number(data.aprovechamientos || 0);
  const pending = Math.max(0, deliveries - confirmed);
  const percentage = deliveries ? Math.round((confirmed / deliveries) * 100) : 0;
  const gradient = deliveries
    ? `conic-gradient(var(--chart-color-3) 0 ${percentage}%, var(--chart-color-muted) ${percentage}% 100%)`
    : "var(--chart-color-muted)";
  return (
    <section className="statistics-panel statistics-usage" aria-labelledby="usage-title">
      <h2 id="usage-title">{uiText("Confirmación de aprovechamiento")}</h2>
      <p>{uiText("Proporción de entregas registradas cuyo aprovechamiento fue confirmado por ambas empresas.")}</p>
      <div className="statistics-usage-layout">
        <div className="statistics-donut statistics-usage-donut" role="img" aria-label={uiText(`${number(confirmed)} de ${number(deliveries)} entregas, ${percentage}% con aprovechamiento confirmado`)} style={{ background: gradient }}>
          <span><strong>{deliveries ? `${percentage}%` : "—"}</strong><small>{uiText("confirmado")}</small></span>
        </div>
        <dl className="statistics-usage-legend">
          <div><dt><i className="statistics-state-key" style={{ "--chart-color": "var(--chart-color-3)" }} />{uiText("Uso confirmado")}</dt><dd>{number(confirmed)}</dd></div>
          <div><dt><i className="statistics-state-key" style={{ "--chart-color": "var(--chart-color-muted)" }} />{uiText("Sin confirmación de uso")}</dt><dd>{number(pending)}</dd></div>
          <div><dt>{uiText("Entregas registradas")}</dt><dd>{number(deliveries)}</dd></div>
        </dl>
      </div>
      {!deliveries && <p className="statistics-chart-empty">{uiText("Aún no hay entregas registradas para calcular esta proporción.")}</p>}
    </section>
  );
}

function VolumeChart({ data }) {
  const rows = [
    { label: "Ofertas", value: data.ofertas.total, color: "var(--chart-color-2)" },
    { label: "Necesidades", value: data.necesidades.total, color: "var(--chart-color-1)" },
  ];
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="statistics-panel statistics-volume" aria-labelledby="volume-title">
      <h2 id="volume-title">{uiText("Publicaciones: ofertas y necesidades")}</h2>
      <p>{uiText("Comparaci\u00f3n del total registrado; no representa cantidades de material.")}</p>
      <div className="statistics-bars">
        {rows.map((row) => (
          <div className="statistics-bar-row" key={row.label}>
            <span>{uiText(row.label)}</span>
            <div className="statistics-bar-track" aria-hidden="true"><i style={{ width: `${(row.value / max) * 100}%`, "--chart-color": row.color }} /></div>
            <strong>{number(row.value)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function OperationsChart({ data }) {
  const rows = [
    { label: "Acuerdos no cancelados", value: data.acuerdos, color: "var(--chart-color-1)" },
    { label: "Entregas registradas", value: data.entregas, color: "var(--chart-color-6)" },
    { label: "Entregas con uso confirmado", value: data.aprovechamientos, color: "var(--chart-color-3)" },
    { label: "Ofertas de venta con entrega", value: data.ofertas_venta_con_entrega, color: "var(--chart-color-2)" },
  ];
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="statistics-panel statistics-operations" aria-labelledby="operations-title">
      <h2 id="operations-title">{uiText("Actividad de acuerdos y entregas")}</h2>
      <p>{uiText("Los grupos pueden traslaparse. Una entrega no demuestra pago; el uso solo cuenta si ambas empresas lo confirman.")}</p>
      <div className="statistics-bars">
        {rows.map((row) => (
          <div className="statistics-bar-row" key={row.label}>
            <span>{uiText(row.label)}</span>
            <div className="statistics-bar-track" aria-hidden="true"><i style={{ width: `${(row.value / max) * 100}%`, "--chart-color": row.color }} /></div>
            <strong>{number(row.value)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function MonthlyChart({ data }) {
  const parts = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "numeric", timeZone: "America/Costa_Rica" }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year").value);
  const month = Number(parts.find((part) => part.type === "month").value) - 1;
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 5 + index, 1));
    return {
      key: date.toISOString().slice(0, 7),
      label: new Intl.DateTimeFormat(dateLocale(), { month: "short", timeZone: "UTC" }).format(date),
      fullLabel: new Intl.DateTimeFormat(dateLocale(), { month: "long", year: "numeric", timeZone: "UTC" }).format(date),
    };
  });
  const byMonth = (rows) => new Map(rows.map((row) => [row.mes, row.total]));
  const offers = byMonth(data.ofertas), second = byMonth(data.segundo);
  const maximum = Math.max(1, ...months.flatMap(({ key }) => [offers.get(key) || 0, second.get(key) || 0]));
  const secondTitle = data.segundo_tipo === "empresas" ? "Empresas activas registradas" : "Necesidades creadas";
  return (
    <section className="statistics-panel statistics-monthly" aria-labelledby="monthly-title">
      <h2 id="monthly-title">{uiText("Actividad de los \u00faltimos seis meses")}</h2>
      <p>{uiText("Altas por mes; las barras no representan cantidades de material ni pagos.")}</p>
      <div className="statistics-legend"><span><i className="statistics-key statistics-key--offers" />{uiText("Ofertas creadas")}</span><span><i className="statistics-key statistics-key--second" />{uiText(secondTitle)}</span></div>
      <div className="statistics-month-grid">{months.map(({ key, label, fullLabel }) => (
        <div className="statistics-month" key={key} role="group" aria-label={`${fullLabel}: ${number(offers.get(key) || 0)} ${uiText("ofertas")}, ${number(second.get(key) || 0)} ${uiText(data.segundo_tipo === "empresas" ? "empresas" : "necesidades")}`}>
          <div className="statistics-month-bars" aria-hidden="true">
            <i className="statistics-month-offers" style={{ height: `${((offers.get(key) || 0) / maximum) * 100}%` }} />
            <i className="statistics-month-second" style={{ height: `${((second.get(key) || 0) / maximum) * 100}%` }} />
          </div>
          <strong>{label}</strong><small>{number(offers.get(key) || 0)} / {number(second.get(key) || 0)}</small>
        </div>
      ))}</div>
    </section>
  );
}

function MonthlyLineChart({ data }) {
  const parts = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "numeric", timeZone: "America/Costa_Rica" }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year").value);
  const month = Number(parts.find((part) => part.type === "month").value) - 1;
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 5 + index, 1));
    return { key: date.toISOString().slice(0, 7), label: new Intl.DateTimeFormat(dateLocale(), { month: "short", timeZone: "UTC" }).format(date), fullLabel: new Intl.DateTimeFormat(dateLocale(), { month: "long", year: "numeric", timeZone: "UTC" }).format(date) };
  });
  const offers = new Map(data.ofertas.map((row) => [row.mes, row.total]));
  const second = new Map(data.segundo.map((row) => [row.mes, row.total]));
  const max = Math.max(1, ...months.flatMap(({ key }) => [offers.get(key) || 0, second.get(key) || 0]));
  const points = (series) => months.map(({ key }, index) => ({ x: 34 + index * 106.4, y: 186 - ((series.get(key) || 0) / max) * 145 }));
  const offerPoints = points(offers), secondPoints = points(second);
  const secondLabel = data.segundo_tipo === "empresas" ? "Empresas activas registradas" : "Necesidades creadas";
  return (
    <section className="statistics-panel statistics-trend-line" aria-labelledby="trend-line-title">
      <h2 id="trend-line-title">{uiText("Tendencia mensual")}</h2>
      <p>{uiText("La línea muestra el ritmo de creación de registros, no la evolución de cantidades de material.")}</p>
      <div className="statistics-legend"><span><i className="statistics-key statistics-key--offers" />{uiText("Ofertas creadas")}</span><span><i className="statistics-key statistics-key--second" />{uiText(secondLabel)}</span></div>
      <svg className="statistics-line-chart" viewBox="0 0 600 220" role="img" aria-label={uiText("Tendencia lineal de los últimos seis meses; los valores exactos aparecen debajo.")}>
        {[41, 77, 113, 149, 186].map((y) => <line key={y} x1="30" x2="570" y1={y} y2={y} className="statistics-grid-line" />)}
        <polyline points={offerPoints.map((point) => `${point.x},${point.y}`).join(" ")} className="statistics-line statistics-line--offers" />
        <polyline points={secondPoints.map((point) => `${point.x},${point.y}`).join(" ")} className="statistics-line statistics-line--second" />
        {offerPoints.map((point, index) => <g key={months[index].key}><circle cx={point.x} cy={point.y} r="4" className="statistics-point statistics-point--offers" /><text x={point.x} y="212" textAnchor="middle">{months[index].label}</text></g>)}
        {secondPoints.map((point, index) => <circle key={`second-${months[index].key}`} cx={point.x} cy={point.y} r="4" className="statistics-point statistics-point--second" />)}
      </svg>
      <div className="statistics-line-values">{months.map(({ key, fullLabel }) => <p key={key}><strong>{fullLabel}</strong><span>{uiText("Ofertas")}: {number(offers.get(key) || 0)} · {uiText(secondLabel)}: {number(second.get(key) || 0)}</span></p>)}</div>
    </section>
  );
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
      if (failure.name !== "AbortError") setError(failure.status ? failure.message : "No pudimos cargar las estad\u00edsticas.");
    });
    return () => controller.abort();
  }, [attempt]);
  const company = Boolean(session.empresa);
  const cards = data ? [
    { label: company ? "Ofertas que subi\u00f3 mi empresa" : "Ofertas en la plataforma", value: data.ofertas.total },
    { label: company ? "Necesidades que subi\u00f3 mi empresa" : "Necesidades en la plataforma", value: data.necesidades.total },
    { label: company ? "Integrantes activos" : "Empresas activas", value: company ? data.integrantes_activos : data.empresas_activas },
    ...(!company ? [{ label: "Usuarios activos", value: data.integrantes_activos }] : []),
    { label: "Acuerdos no cancelados", value: data.operaciones.acuerdos },
    { label: "Entregas realizadas", value: data.operaciones.entregas },
    { label: "Ofertas de venta con entrega", value: data.operaciones.ofertas_venta_con_entrega },
    { label: "Entregas con uso confirmado", value: data.operaciones.aprovechamientos },
  ] : [];
  return (
    <section className="section statistics-page">
      <p><Link to="/mi-espacio" className="page-back-link">{uiText("Volver a mi espacio")}</Link></p>
      <header className="statistics-header">
        <div><p className="eyebrow">{uiText("PANEL DE ANALISIS")}</p><h1>{uiText(company ? "Estad\u00edsticas de mi empresa" : "Estad\u00edsticas de la plataforma")}</h1></div>
        <p>{uiText(company ? "Resumen de las publicaciones y operaciones de tu empresa." : "Resumen agregado de la actividad de Nuevo Origen, sin datos privados de empresas.")}</p>
      </header>
      {error && <div role="alert"><p>{uiText(error)}</p><button className="button secondary" onClick={() => retry((value) => value + 1)}>{uiText("Reintentar")}</button></div>}
      {!data && !error && <p role="status">{uiText("Calculando estad\u00edsticas\u2026")}</p>}
      {data && <>
        <div className="statistics-cards">{cards.map((card) => <article className="statistics-card" key={card.label}><span>{uiText(card.label)}</span><strong>{number(card.value)}</strong></article>)}</div>
        <p className="statistics-criterion">{uiText(data.criterio)}</p>
        <div className="statistics-chart-grid statistics-chart-grid--overview">
          <VolumeChart data={data} />
          <MonthlyChart data={data.tendencia} />
        </div>
        <div className="statistics-chart-grid"><StateChart title={uiText("Ofertas por estado")} data={data.ofertas.estados} /><StateChart title={uiText("Necesidades por estado")} data={data.necesidades.estados} /></div>
        <MonthlyLineChart data={data.tendencia} />
        <div className="statistics-chart-grid"><UsageChart data={data.operaciones} /><OperationsChart data={data.operaciones} /></div>
        {company && <p><Link className="button secondary" to="/mi-espacio/indicadores">{uiText("Ver indicadores de aprovechamiento y seguimiento")}</Link></p>}
      </>}
    </section>
  );
}
