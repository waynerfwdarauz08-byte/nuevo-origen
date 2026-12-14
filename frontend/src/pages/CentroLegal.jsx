import { useEffect, useState } from "react";
import { uiText } from "../services/i18n.js";
import { api } from "../services/identity.js";
import PolicyDialog from "../components/PolicyDialog.jsx";

const policies = [["terminos", "Términos y condiciones", "Footer y formulario de registro"], ["privacidad", "Política de privacidad", "Footer y formulario de registro"], ["cookies", "Política de cookies", "Footer y banner de cookies"], ["uso-aceptable", "Política de uso aceptable", "Centro de ayuda y footer"], ["ia", "Política de inteligencia artificial", "Centro de IA y centro legal"], ["seguridad", "Política de seguridad", "Centro legal"], ["gestion-acuerdos", "Política de gestión de acuerdos", "Módulo de acuerdos y centro legal"], ["publicacion-materiales", "Política de publicación de materiales", "Formulario y centro legal"]];

export default function CentroLegal() {
  const [selected, setSelected] = useState(null), [documents, setDocuments] = useState({});
  useEffect(() => {
    Promise.all(policies.map(([id]) => api(`/politicas/${id}`))).then((rows) => setDocuments(Object.fromEntries(rows.map((row) => [row.politica.tipo, row.politica])))).catch(() => setDocuments({}));
  }, []);
  return <section className="section identity-page identity-page--wide legal-center">
    <p className="eyebrow">{uiText("Documentación")}</p><h1>{uiText("Centro legal")}</h1>
    <p className="draft-notice">{uiText("Documentos de demostración académica. No constituyen asesoría legal ni versiones productivas.")}</p>
    <div className="legal-grid">{policies.map(([id, title, place]) => <article className="legal-card" key={id}>
      <p className="eyebrow">{documents[id]?.version || uiText("Cargando versión")}</p><h2>{uiText(title)}</h2><p>{uiText("Disponible en:")} {uiText(place)}</p>
      <button type="button" className="button secondary" disabled={!documents[id]} onClick={() => setSelected(documents[id])}>{documents[id] ? uiText("Leer documento") : uiText("Cargando documento")}</button>
    </article>)}</div>
    <PolicyDialog policy={selected} onClose={() => setSelected(null)} />
  </section>;
}
