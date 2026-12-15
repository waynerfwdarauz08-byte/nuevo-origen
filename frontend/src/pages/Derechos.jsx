import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
import { useOperation, OperationStatus } from "../components/OperationForms";
import PasswordField from "../components/PasswordField";
export function Recuperacion() {
  const op = useOperation(),
    [aviso, setAviso] = useState(""),
    [config, setConfig] = useState(null),
    [configError, setConfigError] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setConfigError(false);
    api("/auth/recuperacion/config", { signal: c.signal })
      .then((v) => {
        if (!c.signal.aborted) setConfig(v);
      })
      .catch(() => {
        if (!c.signal.aborted) setConfigError(true);
      });
    return () => c.abort();
  }, [attempt]);
  return (
    <section className="section identity-page auth-page recovery-page">
      <h1>{uiText("Recuperar acceso")}</h1>
      <p>{uiText("Te ayudamos a volver a tu cuenta.")}</p>
      {!config && (
        <div role={configError ? "alert" : "status"}>
          {configError ? (
            <>
              <p>
                {uiText("No pudimos consultar las opciones de recuperación.")}
              </p>
              <button
                className="button secondary"
                onClick={() => retry((v) => v + 1)}
              >
                {uiText("Reintentar")}
              </button>
            </>
          ) : (
            uiText("Cargando…")
          )}
        </div>
      )}
      {config?.correo_disponible && (
        <form
          className="identity-form"
          onSubmit={(e) => {
            e.preventDefault();
            op.run("/auth/recuperacion", {
              correo: new FormData(e.currentTarget).get("correo"),
            }).then((r) => {
              if (r) setAviso(r.aviso);
            });
          }}
        >
          <label>
            {uiText("Correo de la cuenta")}
            <input
              name="correo"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
            />
          </label>
          <button
            className="button auth-submit"
            disabled={op.busy}
            aria-busy={op.busy}
          >
            {uiText(
              op.busy
                ? "Enviando solicitud…"
                : "Solicitar enlace de recuperación",
            )}
          </button>
        </form>
      )}
      {config && !config.correo_disponible && (
        <div className="recovery-note">
          <h2>{uiText("Otras formas de volver")}</h2>
          <p>
            {uiText(
              "La recuperación por correo todavía no está disponible. Podés usar Google si ya lo vinculaste o solicitar ayuda a la administración.",
            )}
          </p>
        </div>
      )}
      {config?.google_disponible && (
        <Link className="button secondary" to="/acceso">
          {uiText("Entrar con mi cuenta de Google")}
        </Link>
      )}
      {op.error && (
        <p role="alert" className="form-error">
          {uiText(op.error)}
        </p>
      )}
      {aviso && <p role="status">{aviso}</p>}
      <Link to="/acceso">{uiText("Volver al acceso")}</Link>
    </section>
  );
}
export function Restablecer() {
  const op = useOperation(),
    [token] = useState(
      () =>
        new URLSearchParams(window.location.hash.slice(1)).get("token") || "",
    ),
    [done, setDone] = useState(false);
  useEffect(() => {
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search,
    );
  }, []);
  return (
    <section className="section identity-page auth-page recovery-page">
      <h1>{uiText("Restablecer contrase\xF1a")}</h1>
      {done ? (
        <p role="status">
          {uiText(
            "Contrase\xF1a actualizada. Todas las sesiones anteriores fueron revocadas.",
          ) + " "}
          <Link to="/acceso">{uiText("Iniciar sesi\xF3n")}</Link>
        </p>
      ) : !/^[a-f0-9]{64}$/.test(token) ? (
        <p>
          {uiText(
            "No hay un enlace de recuperaci\xF3n disponible. Solicit\xE1 uno nuevo a la administraci\xF3n.",
          )}
        </p>
      ) : (
        <form
          className="identity-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              p = f.get("password");
            if (p !== f.get("repetir")) {
              e.currentTarget.elements.repetir.setCustomValidity(
                "Las contraseñas deben coincidir.",
              );
              e.currentTarget.reportValidity();
              return;
            }
            if (
              await op.run("/auth/restablecer", {
                token,
                password: p,
              })
            )
              setDone(true);
          }}
        >
          <PasswordField
            label="Nueva contraseña"
            required
            name="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={72}
            onChange={(e) =>
              e.target.form.elements.repetir.setCustomValidity("")
            }
            aria-describedby="reset-help"
          />
          <PasswordField
            label="Repetir contraseña"
            required
            name="repetir"
            autoComplete="new-password"
            minLength={12}
            maxLength={72}
            onChange={(e) => e.target.setCustomValidity("")}
          />
          <p id="reset-help" className="presentation-note">
            {uiText(
              "Al menos 12 caracteres y hasta 72 bytes; algunos caracteres ocupan más de un byte.",
            )}
          </p>
          <p>
            {uiText(
              "Al confirmar se cerrar\xE1n todas las sesiones y se revocar\xE1n enlaces pendientes emitidos por esta cuenta.",
            )}
          </p>
          <button
            className="button auth-submit"
            disabled={op.busy}
            aria-busy={op.busy}
          >
            {uiText("Guardar nueva contrase\xF1a")}
          </button>
        </form>
      )}
      <OperationStatus operation={op} />
      {!done && (
        <Link to="/recuperacion">{uiText("Solicitar otro enlace")}</Link>
      )}
    </section>
  );
}
export default function Derechos() {
  const { session } = useSession(),
    op = useOperation(),
    [data, setData] = useState(null),
    [preference, setPreference] = useState(false),
    [error, setError] = useState(""),
    [revision, refresh] = useState(0),
    [link, setLink] = useState(""),
    [deleteStep, setDeleteStep] = useState(0),
    [deleteDone, setDeleteDone] = useState(false);
  const admin =
    session.permisos.includes("derechos.procesar") && !session.empresa;
  useEffect(() => {
    const c = new AbortController();
    Promise.all([
      api(admin ? "/administracion/derechos" : "/mi-cuenta/derechos", {
        signal: c.signal,
      }),
      api("/mi-cuenta/consentimientos", {
        signal: c.signal,
      }),
    ])
      .then(([d, p]) => {
        setData(d);
        setPreference(p.comunicaciones_opcionales);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [revision, admin]);
  async function exportData(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const result = await op.run("/mi-cuenta/exportacion", {
      password: new FormData(form).get("password"),
    });
    if (result) {
      form.reset();
      const url = URL.createObjectURL(
          new Blob([JSON.stringify(result, null, 2)], {
            type: "application/json",
          }),
        ),
        a = document.createElement("a");
      a.href = url;
      a.download = "mis-datos.json";
      a.click();
      URL.revokeObjectURL(url);
    }
  }
  async function anonymizeAccount(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (deleteStep < 1) { setDeleteStep(1); return; }
    const result = await op.run("/mi-cuenta/anonimizar", {
      password: new FormData(form).get("password"),
      confirmacion: new FormData(form).get("confirmacion"),
    }, "POST");
    if (result) { setDeleteDone(true); window.dispatchEvent(new Event("session-ended")); }
  }
  return (
    <section className="section identity-page identity-page--wide rights-page">
      <h1>{uiText("Privacidad y derechos")}</h1>
      <p className="draft-notice">
        {uiText(
          "Las pol\xEDticas siguen en revisi\xF3n. Tu solicitud ser\xE1 revisada por la administraci\xF3n antes de realizar cambios; enviarla no elimina tus datos ni cierra tu empresa.",
        )}
      </p>
      <OperationStatus operation={op} />
      {error && <p role="alert">{uiText(error)}</p>}
      <form
        className="identity-form identity-card"
        onSubmit={async (e) => {
          e.preventDefault();
          await op.run(
            "/mi-cuenta/consentimientos",
            {
              comunicaciones_opcionales: preference,
            },
            "PUT",
          );
        }}
      >
        <h2>{uiText("Preferencias opcionales")}</h2>
        <label className="check-row">
          <input
            type="checkbox"
            checked={preference}
            onChange={(e) => setPreference(e.target.checked)}
          />
          {uiText("Acepto comunicaciones opcionales")}
        </label>
        <button disabled={op.busy || !data}>
          {uiText("Guardar preferencia")}
        </button>
        <p>
          {uiText(
            "Esta elecci\xF3n es independiente de los avisos necesarios para usar tu cuenta. El env\xEDo de correos todav\xEDa no est\xE1 disponible.",
          )}
        </p>
      </form>
      <form className="identity-form identity-card" onSubmit={exportData}>
        <h2>{uiText("Exportar mis datos")}</h2>
        <p>
          {uiText(
            "Incluye perfil, aceptaciones, consentimientos, solicitudes de derechos, mensajes propios con acceso vigente y datos de tus documentos. Los archivos se descargan desde Documentos; el historial de IA sigue pendiente.",
          )}
        </p>
        <label>
          {uiText("Contrase\xF1a actual")}
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            maxLength={72}
          />
        </label>
        <button disabled={op.busy}>{uiText("Descargar mis datos")}</button>
      </form>
      {!admin && !deleteDone && (
        <form className="identity-form identity-card account-danger-zone" onSubmit={anonymizeAccount}>
          <h2>{uiText("Cerrar y anonimizar mi cuenta")}</h2>
          <p>{uiText("La cuenta se desactivará y tus datos personales se ocultarán. Se conservarán los registros empresariales necesarios, sin borrar ofertas, acuerdos ni auditoría.")}</p>
          {deleteStep === 0 ? <button type="submit" className="button danger">{uiText("Continuar")}</button> : <>
            <p role="alert">{uiText("Segundo paso: confirmá que entendés que perderás el acceso. Escribí ELIMINAR MI CUENTA y tu contraseña actual.")}</p>
            <label>{uiText("Confirmación")}</label><input name="confirmacion" required pattern="ELIMINAR MI CUENTA" autoComplete="off" />
            <label>{uiText("Contraseña actual")}</label><input name="password" type="password" required autoComplete="current-password" />
            <button type="submit" className="button danger" disabled={op.busy}>{uiText("Confirmar y cerrar cuenta")}</button>
          </>}
        </form>
      )}
      {deleteDone && <p role="status" className="draft-notice">{uiText("Tu cuenta fue anonimizada y las sesiones fueron revocadas. Los registros empresariales se conservaron sin datos personales visibles.")}</p>}
      {!admin && (
        <form
          className="identity-form identity-card"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            if (
              await op.run("/mi-cuenta/derechos", {
                tipo: f.get("tipo"),
                detalle: f.get("detalle"),
                password: f.get("password"),
              })
            ) {
              form.reset();
              refresh((v) => v + 1);
            }
          }}
        >
          <h2>{uiText("Solicitar revisi\xF3n de mis datos")}</h2>
          <label>
            {uiText("Tipo")}
            <select name="tipo" required defaultValue="">
              <option value="" disabled>
                {uiText("Seleccionar")}
              </option>
              <option value="acceso">{uiText("Acceso")}</option>
              <option value="rectificacion">
                {uiText("Rectificaci\xF3n")}
              </option>
              <option value="eliminacion">{uiText("Eliminaci\xF3n")}</option>
              <option value="baja">{uiText("Baja personal")}</option>
              {session.permisos.includes("empresa.baja") && (
                <option value="baja_empresa">
                  {uiText("Baja empresarial sujeta a revisi?n")}
                </option>
              )}
            </select>
          </label>
          <label>
            {uiText("Qu\xE9 necesit\xE1s revisar")}
            <textarea name="detalle" required minLength={10} maxLength={4000} />
          </label>
          <label>
            {uiText("Contrase\xF1a actual")}
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          <button disabled={op.busy}>{uiText("Registrar solicitud")}</button>
        </form>
      )}
      <h2>
        {admin ? uiText("Solicitudes para revisar") : uiText("Mis solicitudes")}
      </h2>
      {!data ? (
        <p role="status">{uiText("Cargando\u2026")}</p>
      ) : data.solicitudes.length ? (
        data.solicitudes.map((r) => (
          <article className="identity-card" key={r.id}>
            <h3>
              #{r.id} · {r.tipo} · {r.estado}
            </h3>
            <p>{r.detalle}</p>
            {r.resolucion && (
              <p>
                {uiText("Revisi\xF3n:") + " "}
                {r.resolucion}
              </p>
            )}
            {admin && (
              <form
                className="identity-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (
                    await op.run(`/administracion/derechos/${r.id}/revisar`, {
                      motivo: new FormData(e.currentTarget).get("motivo"),
                    })
                  )
                    refresh((v) => v + 1);
                }}
              >
                <label>
                  {uiText("Nota de revisi\xF3n")}
                  <textarea
                    name="motivo"
                    required
                    minLength={10}
                    maxLength={4000}
                  />
                </label>
                <button disabled={op.busy}>
                  {uiText("Registrar revisi\xF3n pendiente")}
                </button>
              </form>
            )}
          </article>
        ))
      ) : (
        <p>{uiText("No hay solicitudes registradas.")}</p>
      )}
      {admin && import.meta.env.DEV && (
        <form
          className="identity-form identity-card"
          onSubmit={async (e) => {
            e.preventDefault();
            setLink("");
            const f = new FormData(e.currentTarget),
              r = await op.run("/administracion/recuperacion", {
                usuario_id: f.get("usuario_id"),
                identidad_verificada: true,
                motivo: f.get("motivo"),
              });
            if (r) setLink(r.entrega.enlace);
          }}
        >
          <h2>{uiText("Restablecer el acceso a una cuenta")}</h2>
          <p>
            {uiText(
              "Disponible solo en desarrollo. Verific\xE1 la identidad antes de crear el enlace.",
            )}
          </p>
          <label>
            {uiText("ID de la cuenta verificada")}
            <input
              name="usuario_id"
              required
              inputMode="numeric"
              pattern="[1-9][0-9]*"
            />
          </label>
          <label>
            {uiText("Motivo y m\xE9todo de verificaci\xF3n")}
            <textarea name="motivo" required minLength={10} maxLength={4000} />
          </label>
          <label className="check-row">
            <input type="checkbox" required />
            {uiText(
              "Verifiqu\xE9 por un medio independiente que la persona es titular de la cuenta.",
            )}
          </label>
          <button disabled={op.busy}>
            {uiText("Emitir enlace sin enviar correo")}
          </button>
          {link && (
            <div className="draft-notice">
              <p>
                {uiText(
                  "No se envi\xF3 correo. Entrega privada y de una sola vez; vence en una hora.",
                )}
              </p>
              <label>
                {uiText("Enlace privado")}
                <input readOnly value={link} />
              </label>
              <button type="button" onClick={() => setLink("")}>
                {uiText("Ocultar enlace")}
              </button>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
