import { uiText } from "../services/i18n.js";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSession } from "../components/SessionProvider";
import { safeReturn } from "../services/returnTo";
export default function Acceso() {
  const { login } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const back = safeReturn(params.get("volver"));
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await login({
        correo: form.get("correo"),
        password: form.get("password"),
      });
      navigate(back, {
        replace: true,
      });
    } catch (e) {
      setError(
        e.status
          ? e.message
          : "No pudimos contactar con el servidor. Intentá de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section identity-page">
      <h1>{uiText("Inici\xE1 sesi\xF3n")}</h1>
      <p>{uiText("Ingres\xE1 a tu espacio empresarial.")}</p>
      <form className="identity-form" onSubmit={submit}>
        <label>
          {uiText("Correo")}
          <input
            type="email"
            name="correo"
            autoComplete="username"
            required
            maxLength={254}
          />
        </label>
        <label>
          {uiText("Contrase\xF1a")}
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            maxLength={72}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {uiText(error)}
          </p>
        )}
        <button className="button" disabled={busy}>
          {busy ? uiText("Ingresando\u2026") : uiText("Iniciar sesi\xF3n")}
        </button>
      </form>
      <p>
        {uiText("\xBFTodav\xEDa no ten\xE9s cuenta?")}{" "}
        <Link to={"/registro?volver=" + encodeURIComponent(back)}>
          {uiText("Registr\xE1 tu empresa")}
        </Link>
        .
      </p>
      <p className="presentation-note">
        <Link to="/recuperacion">{uiText("Recuperar acceso")}</Link>
        {uiText(
          ". La recuperaci\xF3n por correo todav\xEDa no est\xE1 habilitada.",
        )}
      </p>
    </section>
  );
}
