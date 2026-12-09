import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { uiText } from "../services/i18n";

export default function CompanyLocationPicker({ point, onChange }) {
  const element = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    if (!element.current) return;
    const map = L.map(element.current, { scrollWheelZoom: false }).setView([9.75, -84.2], 7);
    mapRef.current = map;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 17,
    }).addTo(map);
    map.on("click", ({ latlng }) => onChangeRef.current({ latitud: Number(latlng.lat.toFixed(6)), longitud: Number(latlng.lng.toFixed(6)) }));
    return () => { mapRef.current = null; map.remove(); };
  }, []);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (markerRef.current) { map.removeLayer(markerRef.current); markerRef.current = null; }
    if (point && Number.isFinite(point.latitud) && Number.isFinite(point.longitud)) {
      markerRef.current = L.circleMarker([point.latitud, point.longitud], { radius: 9, color: "#253d2a", fillColor: "#d97848", fillOpacity: 1, weight: 3 }).addTo(map);
      map.panTo([point.latitud, point.longitud]);
    }
  }, [point]);
  return <div className="company-location-picker">
    <p id="company-location-help">{uiText("Marcá la ubicación en el mapa. Esta coordenada y la dirección escrita serán privadas. El mapa público mostrará solo la provincia.")}</p>
    <p className="presentation-note">{uiText("Comprobá que el punto elegido corresponda a la provincia indicada; el sistema no verifica ese límite automáticamente.")}</p>
    <div ref={element} className="company-location-map" aria-label={uiText("Mapa para seleccionar la ubicación privada de la empresa")} aria-describedby="company-location-help" />
    <div className="company-location-coordinates">
      <label>{uiText("Latitud")}
        <input type="number" step="0.000001" min="8" max="11.5" value={point?.latitud ?? ""} onChange={(event) => onChange({ latitud: event.target.value === "" ? "" : Number(event.target.value), longitud: point?.longitud ?? "" })} required />
      </label>
      <label>{uiText("Longitud")}
        <input type="number" step="0.000001" min="-86" max="-82" value={point?.longitud ?? ""} onChange={(event) => onChange({ latitud: point?.latitud ?? "", longitud: event.target.value === "" ? "" : Number(event.target.value) })} required />
      </label>
    </div>
    <p className="presentation-note" role="status">{point && point.latitud !== "" && point.longitud !== "" ? uiText("Punto seleccionado: {p1}, {p2}", { p1: point.latitud, p2: point.longitud }) : uiText("Todavía no seleccionaste un punto.")}</p>
  </div>;
}
