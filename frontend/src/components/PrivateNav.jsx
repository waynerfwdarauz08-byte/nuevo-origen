import { uiText } from "../services/i18n.js";
import { NavLink } from "react-router-dom";
import { useState } from "react";
import { useSession } from "./SessionProvider";
export default function PrivateNav() {
  const [expanded, setExpanded] = useState(false);
  const { session } = useSession(),
    has = (p) => session.permisos.includes(p),
    company = Boolean(session.empresa);
  const links = [
    ["/mi-espacio", company ? "Mi perfil y empresa" : "Mi cuenta", true],
    ["/mi-espacio/mapa", "Mapa de empresas"],
    ...(company && has("materiales.leer")
      ? [
          ["/mi-espacio/ofertas", "Ofertas"],
          ["/mi-espacio/necesidades", "Necesidades"],
        ]
      : []),
    ...(has("acuerdos.gestionar")
      ? [
          ["/mi-espacio/solicitudes", "Solicitudes y acuerdos"],
          ["/mi-espacio/mensajes", "Mensajes"],
        ]
      : []),
    ...(has("indicadores.operativos") || has("reportes.exportar")
      ? [["/mi-espacio/estadisticas", "Estadísticas"], ["/mi-espacio/indicadores", "Indicadores"]]
      : []),
    ...(!company && session.roles.includes("administrador_plataforma") && has("plataforma.configurar")
      ? [["/mi-espacio/estadisticas", "Estadísticas"]] : []),
    ...(has("equipo.gestionar") ? [["/mi-espacio/equipo", "Equipo"]] : []),
    ...(has("categorias.gestionar")
      ? [["/mi-espacio/catalogos", "Catálogos"]]
      : []),
    ...(has("incidencias.supervisar") || has("incidencias.resolver_caso")
      ? [["/mi-espacio/incidencias", "Casos y moderación"]]
      : []),
    ...(has("roles_globales.gestionar")
      ? [["/mi-espacio/plataforma", "Plataforma"]]
      : []),
    ...(!company &&
    session.roles.includes("administrador_plataforma") &&
    has("plataforma.configurar")
      ? [["/mi-espacio/avisos-plataforma", "Avisos generales"]]
      : []),
    ...(company || has("plataforma.configurar")
      ? [["/mi-espacio/soporte", "Soporte"]]
      : []),
    ...(has("documentos.leer_autorizados") ||
    has("documentos.cargar_fichas") ||
    has("documentos.gestionar_acceso") ||
    has("plataforma.configurar") ||
    has("ag05.usar")
      ? [["/mi-espacio/documentos", "Documentos"]]
      : []),
    ...(has("ag01.usar")
      ? [["/mi-espacio/ia", "Conversar con Nori", true]]
      : []),
    ...(has("equipo.gestionar") || has("plataforma.configurar")
      ? [["/mi-espacio/ia/supervision", "Actividad de Nori"]]
      : []),
    ["/mi-espacio/derechos", "Privacidad y derechos"],
  ];
  return (
    <div className="workspace-navigation">
      <button
        type="button"
        className="workspace-sections-toggle"
        aria-expanded={expanded}
        aria-controls="workspace-sections"
        onClick={() => setExpanded((v) => !v)}
      >
        {uiText("Secciones de mi espacio")}{" "}
        <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <nav
        id="workspace-sections"
        className={"workspace-nav" + (expanded ? " is-open" : "")}
        aria-label={uiText("Mi espacio")}
      >
        {links.map(([to, label, end]) => (
          <NavLink
            key={to}
            to={to}
            end={Boolean(end)}
            onClick={() => setExpanded(false)}
            className={({ isActive }) => (isActive ? "active" : undefined)}
          >
            {uiText(label)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
