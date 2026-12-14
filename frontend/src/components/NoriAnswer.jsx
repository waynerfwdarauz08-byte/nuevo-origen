import { uiText } from "../services/i18n.js";
import { Link } from "react-router-dom";
import { readableFinding } from "../services/userMessages";

function normalizeAnswerText(value) {
  return String(value || "")
    .replace(/\\([*_#`])/g, "$1")
    .replace(/\\\./g, ".")
    .replace(/\u00a0/g, " ")
    .trim();
}

function renderInline(text, keyPrefix) {
  const parts = [];
  const pattern = /(\*\*[^*]+\*\*|(?<!\*)\*[^*]+\*(?!\*))/g;
  let offset = 0;
  let match;
  let key = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > offset) parts.push(text.slice(offset, match.index));
    const strong = match[0].startsWith("**");
    const content = match[0].slice(strong ? 2 : 1, strong ? -2 : -1);
    parts.push(
      strong ? <strong key={`${keyPrefix}-${key++}`}>{content}</strong> :
        <em key={`${keyPrefix}-${key++}`}>{content}</em>,
    );
    offset = pattern.lastIndex;
  }
  if (offset < text.length) parts.push(text.slice(offset));
  return parts;
}

function renderAnswerBody(value) {
  const lines = normalizeAnswerText(value)
    .split(/\r?\n/)
    .map((line) => line.trim());
  const blocks = [];
  let paragraph = [];
  let list = [];
  let listType = null;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push({ type: "paragraph", lines: paragraph });
    paragraph = [];
  };
  const flushList = () => {
    if (!list.length) return;
    blocks.push({ type: listType, items: list });
    list = [];
    listType = null;
  };

  for (const line of lines) {
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$|^\*\*(.{2,100})\*\*$/);
    const item = line.match(/^(?:[-*\u2022])\s+(.+)$/);
    const numbered = line.match(/^\d+[.)]\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", text: heading[2] || heading[3] });
    } else if (item || numbered) {
      flushParagraph();
      const type = numbered ? "ol" : "ul";
      if (listType && listType !== type) flushList();
      listType = type;
      list.push(numbered ? numbered[1] : item[1]);
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();

  return blocks.map((block, index) => {
    if (block.type === "heading")
      return (
        <h3 className="nori-answer-heading" key={`h-${index}`}>
          {renderInline(block.text, `h-${index}`)}
        </h3>
      );
    if (block.type === "ul" || block.type === "ol") {
      const Tag = block.type;
      return (
        <Tag className="nori-answer-list" key={`l-${index}`}>
          {block.items.map((item, itemIndex) => (
            <li key={`li-${index}-${itemIndex}`}>{renderInline(item, `li-${index}-${itemIndex}`)}</li>
          ))}
        </Tag>
      );
    }
    return (
      <p className="nori-answer-paragraph" key={`p-${index}`}>
        {block.lines.map((line, lineIndex) => (
          <span key={`line-${index}-${lineIndex}`}>
            {lineIndex > 0 && <br />}
            {renderInline(line, `p-${index}-${lineIndex}`)}
          </span>
        ))}
      </p>
    );
  });
}

export default function NoriAnswer({ answer }) {
  const limitations = (answer.limitaciones || []).filter(
    (value) => typeof value === "string" && value.trim(),
  );
  const sources = (answer.fuentes || []).filter(
    (source) => !["capacidades", "comparacion"].includes(source.id),
  );
  return (
    <>
      <div className="nori-answer-text">{renderAnswerBody(answer.respuesta)}</div>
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
