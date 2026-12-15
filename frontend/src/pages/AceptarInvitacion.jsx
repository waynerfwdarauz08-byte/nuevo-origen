import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
import { functions } from "./Equipo";
import PolicyDialog from "../components/PolicyDialog";
export default function AceptarInvitacion() {
  const [token] = useState(
    () => new URLSearchParams(window.location.hash.slice(1)).get("token") || "",
  );
  const [details, setDetails] = useState(null),
    [policies, setPolicies] = useState(null),
    [error, setError] = useState(""),
    [openPolicy, setOpenPolicy] = useState(null),
    [acceptedPolicies, setAcceptedPolicies] = useState({}),
    [busy, setBusy] = useState(false),
    [attempt, retry] = useState(0);
  const { session, acceptInvitation } = useSession(),
    navigate = useNavigate();
  useEffect(() => {
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search,
    );
    const c = new AbortController();
    setError("");
    Promise.all([
      api("/invitaciones/consultar", {
        method: "POST",
        body: {
          token,
        },
        signal: c.signal,
      }),
      api("/politicas", {
        signal: c.signal,
      }),
    ])
      .then(([d, p]) => {
        setDetails(d);
        setPolicies(p.politicas);
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(
            e.status ? e.message : "No pudimos consultar la invitación.",
          );
      });
    return () => c.abort();
  }, [token, attempt]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      await acceptInvitation({
        token,
        nombre: f.get("nombre"),
        password: f.get("password"),
        aceptaciones: policies.map((p) => ({
          tipo: p.tipo,
          version: p.version,
          aceptada: f.get(p.tipo) === "on",
        })),
        comunicaciones_opcionales: f.get("comunicaciones") === "on",
      });
      navigate("/mi-espacio", {
        replace: true,
      });
    } catch (e) {
      setError(e.status ? e.message : "No pudimos aceptar la invitación.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section identity-page">
      <h1>{uiText("Aceptar invitaci\xF3n")}</h1>
      <p>
        {uiText(
          "El enlace es privado y de un solo uso. Se retir\xF3 de la barra de direcciones; si recarg\xE1s, necesit\xE1s abrir el enlace original.",
        )}
      </p>
      {error && (
        <p className="form-error" role="alert">
          {uiText(error)}
        </p>
      )}
      {!details || !policies ? (
        <>
          {!error ? (
            <p role="status">{uiText("Consultando invitaci\xF3n\u2026")}</p>
          ) : (
            <button className="button" onClick={() => retry((v) => v + 1)}>
              {uiText("Reintentar")}
            </button>
          )}
        </>
      ) : (
        <>
          <p>
            {uiText("Empresa:") + " "}
            <strong>{details.empresa}</strong>
          </p>
          <p>
            {uiText("Cuenta:") + " "}
            {details.correo}
          </p>
          <p>
            {uiText("Funciones:") + " "}
            {details.funciones.map((c) => functions[c]).join(", ")}
          </p>
          <p className="draft-notice">
            {uiText(
              "Esta invitación se comparte mediante enlace; no se envió por correo. Al continuar, aceptás los términos y la política de privacidad oficiales de Nuevo Origen.",
            )}
          </p>
          {session ? (
            <p role="alert">
              {uiText(
                "Cerr\xE1 tu sesi\xF3n desde la cabecera antes de aceptar esta invitaci\xF3n. No se trasladar\xE1n cuentas existentes entre empresas.",
              )}
            </p>
          ) : (
            <form className="identity-form" onSubmit={submit}>
              <label>
                {uiText("Nombre")}
                <input
                  name="nombre"
                  required
                  maxLength={120}
                  autoComplete="name"
                />
              </label>
              <label>
                {uiText("Contrase\xF1a nueva")}
                <input
                  type="password"
                  name="password"
                  required
                  minLength={12}
                  maxLength={72}
                  autoComplete="new-password"
                />
              </label>
              <p>{uiText("Al menos 12 caracteres y hasta 72 bytes.")}</p>
              <fieldset>
                <legend>{uiText("T\xE9rminos y privacidad")}</legend>
                {policies.map((p) => (
                  <label className="check-label" key={p.tipo}>
                    <input type="checkbox" required name={p.tipo} checked={!!acceptedPolicies[p.tipo]} onChange={() => setAcceptedPolicies((v) => ({ ...v, [p.tipo]: !v[p.tipo] }))} />
                    <span>
                      {p.tipo === "terminos" ? uiText("Acepto los términos") : uiText("Acepto la privacidad")}{" "}
                      <button type="button" className="policy-link" onClick={() => setOpenPolicy(p)}>{uiText("Leer documento")}</button>
                    </span>
                  </label>
                ))}
                <label className="check-label">
                  <input type="checkbox" name="comunicaciones" />
                  <span>
                    {uiText(
                      "Quiero comunicaciones opcionales; no se enviar\xE1n correos en esta etapa.",
                    )}
                  </span>
                </label>
              </fieldset>
              <button className="button" disabled={busy}>
                {busy
                  ? uiText("Aceptando\u2026")
                  : uiText("Aceptar y crear mi cuenta")}
              </button>
            </form>
          )}
        </>
      )}
      <PolicyDialog policy={openPolicy} acceptanceRequired onClose={() => setOpenPolicy(null)} onAccept={(tipo) => setAcceptedPolicies((v) => ({ ...v, [tipo]: true }))} />
    </section>
  );
}
