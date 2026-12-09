import { uiText } from "../services/i18n.js";
import { Link } from "react-router-dom";
import { readableFinding } from "../services/userMessages";
export default function NoriAnswer({ answer }) {
  const limitations = (answer.limitaciones || []).filter(
    (value) => typeof value === "string" && value.trim(),
  );
  const sources = (answer.fuentes || []).filter(
    (source) => !["capacidades", "comparacion"].includes(source.id),
  );
  return (
    <>
      <p className="nori-answer-text">{answer.respuesta}</p>
      {sources.length > 0 && (
        <div
          className="nori-sources"
          aria-label={uiText("Fuentes de esta respuesta")}
        >
          {sources.map((s) =>
            s.ruta.startsWith("/api/documentos/") ? (
              <a key={s.id} href={s.ruta}>
                {s.titulo} ↗
              </a>
            ) : (
              <Link key={s.id} to={s.ruta}>
                {s.titulo} ↗
              </Link>
            ),
          )}
        </div>
      )}
      {limitations.length > 0 && (
        <details className="nori-evidence">
          <summary>{uiText("Qu\xE9 conviene tener en cuenta")}</summary>
          <ul>
            {limitations.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </details>
      )}
      {answer.datos_verificados?.hallazgos?.length > 0 && (
        <details className="nori-evidence">
          <summary>{uiText("Observaciones de la ficha")}</summary>
          <ul>
            {answer.datos_verificados.hallazgos.map((s) => (
              <li key={s}>{readableFinding(s)}</li>
            ))}
          </ul>
        </details>
      )}
      {answer.datos_verificados?.comparacion && (
        <section className="nori-comparison" aria-label={uiText("Comparación de opciones")}>
          <h3>{uiText("Opciones para tu necesidad")}</h3>
          <p className="nori-comparison-note">{answer.datos_verificados.criterio}</p>
          {answer.datos_verificados.comparacion.length ? (
            <ul>
              {answer.datos_verificados.comparacion.map((option) => (
                <li key={option.id}>
                  <h4><Link to={option.ruta}>{option.titulo}</Link></h4>
                  <p><strong>{option.porcentaje_orientativo == null
                    ? uiText("Porcentaje pendiente: faltan datos")
                    : `${option.porcentaje_orientativo}% ${uiText("de ajuste orientativo")}`}</strong></p>
                  <p>{uiText("Ventajas")}</p>
                  <ul>{option.ventajas.map((v) => <li key={v}>{v}</li>)}</ul>
                  <p>{uiText("Limitaciones")}</p>
                  <ul>{option.limitaciones.map((v) => <li key={v}>{v}</li>)}</ul>
                </li>
              ))}
            </ul>
          ) : <p>{uiText("No encontramos opciones candidatas con los datos actuales.")}</p>}
        </section>
      )}
      {answer.datos_verificados?.candidatos && !answer.datos_verificados?.comparacion && (
        <div>
          {answer.datos_verificados.candidatos.length ? (
            <ul>
              {answer.datos_verificados.candidatos.map((s) => (
                <li key={s.id}>
                  <Link to={s.ruta}>{s.titulo}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {uiText(
                "No se encontraron ofertas candidatas en esta b\xFAsqueda.",
              )}
            </p>
          )}
          <small>
            {uiText(
              "Selecci\xF3n acotada; la aptitud del material requiere verificaci\xF3n.",
            )}
          </small>
        </div>
      )}
      {answer.datos_verificados?.indicadores && (
        <details className="nori-evidence">
          <summary>{uiText("Consultar cifras originales")}</summary>
          <p>
            {uiText("Periodo:") + " "}
            {answer.datos_verificados.indicadores.periodo?.desde}
            {" " + uiText("al")}{" "}
            {answer.datos_verificados.indicadores.periodo?.hasta}
          </p>
          {answer.datos_verificados.indicadores.grupos?.length ? (
            answer.datos_verificados.indicadores.grupos.map((g, i) => (
              <dl key={i}>
                <dt>
                  {uiText("Cantidad") + " "}
                  {g.direccion || ""}
                </dt>
                <dd>
                  {g.cantidad} {g.unidad}
                </dd>
                <dt>{uiText("Masa medida")}</dt>
                <dd>
                  {g.masa_medida_kg}
                  {" " + uiText("kg")}
                </dd>
                <dt>{uiText("Masa estimada")}</dt>
                <dd>
                  {g.masa_estimada_kg}
                  {" " + uiText("kg")}
                </dd>
              </dl>
            ))
          ) : (
            <p>{uiText("Sin aprovechamiento confirmado en este periodo.")}</p>
          )}
        </details>
      )}
    </>
  );
}
