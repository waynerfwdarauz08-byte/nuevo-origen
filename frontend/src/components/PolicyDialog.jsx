import { uiText } from "../services/i18n.js";

export default function PolicyDialog({ policy, onAccept, onClose }) {
  if (!policy) return null;
  const title = policy.tipo === "terminos" ? "Términos" : "Privacidad";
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
          <div className="policy-copy" lang="es">{policy.contenido}</div>
        </div>
        <div className="policy-dialog__footer">
          <p>{uiText("Leí el documento y acepto esta versión para continuar.")}</p>
          <div className="policy-dialog__actions">
            <button type="button" className="button secondary" onClick={onClose}>{uiText("Cerrar")}</button>
            <button type="button" className="button" onClick={() => { onAccept(policy.tipo); onClose(); }}>{uiText("Acepto")}</button>
          </div>
        </div>
      </section>
    </div>
  );
}
