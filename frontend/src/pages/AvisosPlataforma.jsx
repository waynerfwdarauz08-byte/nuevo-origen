import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../components/SessionProvider";
import { api } from "../services/identity.js";
import { uiText, dateLocale } from "../services/i18n.js";
import { useScrollLock } from "../services/scrollLock.js";
import "../styles/announcements.css";
const empty = () => ({
  titulo: "",
  mensaje: "",
  expires: "",
  id: null,
  version: null,
  clave_cliente: crypto.randomUUID(),
});
const localInput = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
const labels = {
  borrador: "Borrador",
  publicado: "Publicado",
  retirado: "Retirado",
  vencido: "Vencido",
};
export default function AvisosPlataforma() {
  const { session } = useSession();
  const allowed =
    !session.empresa &&
    session.roles.includes("administrador_plataforma") &&
    session.permisos.includes("plataforma.configurar");
  const [data, setData] = useState(null),
    [page, setPage] = useState(1),
    [refresh, setRefresh] = useState(0);
  const [draft, setDraft] = useState(empty),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null),
    [confirmed, setConfirmed] = useState(false),
    [modalError, setModalError] = useState("");
  const dialog = useRef(null),
    form = useRef(null);
  useScrollLock(Boolean(preview));
  useEffect(() => {
    if (!allowed) return;
    const c = new AbortController();
    setError("");
    api("/administracion/avisos?pagina=" + page, { signal: c.signal })
      .then((v) => {
        if (!c.signal.aborted) setData(v);
      })
      .catch((e) => {
        if (!c.signal.aborted)
          setError(
            e.status ? e.message : "No pudimos cargar los avisos generales.",
          );
      });
    return () => c.abort();
  }, [allowed, page, refresh]);
  useEffect(() => {
    if (preview && !dialog.current.open) dialog.current.showModal();
  }, [preview]);
  function content() {
    if (!form.current.reportValidity()) return null;
    const expires = draft.expires ? new Date(draft.expires) : null;
    if (
      expires &&
      (!Number.isFinite(expires.getTime()) || expires <= new Date())
    ) {
      setError("El vencimiento debe ser posterior a este momento.");
      return null;
    }
    return {
      titulo: draft.titulo.trim(),
      mensaje: draft.mensaje.trim(),
      vence_en: expires?.toISOString() || null,
    };
  }
  async function run(path, body, method, message, modal = false) {
    if (busy) return null;
    setBusy(true);
    setError("");
    setNotice("");
    setModalError("");
    try {
      const value = await api(path, { method, body });
      setNotice(message);
      setRefresh((v) => v + 1);
      window.dispatchEvent(new Event("notifications-changed"));
      return value;
    } catch (e) {
      (modal ? setModalError : setError)(
        e.status
          ? e.message
          : "No pudimos guardar. Revisá el estado antes de reintentar.",
      );
      return null;
    } finally {
      setBusy(false);
    }
  }
  function show(row, publish) {
    setModalError("");
    setConfirmed(false);
    setPreview({ row, publish });
  }
  if (!allowed)
    return (
      <section className="section">
        <h1>{uiText("Avisos de la plataforma")}</h1>
        <p role="alert">
          {uiText(
            "Solo la administración de plataforma puede gestionar estos avisos.",
          )}
        </p>
        <Link to="/mi-espacio">{uiText("Volver a mi espacio")}</Link>
      </section>
    );
  return (
    <section className="section identity-page identity-page--wide announcements-page platform-admin-page">
      <h1>{uiText("Avisos de la plataforma")}</h1>
      <p>
        {uiText(
          "Publicá novedades para todas las cuentas registradas. Se muestran en la campanita; no se envía correo ni se publican para visitantes.",
        )}
      </p>
      {error && (
        <div role="alert">
          <p>{uiText(error)}</p>
          <button onClick={() => setRefresh((v) => v + 1)}>
            {uiText("Reintentar")}
          </button>
        </div>
      )}
      {notice && (
        <p className="announcements-notice" role="status">
          {uiText(notice)}
        </p>
      )}
      <div className="announcements-layout">
        <section aria-labelledby="announcement-editor-title">
          <h2 id="announcement-editor-title">
            {uiText(draft.id ? "Editar borrador" : "Nuevo aviso")}
          </h2>
          <form
            ref={form}
            className="identity-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const value = content();
              if (!value) return;
              const saved = await run(
                "/administracion/avisos" + (draft.id ? "/" + draft.id : ""),
                {
                  ...value,
                  ...(draft.id
                    ? { version: draft.version }
                    : { clave_cliente: draft.clave_cliente }),
                },
                draft.id ? "PATCH" : "POST",
                "Borrador guardado. Todavía no se publicó.",
              );
              if (saved)
                setDraft((d) => ({
                  ...d,
                  id: saved.id,
                  version: saved.version,
                }));
            }}
          >
            <label>
              {uiText("Título del aviso")}
              <input
                required
                minLength={5}
                maxLength={160}
                value={draft.titulo}
                onChange={(e) => setDraft({ ...draft, titulo: e.target.value })}
              />
            </label>
            <label>
              {uiText("Mensaje del aviso")}
              <textarea
                required
                minLength={10}
                maxLength={4000}
                rows={7}
                value={draft.mensaje}
                onChange={(e) =>
                  setDraft({ ...draft, mensaje: e.target.value })
                }
              />
            </label>
            <label>
              {uiText("Vencimiento opcional")}
              <input
                type="datetime-local"
                value={draft.expires}
                onChange={(e) =>
                  setDraft({ ...draft, expires: e.target.value })
                }
                aria-describedby="announcement-date-hint"
              />
            </label>
            <p id="announcement-date-hint">
              {uiText(
                "La fecha usa la hora de tu dispositivo. Sin vencimiento, el aviso permanece hasta retirarlo. La publicación es inmediata al confirmar.",
              )}
            </p>
            <div className="utility-actions">
              <button className="button" disabled={busy}>
                {uiText(busy ? "Guardando…" : "Guardar borrador")}
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => {
                  const value = content();
                  if (value) show(value, false);
                }}
              >
                {uiText("Vista previa")}
              </button>
              {draft.id && (
                <button
                  type="button"
                  className="button secondary"
                  disabled={busy}
                  onClick={() => setDraft(empty())}
                >
                  {uiText("Crear otro aviso")}
                </button>
              )}
            </div>
          </form>
        </section>
        <section aria-labelledby="announcement-list-title">
          <h2 id="announcement-list-title">{uiText("Historial de avisos")}</h2>
          {!data && !error && <p role="status">{uiText("Cargando avisos…")}</p>}
          {data && !data.total && (
            <p>{uiText("Todavía no hay avisos generales.")}</p>
          )}
          {data?.avisos.map((row) => (
            <article className="announcement-card" key={row.id}>
              <p>{uiText(labels[row.estado])}</p>
              <h3>{row.titulo}</h3>
              <p className="announcement-message">{row.mensaje}</p>
              {row.publicada_en && (
                <p>
                  {uiText("Publicado:")}{" "}
                  <time dateTime={row.publicada_en}>
                    {new Date(row.publicada_en).toLocaleString(dateLocale())}
                  </time>
                </p>
              )}
              {row.vence_en && (
                <p>
                  {uiText("Disponible hasta:")}{" "}
                  <time dateTime={row.vence_en}>
                    {new Date(row.vence_en).toLocaleString(dateLocale())}
                  </time>
                </p>
              )}
              {row.estado === "borrador" && (
                <div className="utility-actions">
                  <button
                    disabled={busy}
                    onClick={() => {
                      setDraft({
                        ...empty(),
                        ...row,
                        expires: localInput(row.vence_en),
                      });
                      form.current.scrollIntoView({ block: "start" });
                      form.current
                        .querySelector("input")
                        .focus({ preventScroll: true });
                    }}
                  >
                    {uiText("Editar borrador")}
                  </button>
                  <button
                    className="button"
                    disabled={busy}
                    onClick={() => show(row, true)}
                  >
                    {uiText("Revisar y publicar")}
                  </button>
                </div>
              )}
              {["publicado", "vencido"].includes(row.estado) && (
                <form
                  className="identity-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const body = {
                      version: row.version,
                      motivo: new FormData(e.currentTarget).get("motivo"),
                    };
                    await run(
                      "/administracion/avisos/" + row.id + "/retirar",
                      body,
                      "POST",
                      "Aviso retirado de las campanitas.",
                    );
                  }}
                >
                  <label>
                    {uiText("Motivo del retiro")}
                    <input
                      name="motivo"
                      required
                      minLength={5}
                      maxLength={500}
                    />
                  </label>
                  <button disabled={busy}>{uiText("Retirar aviso")}</button>
                </form>
              )}
            </article>
          ))}
          {data?.paginas > 1 && (
            <div className="utility-actions">
              <button
                disabled={busy || page === 1}
                onClick={() => setPage((v) => v - 1)}
              >
                {uiText("Anterior")}
              </button>
              <span>
                {page} / {data.paginas}
              </span>
              <button
                disabled={busy || page >= data.paginas}
                onClick={() => setPage((v) => v + 1)}
              >
                {uiText("Siguiente")}
              </button>
            </div>
          )}
        </section>
      </div>
      <dialog
        ref={dialog}
        className="utility-dialog announcement-preview"
        aria-labelledby="announcement-preview-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => setPreview(null)}
      >
        <h2 id="announcement-preview-title">
          {uiText("Vista previa del aviso")}
        </h2>
        {preview && (
          <>
            <p>{uiText("Aviso de Nuevo Origen")}</p>
            <h3>{preview.row.titulo}</h3>
            <p className="announcement-message">{preview.row.mensaje}</p>
            {preview.row.vence_en && (
              <p>
                {uiText("Disponible hasta:")}{" "}
                {new Date(preview.row.vence_en).toLocaleString(dateLocale())}
              </p>
            )}
            {modalError && <p role="alert">{uiText(modalError)}</p>}
            {preview.publish ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!confirmed) return;
                  const row = await run(
                    "/administracion/avisos/" + preview.row.id + "/publicar",
                    { version: preview.row.version, confirmar: true },
                    "POST",
                    "Aviso publicado para todas las cuentas registradas.",
                    true,
                  );
                  if (row) {
                    if (draft.id === row.id) setDraft(empty());
                    dialog.current.close();
                  }
                }}
              >
                <label className="check-row">
                  <input
                    type="checkbox"
                    required
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                  {uiText(
                    "Confirmo publicar este aviso para todas las cuentas registradas.",
                  )}
                </label>
                <div className="utility-actions">
                  <button disabled={busy || !confirmed}>
                    {uiText(busy ? "Publicando…" : "Publicar para todos")}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => dialog.current.close()}
                  >
                    {uiText("Cancelar")}
                  </button>
                </div>
              </form>
            ) : (
              <button onClick={() => dialog.current.close()}>
                {uiText("Cerrar")}
              </button>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
