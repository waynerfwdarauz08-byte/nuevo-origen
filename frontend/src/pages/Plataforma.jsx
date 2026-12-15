import { dateLocale } from "../services/i18n.js";
import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
import { useOperation, OperationStatus } from "../components/OperationForms";
function Functions({ value, setValue }) {
  return (
    <fieldset>
      <legend>{uiText("Funciones globales combinables")}</legend>
      {[
        ["administrador_plataforma", "Administración de plataforma"],
        ["moderador", "Moderación"],
      ].map(([code, label]) => (
        <label className="check-row" key={code}>
          <input
            type="checkbox"
            checked={value.includes(code)}
            onChange={(e) =>
              setValue(
                e.target.checked
                  ? [...value, code]
                  : value.filter((c) => c !== code),
              )
            }
          />
          {uiText(label)}
        </label>
      ))}
    </fieldset>
  );
}
function Account({ user, onSave, busy }) {
  const [roles, setRoles] = useState(user.funciones);
  return (
    <form
      className="identity-form identity-card"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave(user.id, {
          funciones: roles,
          estado: f.get("estado"),
          motivo: f.get("motivo"),
        });
      }}
    >
      <h3>
        {user.nombre} · #{user.id}
      </h3>
      <p>{user.correo}</p>
      <Functions value={roles} setValue={setRoles} />
      <label>
        {uiText("Estado")}
        <select name="estado" defaultValue={user.estado}>
          <option value="activo">{uiText("Activo")}</option>
          <option value="inactivo">{uiText("Inactivo")}</option>
        </select>
      </label>
      <label>
        {uiText("Motivo")}
        <input name="motivo" required minLength={10} maxLength={4000} />
      </label>
      <label className="check-row">
        <input type="checkbox" required />
        {uiText("Revis\xE9 las funciones y confirmo el cambio.")}
      </label>
      <button disabled={busy || !roles.length}>
        {uiText("Guardar autorizaci\xF3n")}
      </button>
    </form>
  );
}
export default function Plataforma() {
  const { session, refresh: refreshSession } = useSession(),
    op = useOperation(),
    [users, setUsers] = useState(null),
    [policies, setPolicies] = useState(null),
    [events, setEvents] = useState(null),
    [page, setPage] = useState(1),
    [roles, setRoles] = useState(["moderador"]),
    [revision, refresh] = useState(0),
    [error, setError] = useState("");
  const allowed =
    session.permisos.includes("roles_globales.gestionar") && !session.empresa;
  useEffect(() => {
    if (!allowed) return;
    const c = new AbortController();
    setError("");
    Promise.all([
      api("/administracion/cuentas", {
        signal: c.signal,
      }),
      api("/administracion/politicas", {
        signal: c.signal,
      }),
      api("/administracion/auditoria?pagina=" + page, {
        signal: c.signal,
      }),
    ])
      .then(([a, b, d]) => {
        setUsers(a.usuarios);
        setPolicies(b.politicas);
        setEvents(d);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [allowed, page, revision]);
  async function run(path, body, method) {
    if (await op.run(path, body, method)) {
      refresh((v) => v + 1);
      await refreshSession();
    }
  }
  if (!allowed)
    return (
      <section className="section">
        <h1>{uiText("Plataforma")}</h1>
        <p>{uiText("Tu funci\xF3n no permite esta administraci\xF3n.")}</p>
      </section>
    );
  return (
    <section className="section platform-admin-page identity-page--wide">
      <h1>{uiText("Administraci\xF3n de plataforma")}</h1>
      <p>
        {uiText(
          "Las cuentas globales no pertenecen a empresas ni pueden negociar por ellas. Debe permanecer una administraci\xF3n activa.",
        )}
      </p>
      <OperationStatus operation={op} />
      {error && <p role="alert">{uiText(error)}</p>}
      <details className="identity-card">
        <summary>{uiText("Crear cuenta global")}</summary>
        <form
          className="identity-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            const result = await op.run("/administracion/cuentas", {
              nombre: f.get("nombre"),
              correo: f.get("correo"),
              password: f.get("password"),
              funciones: roles,
              motivo: f.get("motivo"),
            });
            if (result) {
              form.reset();
              refresh((v) => v + 1);
            }
          }}
        >
          <label>
            {uiText("Nombre")}
            <input name="nombre" required maxLength={120} />
          </label>
          <label>
            {uiText("Correo")}
            <input name="correo" type="email" required maxLength={254} />
          </label>
          <label>
            {uiText("Contrase\xF1a inicial")}
            <input
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={72}
              autoComplete="new-password"
            />
          </label>
          <Functions value={roles} setValue={setRoles} />
          <label>
            {uiText("Motivo")}
            <textarea name="motivo" required minLength={10} maxLength={4000} />
          </label>
          <label className="check-row">
            <input type="checkbox" required />
            {uiText("Verifiqu\xE9 a qui\xE9n se concede este acceso.")}
          </label>
          <button disabled={op.busy || !roles.length}>
            {uiText("Crear cuenta sin enviar correo")}
          </button>
          <p>
            {uiText(
              "No se env\xEDa correo ni se convierte una cuenta empresarial en global.",
            )}
          </p>
        </form>
      </details>
      <h2>{uiText("Cuentas globales")}</h2>
      {!users ? (
        <p role="status">{uiText("Cargando\u2026")}</p>
      ) : (
        users.map((u) => (
          <Account
            key={u.id + u.estado + u.funciones.join(",")}
            user={u}
            busy={op.busy}
            onSave={(id, body) =>
              run("/administracion/cuentas/" + id, body, "PUT")
            }
          />
        ))
      )}
      <details className="identity-card">
        <summary>
          {uiText("Crear una nueva versi\xF3n de t\xE9rminos o privacidad")}
        </summary>
        <p>
          {uiText(
            "El documento seguir\xE1 identificado como borrador hasta su revisi\xF3n definitiva. La versi\xF3n anterior se conserva; formularios de registro abiertos deber\xE1n revisar la nueva versi\xF3n.",
          )}
        </p>
        <form
          className="identity-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            if (
              await op.run("/administracion/politicas", {
                tipo: f.get("tipo"),
                version: f.get("version"),
                contenido: f.get("contenido"),
                motivo: f.get("motivo"),
              })
            ) {
              form.reset();
              refresh((v) => v + 1);
            }
          }}
        >
          <label>
            {uiText("Tipo")}
            <select name="tipo">
              <option value="terminos">{uiText("T\xE9rminos")}</option>
              <option value="privacidad">{uiText("Privacidad")}</option>
            </select>
          </label>
          <label>
            {uiText("Versi\xF3n nueva")}
            <input name="version" required maxLength={40} />
          </label>
          <label>
            {uiText("Contenido del borrador")}
            <textarea
              name="contenido"
              required
              minLength={20}
              maxLength={12000}
            />
          </label>
          <label>
            {uiText("Motivo")}
            <textarea name="motivo" required minLength={10} maxLength={4000} />
          </label>
          <label className="check-row">
            <input type="checkbox" required />
            {uiText(
              "Revis\xE9 el borrador que se mostrar\xE1 en el registro. Todav\xEDa no es una versi\xF3n definitiva.",
            )}
          </label>
          <button disabled={op.busy}>
            {uiText("Guardar nueva versi\xF3n en borrador")}
          </button>
        </form>
        {policies?.map((p) => (
          <p key={p.id}>
            {p.tipo} · {p.version} · {p.estado} ·{" "}
            {p.vigente ? uiText("vigente") : uiText("hist\xF3rica")}
          </p>
        ))}
      </details>
      <h2>{uiText("Historial de cambios")}</h2>
      <p>
        {uiText(
          "Revis\xE1 qui\xE9n realiz\xF3 cada cambio y su motivo. El contenido de las conversaciones y los datos de acceso permanecen privados.",
        )}
      </p>
      {events?.eventos.map((a) => (
        <article className="identity-card" key={a.id}>
          <h3>{a.accion.replaceAll("_", " ").replaceAll(".", " · ")}</h3>
          <p>
            {new Date(a.fecha).toLocaleString(dateLocale())}
            {" " + uiText("\xB7 Actor #")}
            {a.actor_id} · {a.recurso_tipo} #{a.recurso_id}
          </p>
          <p>{a.motivo}</p>
        </article>
      ))}
      {events && (
        <div className="material-actions">
          <button disabled={page === 1} onClick={() => setPage((v) => v - 1)}>
            {uiText("Anterior")}
          </button>
          <span>
            {uiText("P\xE1gina") + " "}
            {page}
            {" " + uiText("de") + " "}
            {events.paginas}
          </span>
          <button
            disabled={page >= events.paginas}
            onClick={() => setPage((v) => v + 1)}
          >
            {uiText("Siguiente")}
          </button>
        </div>
      )}
    </section>
  );
}
