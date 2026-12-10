import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { uiText } from "../services/i18n.js";
import { api } from "../services/identity";
import PolicyDialog from "../components/PolicyDialog.jsx";

export default function PoliticaLocal() {
  const { tipo } = useParams();
  const navigate = useNavigate();
  const [policy, setPolicy] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const c = new AbortController();
    api("/politicas/" + encodeURIComponent(tipo), { signal: c.signal })
      .then((data) => setPolicy(data.politica))
      .catch((e) => { if (e.name !== "AbortError") setError("No pudimos cargar este documento."); });
    return () => c.abort();
  }, [tipo]);
  return (
    <section className="section identity-page">
      {error ? <p role="alert">{uiText(error)}</p> : !policy ? (
        <p role="status">{uiText("Cargando\u2026")}</p>
      ) : (
        <PolicyDialog
          policy={policy}
          onAccept={() => navigate(-1)}
          onClose={() => navigate(-1)}
        />
      )}
    </section>
  );
}
