import { useState } from "react";
import { api } from "../services/identity";

export default function ExchangeRateNotice() {
  const [rate, setRate] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function consult() {
    setBusy(true);
    setError("");
    try {
      setRate(await api("/tipo-cambio/usd"));
    } catch (e) {
      setError(e.status ? e.message : "No pudimos consultar Hacienda en este momento.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <aside className="exchange-notice" aria-label="Tipo de cambio de referencia">
      <h3>Venta en dólares</h3>
      <p>Consultá compra y venta oficiales del BCCR antes de acordar el equivalente en colones.</p>
      <button type="button" className="button secondary" disabled={busy} onClick={consult}>
        {busy ? "Consultando…" : "Consultar tipo de cambio"}
      </button>
      {error && <p role="alert">{error}</p>}
      {rate && <div role="status">
        <p>Compra: ₡{rate.compra.crc_por_usd} por USD · fecha {rate.compra.fecha}</p>
        <p>Venta: ₡{rate.venta.crc_por_usd} por USD · fecha {rate.venta.fecha}</p>
        <small>{rate.aviso}</small>
      </div>}
    </aside>
  );
}
