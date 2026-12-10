import { uiText } from "../services/i18n.js";
import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import logo from "../assets/brand/nuevo-origen-logo.webp";
import { useSession } from "./SessionProvider";
import Notifications from "./Notifications";
import Accessibility from "./Accessibility";
import ReadingProvider from "./ReadingProvider";
import ReadingShortcuts, { ReadingButton } from "./ReadingShortcuts";
import RouteContent from "./RouteContent.jsx";
import "../styles/utilities.css";
export default function LayoutPublico() {
  return (
    <ReadingProvider>
      <PublicLayoutContent />
    </ReadingProvider>
  );
}
function PublicLayoutContent() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const dialog = useRef(null);
  const location = useLocation();
  const { session, logout } = useSession();
  const [logoutError, setLogoutError] = useState("");
  const [closing, setClosing] = useState(false);
  const returnPath = encodeURIComponent(
    location.pathname + location.search + location.hash,
  );
  async function signOut() {
    setClosing(true);
    setLogoutError("");
    try {
      await logout();
    } catch {
      setLogoutError("No pudimos cerrar la sesión. Volvé a intentarlo.");
    } finally {
      setClosing(false);
    }
  }
  const accessActions = session ? (
    <>
      <Link className="button" to="/mi-espacio">
        {uiText("Mi espacio")}
      </Link>
      <button className="text-button" disabled={closing} onClick={signOut}>
        {closing ? uiText("Cerrando\u2026") : uiText("Cerrar sesi\xF3n")}
      </button>
    </>
  ) : (
    <>
      <Link className="text-button" to={"/acceso?volver=" + returnPath}>
        {uiText("Iniciar sesi\xF3n")}
      </Link>
      <Link className="button" to={"/registro?volver=" + returnPath}>
        {uiText("Registrar mi empresa")}
      </Link>
    </>
  );
  useEffect(() => {
    setMenuOpen(false);
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [location]);
  useEffect(() => {
    if (notice && !dialog.current.open) dialog.current.showModal();
  }, [notice]);
  function pending(
    message = "Esta función estará disponible próximamente. Por ahora podés conocer la propuesta de Nuevo Origen.",
  ) {
    setMenuOpen(false);
    setNotice(message);
  }
  const navigation = (
    <>
      <Link to="/catalogo">{uiText("Materiales")}</Link>
      <Link to="/#como-funciona">{uiText("C\xF3mo funciona")}</Link>
      <Link to="/#sobre-nuevo-origen">{uiText("Sobre Nuevo Origen")}</Link>
    </>
  );
  return (
    <>
      <a className="skip" href="#contenido">
        {uiText("Saltar al contenido")}
      </a>
      <a className="skip" href="#listen-current-page">
        {uiText("Saltar a lectura en voz alta")}
      </a>

      <header className="site-header">
        <div className="site-header__inner">
          <Link
            className="site-logo"
            to="/"
            aria-label={uiText("Nuevo Origen, inicio")}
          >
            <img src={logo} width="1802" height="409" alt={"Nuevo Origen"} />
          </Link>
          <nav
            className="desktop-nav"
            aria-label={uiText("Navegaci\xF3n principal")}
          >
            {navigation}
          </nav>
          <div className="desktop-actions">{accessActions}</div>
          <div className="header-utilities">
            <Notifications />
            <ReadingButton />
            <Accessibility />
          </div>
          <button
            className="menu-toggle"
            aria-label={
              menuOpen ? uiText("Cerrar men\xFA") : uiText("Abrir men\xFA")
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {menuOpen ? (
                <path d="m6 6 12 12M18 6 6 18" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
        <nav
          id="mobile-navigation"
          className="mobile-nav"
          aria-label={uiText("Navegaci\xF3n m\xF3vil")}
          hidden={!menuOpen}
          onKeyDown={(event) => {
            if (event.key === "Escape") setMenuOpen(false);
          }}
        >
          {navigation}
          {accessActions}
        </nav>
        {logoutError && (
          <p className="page-width" role="alert">
            {uiText(logoutError)}
          </p>
        )}
      </header>
      <main className="site-main" id="contenido" tabIndex="-1">
        <ReadingShortcuts />
        <RouteContent>
          <Outlet
            context={{
              pending,
            }}
          />
        </RouteContent>
      </main>
      <footer className="site-footer">
        <div className="page-width">
          <div className="site-footer__top">
            <div className="site-footer__about">
              <Link
                className="site-logo"
                to="/"
                aria-label={uiText("Nuevo Origen, inicio")}
              >
                <img
                  src={logo}
                  width="1802"
                  height="409"
                  alt={"Nuevo Origen"}
                />
              </Link>
              <p>
                {uiText(
                  "Plataforma empresarial para conectar materiales aprovechables entre empresas y pymes mediante acuerdos trazables.",
                )}
              </p>
            </div>
            <nav aria-label={uiText("Enlaces del pie de p\xE1gina")}>
              <Link to="/catalogo">{uiText("Materiales")}</Link>
              <Link to="/#como-funciona">{uiText("C\xF3mo funciona")}</Link>
              <Link to="/politicas/privacidad">{uiText("Privacidad")}</Link>
              <Link to="/politicas/terminos">
                {uiText("T\xE9rminos y uso de IA")}
              </Link>
              <Link to="/centro-legal">{uiText("Centro legal")}</Link>
              <Link to="/politicas/cookies">{uiText("Cookies")}</Link>
              <Link to="/politicas/uso-aceptable">{uiText("Uso aceptable")}</Link>
            </nav>
          </div>
          <div className="site-footer__bottom">
            <span>
              {uiText(
                "Nuevo Origen \xB7 Nuevas oportunidades para tus materiales.",
              )}
            </span>
            <span>
              {uiText(
                "Los pagos y el transporte se coordinan directamente entre las empresas.",
              )}
            </span>
            {session?.permisos.includes("plataforma.configurar") && (
              <Link to="/estado">{uiText("Estado del sistema")}</Link>
            )}
          </div>
        </div>
      </footer>
      <dialog
        className="availability-dialog"
        ref={dialog}
        onClose={() => setNotice("")}
        aria-labelledby="availability-title"
      >
        <h2 id="availability-title">
          {uiText("Todav\xEDa no est\xE1 disponible")}
        </h2>
        <p>{uiText(notice)}</p>
        <form method="dialog">
          <button className="button">{uiText("Entendido")}</button>
        </form>
      </dialog>
    </>
  );
}
