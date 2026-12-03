import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSession } from "../components/SessionProvider";
import { api } from "../services/identity";
import { safeReturn } from "../services/returnTo";
export default function Registro() {
  const { register } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [policies, setPolicies] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);
  const back = safeReturn(params.get("volver"));
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api("/politicas", {
      signal: controller.signal,
    })
      .then((data) => setPolicies(data.politicas))
      .catch((e) => {
        if (e.name !== "AbortError")
          setError("No pudimos cargar los borradores. Volvé a intentarlo.");
      });
    return () => controller.abort();
  }, [attempt]);
  async function submit(event) {
    event.preventDefault();
    if (!policies) return;
    setBusy(true);
    setError("");
    const f = new FormData(event.currentTarget);
    try {
      await register({
        empresa: {
          nombre: f.get("empresa"),
          sector: f.get("sector"),
          correo_contacto: f.get("correo_contacto"),
          ubicacion_publica: f.get("ubicacion_publica"),
        },
        usuario: {
          nombre: f.get("nombre"),
          correo: f.get("correo"),
          password: f.get("password"),
        },
        aceptaciones: policies.map((p) => ({
          tipo: p.tipo,
          version: p.version,
          aceptada: f.get(p.tipo) === "on",
        })),
        comunicaciones_opcionales: f.get("comunicaciones") === "on",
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
      <h1>{uiText("Registr\xE1 tu empresa")}</h1>
      <p>
        {uiText(
          "Cre\xE1 tu cuenta individual de administrador. Podr\xE1s ofrecer y recibir materiales desde la misma empresa.",
        )}
      </p>
      <p className="draft-notice">
        <strong>{uiText("Documentos en revisi\xF3n:")}</strong>
        {" " +
          uiText(
            "los t\xE9rminos y la privacidad son borradores, no versiones definitivas.",
          )}
      </p>
      {!policies ? (
        <div role="status">
          {error ? (
            <>
              <p role="alert">{uiText(error)}</p>
              <button className="button" onClick={() => retry(attempt + 1)}>
                {uiText("Reintentar")}
              </button>
            </>
          ) : (
            uiText("Cargando borradores\u2026")
          )}
        </div>
      ) : (
        <form className="identity-form" onSubmit={submit}>
          <fieldset>
            <legend>{uiText("Tu empresa")}</legend>
            <label>
              {uiText("Nombre de la empresa")}
              <input
                name="empresa"
                required
                maxLength={150}
                autoComplete="organization"
              />
            </label>
            <label>
              {uiText("Sector")}
              <input name="sector" required maxLength={80} />
            </label>
            <label>
              {uiText("Correo de contacto empresarial")}
              <input
                name="correo_contacto"
                type="email"
                required
                maxLength={254}
              />
            </label>
            <label>
              {uiText("Ubicaci\xF3n p\xFAblica aproximada")}
              <input
                name="ubicacion_publica"
                required
                maxLength={160}
                placeholder={uiText(
                  "Cant\xF3n y provincia; no ingres\xE9s la direcci\xF3n exacta",
                )}
              />
            </label>
          </fieldset>
          <fieldset>
            <legend>{uiText("Tu cuenta de administrador")}</legend>
            <label>
              {uiText("Nombre")}
              <input
                name="nombre"
                autoComplete="name"
                required
                maxLength={120}
              />
            </label>
            <label>
              {uiText("Correo de acceso")}
              <input
                name="correo"
                type="email"
                autoComplete="username"
                required
                maxLength={254}
              />
            </label>
            <label>
              {uiText("Contrase\xF1a")}
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
                aria-describedby="password-help"
              />
            </label>
            <p id="password-help" className="presentation-note">
              {uiText(
                "Al menos 12 caracteres y hasta 72 bytes; algunos caracteres ocupan m\xE1s de un byte.",
              )}
            </p>
          </fieldset>
          <fieldset>
            <legend>{uiText("T\xE9rminos y privacidad")}</legend>
            {policies.map((p) => (
              <label className="check-label" key={p.tipo}>
                <input type="checkbox" name={p.tipo} required />
                <span>
                  {uiText("Acepto el borrador de")}{" "}
                  <Link
                    to={"/politicas/" + p.tipo}
                    target="_blank"
                    rel="noopener"
                  >
                    {p.tipo === "terminos"
                      ? uiText("t\xE9rminos")
                      : uiText("privacidad")}
                    {" " + uiText("(abre en otra pesta\xF1a)")}
                  </Link>
                  {uiText(", versi\xF3n") + " "}
                  {p.version}.
                </span>
              </label>
            ))}
            <label className="check-label">
              <input type="checkbox" name="comunicaciones" />
              <span>
                {uiText(
                  "Quiero comunicaciones opcionales. Esta preferencia es voluntaria; no se enviar\xE1n correos en esta etapa.",
                )}
              </span>
            </label>
          </fieldset>
          {error && (
            <p className="form-error" role="alert">
              {uiText(error)}
            </p>
          )}
          <button className="button" disabled={busy}>
            {busy
              ? uiText("Registrando\u2026")
              : uiText("Registrar mi empresa")}
          </button>
        </form>
      )}
      <p>
        {uiText("\xBFYa ten\xE9s cuenta?")}{" "}
        <Link to={"/acceso?volver=" + encodeURIComponent(back)}>
          {uiText("Inici\xE1 sesi\xF3n")}
        </Link>
        .
      </p>
    </section>
  );
}
