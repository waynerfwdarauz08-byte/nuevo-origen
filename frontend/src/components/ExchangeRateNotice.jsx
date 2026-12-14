import { useState } from "react";
import { api } from "../services/identity";
import { uiText } from "../services/i18n.js";

export default function ExchangeRateNotice({ amountUsd = null, unit = "USD" }) {
  const [rate, setRate] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function consult() { setBusy(true); setError(""); setRate(null); try { setRate(await api("/tipo-cambio/usd")); } catch (e) { setError(e.status && e.message ? e.message : uiText("No pudimos consultar Hacienda en este momento.")); } finally { setBusy(false); } }
  const total = rate && Number.isFinite(Number(amountUsd)) ? (Number(amountUsd) * Number(rate.venta.crc_por_usd)).toLocaleString("es-CR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : null;
  return <aside className="exchange-notice" aria-label={uiText("Tipo de cambio de referencia")}>
    <h3>{uiText("Venta en dólares")}</h3>
    <p>{uiText("Consultá la cotización oficial de Hacienda antes de acordar el equivalente en colones.")}</p>
    <button type="button" className="button secondary" disabled={busy} onClick={consult}>{busy ? uiText("Consultando…") : uiText("Consultar tipo de cambio")}</button>
    {error && <p role="alert">{error}</p>}
    {rate && <div role="status"><p>{uiText("Compra")}: ₡{rate.compra.crc_por_usd} {uiText("por USD")} · {uiText("fecha")} {rate.compra.fecha}</p><p>{uiText("Venta")}: ₡{rate.venta.crc_por_usd} {uiText("por USD")} · {uiText("fecha")} {rate.venta.fecha}</p>{total && <p className="exchange-total"><strong>{uiText("Equivalente estimado")}: ₡{total}</strong> ({amountUsd} {unit})</p>}<small>{rate.aviso}</small></div>}
  </aside>;
}
