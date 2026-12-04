import { useEffect, useState } from "react";
import { api } from "../services/identity";
import { dateLocale, uiText } from "../services/i18n.js";
import { statusLabel } from "../services/presentation";

export default function RequestHistory({ id, initial, next }) {
  const [items, setItems] = useState(initial);
  const [cursor, setCursor] = useState(next);
  const [request, setRequest] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    setError("");
    api(
      `/solicitudes/${id}/historial?despues=${encodeURIComponent(request.cursor)}`,
      { signal: controller.signal },
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setItems((current) => [
          ...new Map(
            [...current, ...result.historial].map((item) => [
              String(item.id),
              item,
            ]),
          ).values(),
        ]);
        setCursor(result.siguiente);
        setRequest(null);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setError(e.status ? e.message : "No pudimos cargar el historial.");
        setRequest(null);
      });
    return () => controller.abort();
  }, [id, request]);
  return (
    <section className="request-history" aria-busy={!!request}>
      <h2>{uiText("Historial")}</h2>
      {items.map((item) => (
        <article className="team-card" key={item.id}>
          <p>
            {item.estado_anterior
              ? statusLabel(item.estado_anterior)
              : uiText("Inicio")}{" "}
            → {statusLabel(item.estado_nuevo)}
          </p>
          <p>{item.motivo}</p>
          <p className="presentation-note">
            {new Date(item.fecha).toLocaleString(dateLocale())}
            {" " + uiText("· Actor #")}
            {item.actor_id}
          </p>
        </article>
      ))}
      {error && <p role="alert">{uiText(error)}</p>}
      {cursor && (
        <button
          className="button secondary"
          disabled={!!request}
          onClick={() => setRequest({ cursor })}
        >
          {request ? uiText("Cargando…") : uiText("Cargar más")}
        </button>
      )}
    </section>
  );
}
