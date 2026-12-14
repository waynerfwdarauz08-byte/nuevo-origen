import { uiText } from "../services/i18n.js";

function renderPolicy(markdown) {
  return markdown.split(/\r?\n/).map((line, index) => {
    if (!line.trim()) return <div className="policy-space" key={index} />;
    if (line.startsWith("# ")) return <h3 key={index}>{line.slice(2)}</h3>;
    if (line.startsWith("## ")) return <h4 key={index}>{line.slice(3)}</h4>;
    if (line.startsWith("- ")) return <li key={index}>{line.slice(2)}</li>;
    if (line.startsWith("**") && line.endsWith("**")) return <p className="policy-lead" key={index}>{line.slice(2, -2)}</p>;
    return <p key={index}>{line}</p>;
  });
}

export default function PolicyDialog({ policy, onAccept, onClose, acceptanceRequired = false }) {
  if (!policy) return null;
  const titles = { terminos: "Términos y condiciones", privacidad: "Política de privacidad", cookies: "Política de cookies", "uso-aceptable": "Política de uso aceptable", ia: "Política de inteligencia artificial", seguridad: "Política de seguridad", "gestion-acuerdos": "Política de gestión de acuerdos", "publicacion-materiales": "Política de publicación de materiales" };
  const title = titles[policy.tipo] || policy.tipo;
  return (
    <div className="policy-dialog-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="policy-dialog" role="dialog" aria-modal="true" aria-labelledby="policy-dialog-title">
        <div className="policy-dialog__header">
          <div>
            <p className="eyebrow">{uiText("Documento de demostración")}</p>
            <h2 id="policy-dialog-title">{uiText(title)}</h2>
            <p className="policy-dialog__version">{uiText("Versión:")} {policy.version}</p>
          </div>
          <button type="button" className="button icon-button" aria-label={uiText("Cerrar documento")} onClick={onClose}>×</button>
        </div>
        <div className="policy-dialog__body" tabIndex="0">
          <article className="policy-copy policy-copy--formatted" lang="es">{renderPolicy(policy.contenido)}</article>
        </div>
        <div className="policy-dialog__footer">
          <p>{uiText(acceptanceRequired ? "Leí el documento y acepto esta versión para continuar." : "Documento informativo. Esta pantalla no registra una aceptación.")}</p>
          <div className="policy-dialog__actions">
            <button type="button" className="button secondary" onClick={onClose}>{uiText("Cerrar")}</button>
            {acceptanceRequired && <button type="button" className="button" onClick={() => { onAccept(policy.tipo); onClose(); }}>{uiText("Acepto")}</button>}
          </div>
        </div>
      </section>
    </div>
  );
}
