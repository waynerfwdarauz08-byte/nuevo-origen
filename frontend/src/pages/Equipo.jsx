import { dateLocale } from "../services/i18n.js";
import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../components/SessionProvider";
import { api } from "../services/identity";
export const functions = {
  administrador_empresa: "Administración empresarial",
  gestor_materiales: "Gestión de materiales",
  gestor_acuerdos: "Gestión de acuerdos",
  analista_impacto: "Análisis de impacto",
};
function Functions({ selected, setSelected, disabled = false }) {
  return (
    <fieldset disabled={disabled}>
      <legend>{uiText("Funciones combinables")}</legend>
      {Object.entries(functions).map(([code, label]) => (
        <label className="check-label" key={code}>
          <input
            type="checkbox"
            checked={selected.includes(code)}
            onChange={(e) =>
              setSelected(
                e.target.checked
                  ? [...selected, code]
                  : selected.filter((c) => c !== code),
              )
            }
          />
          <span>{uiText(label)}</span>
        </label>
      ))}
    </fieldset>
  );
}
function Member({ member, run, busy }) {
  const [selected, setSelected] = useState(member.funciones),
    [reason, setReason] = useState(""),
    [confirm, setConfirm] = useState(false);
  useEffect(() => {
    setSelected(member.funciones);
    setConfirm(false);
  }, [member]);
  return (
    <article className="team-card">
      <h3>{member.nombre}</h3>
      <p>
        {member.correo} · {member.estado}
      </p>
      <form
        className="identity-form"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            `/equipo/miembros/${member.id}/funciones`,
            {
              funciones: selected,
              motivo: reason,
            },
            "PATCH",
          );
        }}
      >
        <Functions
          selected={selected}
          setSelected={setSelected}
          disabled={busy || member.estado !== "activo"}
        />
        {member.estado === "activo" && (
          <>
            <label>
              {uiText("Motivo del cambio")}
              <input
                required
                minLength={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <button className="button" disabled={busy}>
              {uiText("Guardar funciones")}
            </button>
            <button
              className="button button--outline"
              type="button"
              disabled={busy}
              onClick={() => setConfirm(!confirm)}
            >
              {uiText("Desactivar integrante\u2026")}
            </button>
            {confirm && (
              <div className="draft-notice">
                <p>
                  {uiText(
                    "Se revocar\xE1n todas sus sesiones e invitaciones pendientes. La empresa y sus datos se conservar\xE1n.",
                  )}
                </p>
                <button
                  className="button"
                  type="button"
                  disabled={busy || reason.trim().length < 3}
                  onClick={() =>
                    run(`/equipo/miembros/${member.id}/desactivar`, {
                      motivo: reason,
                    })
                  }
                >
                  {uiText("Confirmar desactivaci\xF3n")}
                </button>
                <button type="button" onClick={() => setConfirm(false)}>
                  {uiText("Cancelar")}
                </button>
              </div>
            )}
          </>
        )}
        {member.estado === "inactivo" && (
          <>
            <label>
              {uiText("Motivo de reactivaci\xF3n")}
              <input
                required
                minLength={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={busy || reason.trim().length < 3}
              onClick={() =>
                run(`/equipo/miembros/${member.id}/reactivar`, {
                  motivo: reason,
                })
              }
            >
              {uiText("Reactivar con sus funciones anteriores")}
            </button>
            <p>
              {uiText(
                "Debe iniciar sesi\xF3n nuevamente. Las sesiones e invitaciones revocadas no se recuperan.",
              )}
            </p>
          </>
        )}
      </form>
    </article>
  );
}
function Revoke({ invite, run, busy }) {
  const [reason, setReason] = useState("");
  return (
    <article className="team-card">
      <h3>{invite.correo}</h3>
      <p>{invite.funciones.map((c) => functions[c]).join(", ")}</p>
      <p>
        {invite.estado}
        {" " + uiText("\xB7 Vence:")}{" "}
        {new Date(invite.vence_en).toLocaleString(dateLocale())}
      </p>
      <p>{uiText("No se envi\xF3 correo.")}</p>
      {["pendiente", "vencida"].includes(invite.estado) && (
        <form
          className="identity-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(`/equipo/invitaciones/${invite.id}/revocar`, {
              motivo: reason,
            });
          }}
        >
          <label>
            {uiText("Motivo de revocaci\xF3n")}
            <input
              required
              minLength={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button className="button button--outline" disabled={busy}>
            {uiText("Revocar invitaci\xF3n")}
          </button>
        </form>
      )}
    </article>
  );
}
export default function Equipo() {
  const { session, refresh } = useSession();
  const allowed =
    session.roles.includes("administrador_empresa") &&
    session.permisos.includes("equipo.gestionar");
  const [tab, setTab] = useState("miembros"),
    [page, setPage] = useState(1),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [attempt, retry] = useState(0),
    [selected, setSelected] = useState(["gestor_materiales"]),
    [delivery, setDelivery] = useState(null);
  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    setData(null);
    setError("");
    api(
      tab === "miembros"
        ? `/equipo?pagina=${page}`
        : `/equipo/${tab}?pagina=${page}`,
      {
        signal: controller.signal,
      },
    )
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos cargar el equipo.");
      });
    return () => controller.abort();
  }, [tab, page, attempt, allowed]);
  async function run(path, body, method = "POST") {
    setBusy(true);
    setError("");
    setNotice("");
    setDelivery(null);
    try {
      const result = await api(path, {
        method,
        body,
      });
      if (result.entrega) setDelivery(result.entrega);
      setNotice(result.entrega?.correo_enviado ? "" : "Cambio guardado.");
      retry((v) => v + 1);
      await refresh();
    } catch (e) {
      setError(e.status ? e.message : "No pudimos guardar el cambio.");
      if (e.status === 403) await refresh();
    } finally {
      setBusy(false);
    }
  }
  const rows = Array.isArray(data?.miembros)
    ? data.miembros
    : Array.isArray(data?.invitaciones)
      ? data.invitaciones
      : Array.isArray(data?.eventos)
        ? data.eventos
        : [];
  const totalPages = Math.max(1, Number(data?.paginas) || 1);
  return (
    <section className="section identity-page identity-page--wide">
      <h1>
        {uiText("Equipo de") + " "}
        {session.empresa?.nombre}
      </h1>
      <p>
        <Link to="/mi-espacio">{uiText("Volver a mi espacio")}</Link>
      </p>
      {!allowed ? (
        <p role="alert">
          {uiText(
            "Tu sesi\xF3n no tiene autorizaci\xF3n para gestionar el equipo.",
          )}
        </p>
      ) : (
        <>
          <nav
            className="team-actions"
            aria-label={uiText("Gesti\xF3n del equipo")}
          >
            {[
              ["miembros", "Integrantes"],
              ["invitaciones", "Invitaciones"],
              ["auditoria", "Auditoría"],
            ].map(([key, label]) => (
              <button
                className="button button--outline"
                key={key}
                aria-pressed={tab === key}
                onClick={() => {
                  setTab(key);
                  setPage(1);
                  setError("");
                }}
              >
                {uiText(label)}
              </button>
            ))}
            <button
              className="button button--outline"
              onClick={() => {
                retry((v) => v + 1);
                refresh();
              }}
            >
              {uiText("Actualizar")}
            </button>
          </nav>
          {error && (
            <p role="alert" className="form-error">
              {uiText(error)}
            </p>
          )}
          {notice && <p role="status">{uiText(notice)}</p>}
          {delivery && (
            <div className="draft-notice identity-form">
              <strong>
                {uiText(
                  delivery.correo_enviado
                    ? "Invitación enviada."
                    : "No se envió correo.",
                )}
              </strong>
              <p>{uiText(delivery.aviso)}</p>
              {delivery.enlace && (
                <>
                  <label>
                    {uiText("Enlace privado de un solo uso")}
                    <input
                      readOnly
                      value={delivery.enlace}
                      onFocus={(e) => e.target.select()}
                    />
                  </label>
                  <button onClick={() => setDelivery(null)}>
                    {uiText("Ocultar enlace")}
                  </button>
                </>
              )}
            </div>
          )}
          {tab === "invitaciones" && (
            <form
              className="identity-form"
              onSubmit={(e) => {
                e.preventDefault();
                run("/equipo/invitaciones", {
                  correo: new FormData(e.currentTarget).get("correo"),
                  funciones: selected,
                });
              }}
            >
              <h2>{uiText("Invitar integrante")}</h2>
              <p>
                {uiText(
                  "La persona recibirá un correo con un enlace privado de un solo uso, válido durante una hora. En desarrollo local se muestra el enlace para compartirlo manualmente.",
                )}
              </p>
              <label>
                {uiText("Correo de la persona")}
                <input type="email" name="correo" required maxLength={254} />
              </label>
              <Functions
                selected={selected}
                setSelected={setSelected}
                disabled={busy}
              />
              <button className="button" disabled={busy || !selected.length}>
                {uiText("Enviar invitación")}
              </button>
            </form>
          )}
          {!data ? (
            <p role="status">{uiText("Cargando\u2026")}</p>
          ) : (
            <>
              <h2>
                {tab === "miembros"
                  ? uiText("Integrantes")
                  : tab === "invitaciones"
                    ? uiText("Invitaciones registradas")
                    : uiText("Cambios registrados")}
              </h2>
              <div className="team-grid">
                {rows.filter(Boolean).map(
                  (row, index) =>
                    tab === "miembros" ? (
                      <Member key={row.id} member={row} run={run} busy={busy} />
                    ) : tab === "invitaciones" ? (
                      <Revoke key={row.id} invite={row} run={run} busy={busy} />
                    ) : (
                      <article key={row.id ?? index} className="team-card team-audit-card">
                        <h3>
                          {String(row.accion || uiText("Cambio registrado"))
                            .replaceAll("_", " ")
                            .replaceAll(".", " · ")}
                        </h3>
                        <p>
                          {row.fecha && Number.isFinite(Date.parse(row.fecha))
                            ? new Date(row.fecha).toLocaleString(dateLocale())
                            : uiText("Fecha no disponible")}
                          {row.actor_id ? ` · ${uiText("Realizado por integrante")}` : ""}
                        </p>
                        {row.motivo && <p>{row.motivo}</p>}
                        {row.recurso_tipo && (
                          <p className="team-audit-resource">
                            {uiText("Elemento relacionado:") + " "}
                            {String(row.recurso_tipo).replaceAll("_", " ")}
                          </p>
                        )}
                      </article>
                    ),
                )}
              </div>
              {!rows.length && <p>{uiText("No hay registros.")}</p>}
              {totalPages > 1 && (
                <div className="team-actions">
                  <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                    {uiText("Anterior")}
                  </button>
                  <span>
                    {uiText("P\xE1gina") + " "}
                    {page}
                    {" " + uiText("de") + " "}
                    {totalPages}
                  </span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    {uiText("Siguiente")}
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
