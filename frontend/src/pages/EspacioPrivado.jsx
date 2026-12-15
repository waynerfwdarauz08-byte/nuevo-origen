import { dateLocale } from "../services/i18n.js";
import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { useSession } from "../components/SessionProvider";
import { api } from "../services/identity";
import { roleLabel } from "../services/presentation";
import GoogleAccount from "../components/GoogleAccount";
export default function EspacioPrivado() {
  const { session, refresh } = useSession();
  const [account, setAccount] = useState(null);
  const [company, setCompany] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);
  const canEdit = session.permisos.includes("perfil.gestionar");
  useEffect(() => {
    const c = new AbortController();
    setError("");
    Promise.all([
      api("/mi-cuenta", {
        signal: c.signal,
      }),
      session.permisos.includes("perfil.leer")
        ? api("/mi-empresa", {
            signal: c.signal,
          })
        : Promise.resolve(session.empresa),
    ])
      .then(([a, e]) => {
        setAccount(a);
        setCompany(e);
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos cargar tu perfil.");
      });
    return () => c.abort();
  }, [attempt, session.permisos.join(",")]);
  async function save(event, companyForm) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setSuccess("");
    const fields = companyForm
      ? [
          "nombre",
          "sector",
          "descripcion",
          "correo_contacto",
          "telefono",
          "ubicacion_publica",
          "direccion_privada",
        ]
      : ["nombre"];
    try {
      const data = await api(companyForm ? "/mi-empresa" : "/mi-cuenta", {
        method: "PATCH",
        body: Object.fromEntries(fields.map((key) => [key, f.get(key)])),
      });
      if (companyForm) setCompany(data);
      else
        setAccount({
          ...account,
          ...data,
        });
      await refresh();
      setSuccess("Cambios guardados.");
    } catch (e) {
      setError(e.status ? e.message : "No pudimos guardar los cambios.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section identity-page identity-page--wide profile-page">
      <h1>
        {session.empresa
          ? uiText("Tu espacio empresarial")
          : uiText("Tu cuenta de plataforma")}
      </h1>
      <div className="profile-overview">
        <div className="identity-card profile-session">
          <p className="eyebrow">{uiText("Sesi\xF3n activa")}</p>
          <p><strong>{session.usuario.nombre}</strong>{session.empresa ? <> {"\u00b7 "}<strong>{session.empresa.nombre}</strong></> : null}</p>
          <p className="presentation-note">{uiText("Tus funciones:")} {session.roles.map(roleLabel).join(", ")}.</p>
          <details className="profile-access-details">
            <summary>{uiText("Detalles de acceso")}</summary>
            <p>{uiText("Tu sesi\xF3n vence el")} {new Date(session.vence_en).toLocaleString(dateLocale(), { timeZone: "America/Costa_Rica" })} {uiText("(Costa Rica).")}</p>
          </details>
        </div>
      </div>
      {error && (
        <div role="alert">
          <p>{uiText(error)}</p>
          {!account && (
            <button className="button" onClick={() => retry(attempt + 1)}>
              {uiText("Reintentar")}
            </button>
          )}
        </div>
      )}
      {success && <p role="status">{uiText(success)}</p>}
      {!account || (session.empresa && !company) ? (
        <p role="status">{uiText("Cargando perfil\u2026")}</p>
      ) : (
        <div className="profile-columns">
          <form
            className="identity-form"
            onSubmit={(event) => save(event, false)}
          >
            <h2>{uiText("Tu perfil")}</h2>
            <label>
              {uiText("Nombre")}
              <input
                name="nombre"
                defaultValue={account.nombre}
                required
                maxLength={120}
              />
            </label>
            <label>
              {uiText("Correo de acceso")}
              <input value={account.correo} readOnly type="email" />
            </label>
            <p className="presentation-note">
              {uiText(
                "El cambio de correo requiere verificaci\xF3n y todav\xEDa no est\xE1 habilitado.",
              )}
            </p>
            <button className="button" disabled={busy}>
              {uiText("Guardar mi perfil")}
            </button>
            <details className="profile-acceptances">
              <summary>{uiText("Aceptaciones registradas")}</summary>
            {account.aceptaciones.map((a) => (
              <p className="presentation-note" key={a.tipo}>
                {a.tipo}: {a.version} ·{" "}
                {new Date(a.aceptada_en).toLocaleString(dateLocale(), {
                  timeZone: "America/Costa_Rica",
                })}{" "}
                {uiText("\xB7 documento en borrador.")}
              </p>
            ))}
            </details>
          </form>
          {company && (
            <form
              className="identity-form"
              onSubmit={(event) => save(event, true)}
            >
              <h2>{uiText("Tu empresa")}</h2>
              {!canEdit && (
                <p>
                  {uiText(
                    "Tu funci\xF3n permite consultar el perfil empresarial, sin modificarlo.",
                  )}
                </p>
              )}
              <fieldset disabled={!canEdit || busy}>
                <legend>{uiText("Datos empresariales")}</legend>
                {[
                  ["nombre", "Nombre", 150],
                  ["sector", "Sector", 80],
                  ["correo_contacto", "Correo de contacto", 254],
                  ["telefono", "Teléfono", 30],
                  ["ubicacion_publica", "Ubicación pública aproximada", 160],
                ].map(([name, label, max]) => (
                  <label key={name}>
                    {uiText(label)}
                    <input
                      name={name}
                      defaultValue={company[name]}
                      maxLength={max}
                      type={name === "correo_contacto" ? "email" : "text"}
                      required={name !== "telefono"}
                    />
                  </label>
                ))}
                <label>
                  {uiText("Descripci\xF3n")}
                  <textarea
                    name="descripcion"
                    defaultValue={company.descripcion}
                    maxLength={4000}
                  />
                </label>
                <label>
                  {uiText("Direcci\xF3n privada")}
                  <textarea
                    name="direccion_privada"
                    defaultValue={company.direccion_privada}
                    maxLength={4000}
                  />
                </label>
              </fieldset>
              {canEdit && (
                <button className="button" disabled={busy}>
                  {uiText("Guardar empresa")}
                </button>
              )}
            </form>
          )}
        </div>
      )}
      <GoogleAccount key={session.usuario.id} />
    </section>
  );
}
