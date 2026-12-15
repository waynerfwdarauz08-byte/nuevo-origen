import { dateLocale } from "../services/i18n.js";
import { uiText } from "../services/i18n.js";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../services/identity";
import { useSession } from "./SessionProvider";
import { useScrollLock } from "../services/scrollLock";
import {
  notificationLabel,
  notificationTitle,
} from "../services/notifications.js";
export default function Notifications() {
  const { session } = useSession(),
    dialog = useRef(null),
    trigger = useRef(null);
  const location = useLocation();
  const [position, setPosition] = useState({
    left: 12,
    top: 72,
    maxHeight: 500,
  });
  function positionPanel() {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(460, window.innerWidth - 24);
    const top = Math.max(
      12,
      Math.min(rect.bottom + 12, window.innerHeight - 100),
    );
    setPosition({
      left: Math.max(
        12,
        Math.min(rect.right - width, window.innerWidth - width - 12),
      ),
      top,
      maxHeight: Math.max(80, window.innerHeight - top - 12),
    });
  }
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [page, setPage] = useState(1),
    [open, setOpen] = useState(false),
    [busy, setBusy] = useState(null),
    [refresh, setRefresh] = useState(0);
  useScrollLock(open);
  useEffect(() => {
    setData(null);
    setPage(1);
    setOpen(false);
    dialog.current?.hidePopover();
  }, [session?.usuario.id]);
  useEffect(() => {
    if (
      !session ||
      new URLSearchParams(location.search).get("notificaciones") !== "1"
    )
      return;
    positionPanel();
    dialog.current?.showPopover();
  }, [session?.usuario.id, location.key]);
  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", positionPanel);
    return () => {
      window.removeEventListener("resize", positionPanel);
    };
  }, [open]);
  useEffect(() => {
    if (!session) return;
    const c = new AbortController();
    let running = false;
    async function load() {
      if (running || document.hidden) return;
      running = true;
      try {
        const r = await api("/notificaciones?pagina=" + page, {
          signal: c.signal,
        });
        if (!c.signal.aborted) {
          if (page > r.paginas) {
            setPage(Math.max(1, r.paginas));
            return;
          }
          setData(r);
          setError("");
        }
      } catch (e) {
        if (!c.signal.aborted)
          setError(
            e.status ? e.message : "No pudimos cargar las notificaciones.",
          );
      } finally {
        running = false;
      }
    }
    load();
    const timer = setInterval(load, 15000);
    document.addEventListener("visibilitychange", load);
    window.addEventListener("notifications-changed", load);
    return () => {
      c.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("notifications-changed", load);
    };
  }, [session?.usuario.id, page, refresh]);
  async function read(id) {
    if (busy) return;
    setBusy(id);
    try {
      await api("/notificaciones/" + id + "/leida", {
        method: "POST",
        body: {},
      });
      setRefresh((v) => v + 1);
      window.dispatchEvent(new Event("notifications-changed"));
    } catch (e) {
      setError(e.status ? e.message : "No pudimos marcar la notificación.");
    } finally {
      setBusy(null);
    }
  }
  if (!session) return null;
  const count = data?.no_leidas || 0;
  const notices = Array.isArray(data?.avisos)
    ? data.avisos.filter(Boolean)
    : [];
  const close = () => {
    dialog.current.hidePopover();
    trigger.current?.focus();
  };
  return (
    <div className="header-notifications">
      <button
        ref={trigger}
        type="button"
        className="header-tool"
        aria-label={notificationLabel(count)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="notifications-popover"
        popoverTarget="notifications-popover"
        onClick={() => {
          positionPanel();
          setRefresh((v) => v + 1);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6" />
        </svg>
        {count > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      <div
        ref={dialog}
        id="notifications-popover"
        popover="auto"
        role="dialog"
        aria-modal="false"
        className="utility-dialog notifications-popover"
        style={{
          left: position.left,
          top: position.top,
          maxHeight: position.maxHeight,
        }}
        aria-labelledby="notifications-title"
        onToggle={() => {
          const visible = dialog.current.matches(":popover-open");
          setOpen(visible);
          if (visible) dialog.current.querySelector("button")?.focus();
        }}
      >
        <div className="utility-dialog__heading">
          <h2 id="notifications-title">{uiText("Notificaciones")}</h2>
          <button
            type="button"
            onClick={close}
            aria-label={uiText("Cerrar notificaciones")}
          >
            {uiText("Cerrar")}
          </button>
        </div>
        <p>
          {count
            ? uiText("{p0} sin leer", {
                p0: count,
              })
            : uiText("Est\xE1s al d\xEDa")}
          {uiText(". Se actualizan peri\xF3dicamente.")}
        </p>
        {error && (
          <div role="alert">
            <p>{uiText(error)}</p>
            <button onClick={() => setRefresh((v) => v + 1)}>
              {uiText("Reintentar")}
            </button>
          </div>
        )}
        {!data && !error && (
          <p role="status">{uiText("Cargando notificaciones\u2026")}</p>
        )}
        <ul className="notification-list">
          {notices.map((n, index) => (
            <li key={n.id ?? index} className={n.estado !== "leida" ? "is-unread" : ""}>
              <div className="notification-card-heading">
                <div>
                  <p className="notification-kind">
                    {n.aviso_plataforma
                      ? uiText("Aviso general")
                      : notificationTitle(n.tipo)}
                  </p>
                  <h3>{n.aviso_plataforma?.titulo || notificationTitle(n.tipo)}</h3>
                </div>
                <span className={"notification-state" + (n.estado === "leida" ? " is-read" : "") }>
                  {n.estado === "leida" ? uiText("Leída") : uiText("Nueva")}
                </span>
              </div>
              {n.aviso_plataforma && (
                <details className="notification-body">
                  <summary>{uiText("Leer aviso")}</summary>
                  <p className="notification-message">{n.aviso_plataforma.mensaje}</p>
                  {n.aviso_plataforma.vence_en && (
                    <p className="notification-expiry">
                      {uiText("Disponible hasta:")} {new Date(n.aviso_plataforma.vence_en).toLocaleString(dateLocale())}
                    </p>
                  )}
                </details>
              )}
              <time dateTime={n.creada_en || undefined}>
                {n.creada_en && Number.isFinite(Date.parse(n.creada_en))
                  ? new Date(n.creada_en).toLocaleString(dateLocale())
                  : uiText("Fecha no disponible")}
              </time>
              <div className="utility-actions">
                {!n.aviso_plataforma && (
                  <Link to={n.ruta} onClick={close}>
                    {uiText("Ver detalle")}
                  </Link>
                )}
                {n.estado !== "leida" && (
                  <button disabled={Boolean(busy)} onClick={() => read(n.id)}>
                    {busy === n.id ? uiText("Guardando\u2026") : uiText("Marcar como le\xEDda")}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        {data && !notices.length && (
          <p>{uiText("No ten\xE9s notificaciones todav\xEDa.")}</p>
        )}
        {data && data.paginas > 1 && (
          <div className="utility-actions">
            <button disabled={page === 1} onClick={() => setPage((v) => v - 1)}>
              {uiText("Anterior")}
            </button>
            <span>
              {uiText("P\xE1gina") + " "}
              {page}
              {" " + uiText("de") + " "}
              {data.paginas}
            </span>
            <button
              disabled={page >= data.paginas}
              onClick={() => setPage((v) => v + 1)}
            >
              {uiText("Siguiente")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
