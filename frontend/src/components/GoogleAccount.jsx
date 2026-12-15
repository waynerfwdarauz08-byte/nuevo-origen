import { useEffect, useState } from "react";
import { api } from "../services/identity";
import { uiText } from "../services/i18n.js";
import GoogleAccessButton from "./GoogleAccessButton";
export default function GoogleAccount() {
  const [linked, setLinked] = useState(null),
    [enabled, setEnabled] = useState(false),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    Promise.all([
      api("/mi-cuenta/google", { signal: c.signal }),
      api("/auth/google/config", { signal: c.signal }),
    ])
      .then(([status, config]) => {
        if (!c.signal.aborted) {
          setLinked(status.vinculada);
          setEnabled(config.habilitado);
          setError("");
        }
      })
      .catch((e) => {
        if (!c.signal.aborted)
          setError(
            e.status ? e.message : "No pudimos consultar tu acceso con Google.",
          );
      });
    return () => c.abort();
  }, [attempt]);
  if (linked === false && !enabled) return null;
  if (linked === null)
    return error ? (
      <div role="alert">
        <p>{uiText(error)}</p>
        <button
          className="button secondary"
          onClick={() => retry((v) => v + 1)}
        >
          {uiText("Reintentar")}
        </button>
      </div>
    ) : null;
  return (
    <details className="identity-card identity-form profile-google-settings">
      <summary>
        <span>{uiText("Acceso con Google")}</span>
        <span className="profile-google-status">
          {linked ? uiText("Vinculado") : uiText("Disponible")}
        </span>
      </summary>
      <div className="profile-google-content">
      <p>
        {uiText(
          linked
            ? "Tu cuenta de Google está vinculada."
            : "Vinculá la cuenta de Google que usa tu mismo correo de acceso.",
        )}
      </p>
      <label>
        {uiText("Contraseña actual")}
        <input
          type="password"
          autoComplete="current-password"
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy}
        />
      </label>
      {!linked && (
        <GoogleAccessButton
          purpose="vincular"
          disabled={busy || !password}
          onCredential={async (credential) => {
            setError("");
            setNotice("");
            const result = await api("/mi-cuenta/google", {
              method: "POST",
              body: { credential, password },
            });
            setLinked(result.vinculada);
            setPassword("");
            setNotice("Google vinculado. Ya podés usarlo para iniciar sesión.");
          }}
        />
      )}
      {linked && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            setNotice("");
            try {
              const result = await api("/mi-cuenta/google", {
                method: "DELETE",
                body: { password },
              });
              setLinked(result.vinculada);
              setPassword("");
              setNotice(
                "Google desvinculado. Se cerraron las otras sesiones; conservás el acceso con contraseña.",
              );
            } catch (e) {
              setError(
                e.status
                  ? e.message
                  : "No pudimos actualizar tu acceso con Google.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="check-label">
            <input type="checkbox" required disabled={busy} />
            <span>
              {uiText(
                "Confirmo que quiero desvincular Google y cerrar mis otras sesiones.",
              )}
            </span>
          </label>
          <button className="button secondary" disabled={busy || !password}>
            {uiText("Desvincular Google")}
          </button>
        </form>
      )}
      {error && <p role="alert">{uiText(error)}</p>}
      {notice && <p role="status">{uiText(notice)}</p>}
      </div>
    </details>
  );
}
