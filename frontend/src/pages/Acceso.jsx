import { uiText } from "../services/i18n.js";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSession } from "../components/SessionProvider";
import { safeReturn } from "../services/returnTo";
import GoogleAccessButton from "../components/GoogleAccessButton";
import Registro from "./Registro";
import { api } from "../services/identity";
import PasswordField from "../components/PasswordField";
export default function Acceso() {
  const { login, refresh } = useSession();
  const [google, setGoogle] = useState(null);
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
  if (google)
    return <Registro google={google} onCancel={() => setGoogle(null)} />;
  return (
    <section className="section identity-page auth-page">
      <h1>{uiText("Inici\xE1 sesi\xF3n")}</h1>
      <p>{uiText("Ingres\xE1 a tu espacio empresarial.")}</p>
      <GoogleAccessButton
        disabled={busy}
        onCredential={async (credential) => {
          const result = await api("/auth/google/login", {
            method: "POST",
            body: { credential },
          });
          if (result.registro_requerido)
            setGoogle({ credential, perfil: result.perfil });
          else {
            await refresh();
            navigate(back, { replace: true });
          }
        }}
      />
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
        <PasswordField
          label="Contraseña"
          name="password"
          autoComplete="current-password"
          required
          maxLength={72}
        />
        {error && (
          <p className="form-error" role="alert">
            {uiText(error)}
          </p>
        )}
        <button className="button auth-submit" disabled={busy}>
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
      </p>
    </section>
  );
}
