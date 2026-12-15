import { uiText } from "../services/i18n.js";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useSession } from "./SessionProvider";
import PrivateNav from "./PrivateNav";
import RouteContent from "./RouteContent.jsx";
export default function PrivateLayout({ children }) {
  const { session } = useSession(),
    { pathname } = useLocation(),
    content = useRef(null),
    previous = useRef(pathname);
  const platformWorkspace =
    !session.empresa &&
    session.roles.some((role) =>
      ["administrador_plataforma", "moderador"].includes(role),
    );
  const [compact, setCompact] = useState(() => {
    try { return localStorage.getItem("nuevo-origen-menu-compacto") === "true"; }
    catch { return false; }
  });
  function toggleSidebar() {
    setCompact((value) => {
      const next = !value;
      try { localStorage.setItem("nuevo-origen-menu-compacto", String(next)); } catch { /* Preferencia opcional. */ }
      return next;
    });
  }
  useEffect(() => {
    if (previous.current !== pathname) {
      previous.current = pathname;
      content.current?.focus({
        preventScroll: true,
      });
      window.scrollTo({
        top: 0,
      });
    }
  }, [pathname]);
  return (
    <div className={"workspace" + (compact ? " workspace--compact" : "") + (platformWorkspace ? " workspace--platform" : "")}>
      <aside className="workspace-sidebar">
        <button type="button" className="workspace-collapse" onClick={toggleSidebar} aria-expanded={!compact} aria-controls="workspace-sidebar-sections" aria-label={uiText(compact ? "Expandir menú lateral" : "Contraer menú lateral")}>{compact ? "»" : "«"}<span>{uiText(compact ? "Expandir menú" : "Contraer menú")}</span></button>
        <div id="workspace-sidebar-sections" className={compact ? "workspace-sidebar-sections is-compact" : "workspace-sidebar-sections"}>
        <div className="workspace-identity">
          <span className="workspace-avatar" aria-hidden="true">
            {session.usuario.nombre.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>
              {session.empresa?.nombre || uiText("Gesti\xF3n de plataforma")}
            </strong>
            <span>{session.usuario.nombre}</span>
          </div>
        </div>
        <PrivateNav />
        </div>
      </aside>
      <div
        className="workspace-content"
        ref={content}
        tabIndex={-1}
        role="region"
        aria-label={uiText("Contenido de mi espacio")}
      >
        <RouteContent>{children}</RouteContent>
      </div>
    </div>
  );
}
