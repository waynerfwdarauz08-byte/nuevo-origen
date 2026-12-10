import { useState } from "react";
import { uiText } from "../services/i18n.js";

const policies = [
  ["terminos", "Términos y condiciones", "Footer y formulario de registro"],
  ["privacidad", "Política de privacidad", "Footer y formulario de registro"],
  ["cookies", "Política de cookies", "Footer y banner de cookies"],
  ["uso-aceptable", "Política de uso aceptable", "Centro de ayuda y footer"],
  ["ia", "Política de inteligencia artificial", "Centro de IA y centro legal"],
  ["seguridad", "Política de seguridad", "Centro legal"],
  ["gestion-acuerdos", "Política de gestión de acuerdos", "Módulo de acuerdos y centro legal"],
  ["publicacion-materiales", "Política de publicación de materiales", "Formulario y centro legal"],
];

export default function CentroLegal() {
  const [selected, setSelected] = useState(null);
  return (
    <section className="section identity-page identity-page--wide legal-center">
      <p className="eyebrow">{uiText("Documentación")}</p>
      <h1>{uiText("Centro legal")}</h1>
      <p className="draft-notice">Documentos de demostración académica. No constituyen asesoría legal ni versiones productivas.</p>
      <div className="legal-grid">
        {policies.map(([id, title, place]) => (
          <article className="legal-card" key={id}>
            <p className="eyebrow">demo-20261210</p>
            <h2>{uiText(title)}</h2>
            <p>{uiText("Disponible en:")} {uiText(place)}</p>
            <button type="button" className="button secondary" onClick={() => setSelected([id, title])}>
              {uiText("Leer documento")}
            </button>
          </article>
        ))}
      </div>
      {selected && (
        <div className="policy-dialog-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setSelected(null)}>
          <section className="policy-dialog" role="dialog" aria-modal="true" aria-labelledby="legal-title">
            <div className="policy-dialog__header">
              <div><p className="eyebrow">demo-20261210</p><h2 id="legal-title">{uiText(selected[1])}</h2></div>
              <button type="button" className="button icon-button" aria-label={uiText("Cerrar documento")} onClick={() => setSelected(null)}>×</button>
            </div>
            <div className="policy-dialog__body">
              <p><strong>{uiText("Documento disponible")}</strong></p>
              <p>{uiText("Esta política forma parte del paquete documental de demostración. Su contenido se mantiene versionado y debe revisarse antes de usar datos reales.")}</p>
              <p>{uiText("La versión completa se consulta desde el registro documental del proyecto y se publica únicamente después de verificar responsable, canal, conservación y proveedores.")}</p>
            </div>
            <div className="policy-dialog__footer">
              <p>{uiText("Lectura informativa; no registra aceptación desde este centro.")}</p>
              <button type="button" className="button" onClick={() => setSelected(null)}>{uiText("Cerrar")}</button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
