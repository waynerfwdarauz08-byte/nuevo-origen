import { uiText } from "../services/i18n.js";
import { Link } from "react-router-dom";
export const labels = {
  venta: "Venta",
  donacion: "Donación",
  intercambio: "Intercambio",
  puntual: "Puntual",
  recurrente: "Recurrente",
  retazo: "Retazo",
  sobrante: "Sobrante",
  usado_aprovechable: "Usado aprovechable",
  nuevo_sin_uso: "Nuevo sin uso",
};
export default function MaterialCard({ offer }) {
  return (
    <article className="sample-card real-material">
      <Link
        to={"/materiales/" + offer.id}
        aria-label={uiText("Ver {p0}", { p0: offer.titulo })}
      >
        {offer.fotos[0] ? (
          <img
            src={offer.fotos[0].url}
            alt={offer.titulo}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="material-no-photo">{uiText("Sin fotograf\xEDa")}</div>
        )}
      </Link>
      <div className="material-card-copy">
        <p className="material-card-kicker">
          {offer.categoria.nombre} · {uiText(labels[offer.modalidad])}
        </p>
        <h3>
          <Link to={"/materiales/" + offer.id}>{offer.titulo}</Link>
        </h3>
        <p className="material-card-facts">
          {offer.cantidad_disponible} {offer.unidad.codigo} ·{" "}
          {uiText(labels[offer.estado_material])}
        </p>
        <p className="material-card-location">{offer.ubicacion}</p>
        <p className="material-card-company">
          <Link to={"/empresas/" + offer.empresa.id}>
            {offer.empresa.nombre}
          </Link>
        </p>
        <p className="material-card-price">
          {offer.modalidad === "venta"
            ? uiText("{p0} {p1} / {p2}", {
                p0: offer.precio_unitario,
                p1: offer.moneda,
                p2: offer.unidad.codigo,
              })
            : uiText(labels[offer.modalidad])}
        </p>
        <Link className="button secondary material-card-action" to={"/materiales/" + offer.id}>
          {uiText("Ver material")}
        </Link>
      </div>
    </article>
  );
}
