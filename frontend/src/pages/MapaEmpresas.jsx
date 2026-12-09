import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
import { uiText } from "../services/i18n";

const provinces = ["San José", "Alajuela", "Cartago", "Heredia", "Guanacaste", "Puntarenas", "Limón"];

function MapCanvas({ companies }) {
  const element = useRef(null);
  useEffect(() => {
    if (!element.current) return;
    const map = L.map(element.current, { scrollWheelZoom: false }).setView([9.75, -84.2], 7);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 12,
    }).addTo(map);
    const points = [];
    for (const company of companies) {
      const id = Number(company.id);
      const offset = Number.isFinite(id) ? ((id % 9) - 4) * 0.006 : 0;
      const point = [company.latitud + offset, company.longitud - offset];
      points.push(point);
      const popup = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = company.nombre;
      const description = document.createElement("p");
      description.textContent = `${company.provincia} · ubicación provincial aproximada`;
      popup.append(title, description);
      L.marker(point, { title: company.nombre, icon: L.divIcon({ className: "public-map-marker", html: "<span></span>", iconSize: [24, 24], iconAnchor: [12, 12] }) }).bindPopup(popup).addTo(map);
    }
    if (points.length) map.fitBounds(points, { padding: [32, 32], maxZoom: 9 });
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(element.current);
    return () => { resize.disconnect(); map.remove(); };
  }, [companies]);
  return <div className="public-map-canvas" ref={element} role="img" aria-label="Mapa aproximado de empresas en Costa Rica" />;
}

function CompanyAnalysis({ companies, missing }) {
  const counts = provinces.map((province) => ({ province, count: companies.filter((company) => company.provincia === province).length }));
  const peak = Math.max(...counts.map((item) => item.count), 0);
  const leaders = peak ? counts.filter((item) => item.count === peak).map((item) => item.province).join(", ") : uiText("Sin datos");
  return <section className="map-analysis" aria-labelledby="map-analysis-title">
    <div className="map-analysis-heading"><div><p className="map-eyebrow">{uiText("Panorama empresarial")}</p><h2 id="map-analysis-title">{uiText("Empresas registradas activas")}</h2></div><p>{uiText("Conteos reales por provincia declarada. Las ubicaciones del mapa son aproximadas.")}</p></div>
    <div className="map-stat-grid">
      <div className="map-stat"><span>{uiText("Total activas")}</span><strong>{companies.length + missing}</strong></div>
      <div className="map-stat"><span>{uiText("Con provincia reconocida")}</span><strong>{companies.length}</strong></div>
      <div className="map-stat"><span>{uiText("Provincia con más empresas")}</span><strong>{leaders}</strong><small>{peak} {uiText(peak === 1 ? "empresa" : "empresas")}</small></div>
      <div className="map-stat"><span>{uiText("Sin provincia reconocida")}</span><strong>{missing}</strong></div>
    </div>
    <div className="map-chart" role="group" aria-label={uiText("Distribución de empresas activas por provincia")}><h3>{uiText("Distribución por provincia")}</h3>
      {counts.map(({ province, count }) => <div className="map-chart-row" key={province}><span>{province}</span><div className="map-chart-track" aria-hidden="true"><i style={{ width: `${peak ? count / peak * 100 : 0}%` }} /></div><strong>{count}</strong></div>)}
    </div>
  </section>;
}

export default function MapaEmpresas() {
  const { session } = useSession();
  const adminView = !session?.empresa && session?.roles?.includes("administrador_plataforma") && session?.permisos?.includes("categorias.gestionar");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(""); setData(null);
    api(adminView ? "/administracion/mapa" : "/catalogo/mapa", { signal: controller.signal }).then(setData).catch((e) => {
      if (e.name !== "AbortError") setError(e.status ? e.message : "No pudimos cargar el mapa.");
    });
    return () => controller.abort();
  }, [attempt, adminView]);
  return <section className="section materials-page public-map-page">
    <p><Link to="/catalogo">{uiText("Volver al catálogo")}</Link></p>
    <h1>{uiText(adminView ? "Mapa y análisis de empresas" : "Empresas en el mapa")}</h1>
    <p>{uiText(adminView ? "Vista de administración de empresas activas registradas." : "Demostración académica con cuentas y datos ficticios.")} {uiText("Los puntos muestran solo la cabecera de la provincia declarada públicamente, nunca la dirección de una empresa.")}</p>
    {error && <div role="alert"><p>{error}</p><button className="button secondary" onClick={() => retry((v) => v + 1)}>{uiText("Reintentar")}</button></div>}
    {!data && !error && <p role="status">{uiText("Cargando mapa…")}</p>}
    {data && <>
      {adminView && <CompanyAnalysis companies={data.empresas} missing={data.sin_provincia_publica} />}
      <div className="map-content-grid"><div><h2>{uiText("Ubicación aproximada")}</h2><MapCanvas companies={data.empresas} /></div><div className="map-company-panel"><h2>{uiText(adminView ? "Todas las empresas activas" : "Empresas visibles")}</h2>
        {data.empresas.length ? <ul className="public-map-list">{data.empresas.map((company) => <li key={company.id}>{company.ruta ? <Link to={company.ruta}>{company.nombre}</Link> : <strong>{company.nombre}</strong>}<span>{company.provincia}{!company.ruta && " · sin oferta pública"}</span></li>)}</ul> : <p>No hay empresas con provincia pública reconocible en este ámbito.</p>}
        {adminView && data.empresas_sin_provincia?.length > 0 && <div className="map-without-province"><h3>{uiText("Sin provincia reconocible")}</h3><ul>{data.empresas_sin_provincia.map((company) => <li key={company.id}>{company.nombre}</li>)}</ul></div>}
        {data.sin_provincia_publica > 0 && <p className="presentation-note">{data.sin_provincia_publica} empresa(s) sin provincia reconocible no aparecen en el mapa.</p>}
      </div></div>
      <p className="presentation-note">{data.alcance}</p>
    </>}
  </section>;
}
