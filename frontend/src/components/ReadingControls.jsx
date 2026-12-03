import { uiText } from "../services/i18n";
import { useReading } from "./ReadingProvider";
export default function ReadingControls() {
  const {
    supported,
    local,
    voiceName,
    setVoiceName,
    rate,
    setRate,
    state,
    error,
    read,
    pause,
    stop,
  } = useReading();
  return (
    <section
      className="reading-controls"
      data-reading-controls
      aria-labelledby="reading-title"
    >
      <h3 id="reading-title">{uiText("Lectura en voz alta")}</h3>
      <p>
        {uiText(
          "Lee el texto seleccionado o el contenido visible de esta p\xE1gina. Solo usa voces locales del dispositivo; no env\xEDa el texto a otro servicio.",
        )}
      </p>
      {!supported ? (
        <p>{uiText("Este navegador no ofrece lectura en voz alta.")}</p>
      ) : (
        <>
          {!local.length && (
            <p role="status">
              {uiText(
                "No hay una voz local para este idioma. Instal\xE1 una voz del sistema y volv\xE9 a abrir el navegador.",
              )}
            </p>
          )}
          <label htmlFor="reading-voice">{uiText("Voz local")}</label>
          <select
            id="reading-voice"
            value={voiceName}
            onChange={(e) => setVoiceName(e.target.value)}
          >
            <option value="">{uiText("Voz local predeterminada")}</option>
            {local.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
          <label htmlFor="reading-rate">{uiText("Velocidad de lectura")}</label>
          <select
            id="reading-rate"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          >
            <option value="0.75">{uiText("Lenta")}</option>
            <option value="1">{uiText("Normal")}</option>
            <option value="1.25">{uiText("R\xE1pida")}</option>
            <option value="1.5">{uiText("Muy r\xE1pida")}</option>
          </select>
          <button disabled={!local.length} onClick={read}>
            {uiText("Leer p\xE1gina o selecci\xF3n")}
          </button>
          {state !== "idle" && (
            <div className="utility-actions">
              <button onClick={pause}>
                {state === "paused"
                  ? uiText("Continuar lectura")
                  : uiText("Pausar lectura")}
              </button>
              <button onClick={stop}>{uiText("Detener lectura")}</button>
            </div>
          )}
        </>
      )}
      {error && <p role="alert">{uiText(error)}</p>}
      <p>
        {uiText(
          "La lectura no reemplaza un lector de pantalla. Evit\xE1 reproducir informaci\xF3n privada donde otras personas puedan escucharla.",
        )}
      </p>
    </section>
  );
}
