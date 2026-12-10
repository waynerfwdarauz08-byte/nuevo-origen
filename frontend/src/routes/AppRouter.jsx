import { lazy } from "react";
import { uiText } from "../services/i18n.js";
import { BrowserRouter, Routes, Route, Link, Navigate } from "react-router-dom";
import LayoutPublico from "../components/LayoutPublico.jsx";
const Inicio = lazy(() => import("../pages/Inicio.jsx"));
const Estado = lazy(() => import("../pages/Estado.jsx"));
import SessionProvider from "../components/SessionProvider.jsx";
import RequireSession from "./RequireSession.jsx";
const Acceso = lazy(() => import("../pages/Acceso.jsx"));
const Registro = lazy(() => import("../pages/Registro.jsx"));
const EspacioPrivado = lazy(() => import("../pages/EspacioPrivado.jsx"));
const PoliticaLocal = lazy(() => import("../pages/PoliticaLocal.jsx"));
const CentroLegal = lazy(() => import("../pages/CentroLegal.jsx"));
const Equipo = lazy(() => import("../pages/Equipo.jsx"));
const AceptarInvitacion = lazy(() => import("../pages/AceptarInvitacion.jsx"));
const Catalogo = lazy(() => import("../pages/Catalogo.jsx"));
const MapaEmpresas = lazy(() => import("../pages/MapaEmpresas.jsx"));
const MaterialDetalle = lazy(() => import("../pages/MaterialDetalle.jsx"));
const EmpresaPublica = lazy(() => import("../pages/EmpresaPublica.jsx"));
const MisMateriales = lazy(() => import("../pages/MisMateriales.jsx"));
const MaterialFormulario = lazy(
  () => import("../pages/MaterialFormulario.jsx"),
);
const AdministrarCatalogos = lazy(
  () => import("../pages/AdministrarCatalogos.jsx"),
);
const Solicitudes = lazy(() => import("../pages/Solicitudes.jsx"));
const CrearSolicitud = lazy(() =>
  import("../pages/Solicitudes.jsx").then((m) => ({
    default: m.CrearSolicitud,
  })),
);
const SolicitudDetalle = lazy(() =>
  import("../pages/Solicitudes.jsx").then((m) => ({
    default: m.SolicitudDetalle,
  })),
);
const AcuerdoDetalle = lazy(() => import("../pages/AcuerdoDetalle.jsx"));
const Indicadores = lazy(() => import("../pages/Indicadores.jsx"));
const Estadisticas = lazy(() => import("../pages/Estadisticas.jsx"));
const Incidencias = lazy(() => import("../pages/Incidencias.jsx"));
const Derechos = lazy(() => import("../pages/Derechos.jsx"));
const Recuperacion = lazy(() =>
  import("../pages/Derechos.jsx").then((m) => ({ default: m.Recuperacion })),
);
const Restablecer = lazy(() =>
  import("../pages/Derechos.jsx").then((m) => ({ default: m.Restablecer })),
);
const Plataforma = lazy(() => import("../pages/Plataforma.jsx"));
const Mensajeria = lazy(() => import("../pages/Mensajeria.jsx"));
const CentroIA = lazy(() => import("../pages/CentroIA.jsx"));
const Documentos = lazy(() => import("../pages/Documentos.jsx"));
const SupervisionIA = lazy(() => import("../pages/SupervisionIA.jsx"));
const Soporte = lazy(() => import("../pages/Soporte.jsx"));
const AvisosPlataforma = lazy(() => import("../pages/AvisosPlataforma.jsx"));
import { useLanguage } from "../services/i18n";
export default function AppRouter() {
  useLanguage();
  return (
    <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route element={<LayoutPublico />}>
            <Route index element={<Inicio />} />
            <Route path="estado" element={<Estado />} />
            <Route path="catalogo" element={<Catalogo />} />
            <Route path="mapa" element={<MapaEmpresas />} />
            <Route path="materiales/:id" element={<MaterialDetalle />} />
            <Route path="empresas/:id" element={<EmpresaPublica />} />
            <Route path="acceso" element={<Acceso />} />
            <Route path="recuperacion" element={<Recuperacion />} />
            <Route path="restablecer" element={<Restablecer />} />
            <Route path="registro" element={<Registro />} />
            <Route path="aceptar-invitacion" element={<AceptarInvitacion />} />
            <Route path="politicas/:tipo" element={<PoliticaLocal />} />
            <Route path="centro-legal" element={<CentroLegal />} />
            <Route element={<RequireSession />}>
              <Route path="mi-espacio/ia" element={<CentroIA />} />
              <Route path="mi-espacio/documentos" element={<Documentos />} />
              <Route
                path="mi-espacio/ia/supervision"
                element={<SupervisionIA />}
              />
              <Route path="mi-espacio/mensajes" element={<Mensajeria />} />
              <Route path="mi-espacio/mensajes/:id" element={<Mensajeria />} />
              <Route path="mi-espacio/incidencias" element={<Incidencias />} />
              <Route path="mi-espacio/derechos" element={<Derechos />} />
              <Route path="mi-espacio/plataforma" element={<Plataforma />} />
              <Route path="mi-espacio/solicitudes" element={<Solicitudes />} />
              <Route
                path="mi-espacio/solicitudes/nueva"
                element={<CrearSolicitud />}
              />
              <Route
                path="mi-espacio/solicitudes/:id"
                element={<SolicitudDetalle />}
              />
              <Route
                path="mi-espacio/acuerdos/:id"
                element={<AcuerdoDetalle />}
              />
              <Route path="mi-espacio/indicadores" element={<Indicadores />} />
              <Route path="mi-espacio/estadisticas" element={<Estadisticas />} />
              <Route path="mi-espacio/mapa" element={<MapaEmpresas />} />
              <Route
                path="mi-espacio/avisos"
                element={<Navigate to="/mi-espacio?notificaciones=1" replace />}
              />
              <Route path="mi-espacio/soporte" element={<Soporte />} />
              <Route
                path="mi-espacio/avisos-plataforma"
                element={<AvisosPlataforma />}
              />
              <Route path="mi-espacio" element={<EspacioPrivado />} />
              <Route path="mi-espacio/equipo" element={<Equipo />} />
              <Route
                path="mi-espacio/ofertas"
                element={<MisMateriales key="ofertas" kind="oferta" />}
              />
              <Route
                path="mi-espacio/ofertas/nueva"
                element={
                  <MaterialFormulario key="oferta-nueva" kind="oferta" />
                }
              />
              <Route
                path="mi-espacio/ofertas/:id"
                element={<MaterialFormulario kind="oferta" />}
              />
              <Route
                path="mi-espacio/necesidades"
                element={<MisMateriales key="necesidades" kind="necesidad" />}
              />
              <Route
                path="mi-espacio/necesidades/nueva"
                element={
                  <MaterialFormulario key="necesidad-nueva" kind="necesidad" />
                }
              />
              <Route
                path="mi-espacio/necesidades/:id"
                element={<MaterialFormulario kind="necesidad" />}
              />
              <Route
                path="mi-espacio/catalogos"
                element={<AdministrarCatalogos />}
              />
            </Route>
            <Route
              path="*"
              element={
                <section className="section">
                  <h1>{uiText("No encontramos esta p\xE1gina")}</h1>
                  <Link to="/">{uiText("Volver al inicio")}</Link>
                </section>
              }
            />
          </Route>
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  );
}
