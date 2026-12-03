import { uiText } from "../services/i18n.js";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
import "../styles/documents.css";
const names = {
  administrador_empresa: "Administración empresarial",
  gestor_materiales: "Gestión de materiales",
  gestor_acuerdos: "Gestión de acuerdos",
  analista_impacto: "Análisis de impacto",
  administrador_plataforma: "Administración de plataforma",
  moderador: "Moderación",
};
export default function Documentos() {
  const { session } = useSession();
  const [ambit, setAmbit] = useState(
    session.empresa ? "empresa" : "plataforma",
  );
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [cursor, setCursor] = useState(""),
    [attempt, retry] = useState(0),
    [busy, setBusy] = useState("");
  const [selected, setSelected] = useState({});
  const [fileName, setFileName] = useState("Ningún archivo seleccionado.");
  const form = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    const query = new URLSearchParams({ ambito: ambit });
    if (cursor) query.set("antes", cursor);
    api("/documentos?" + query, {
      signal: controller.signal,
    })
      .then(setData)
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(e.status ? e.message : "No pudimos cargar los documentos.");
      });
    return () => controller.abort();
  }, [cursor, attempt, ambit]);
  const permittedRoles = Object.entries(names).filter(
    ([code]) =>
      !session.empresa ||
      !["moderador", "administrador_plataforma"].includes(code),
  );
  async function run(key, action, success) {
    if (busy) return;
    setBusy(key);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      retry((v) => v + 1);
    } catch (e) {
      setError(
        e.status
          ? e.message
          : "No pudimos completar la operación. Comprobá el estado antes de reintentar.",
      );
    } finally {
      setBusy("");
    }
  }
  function upload(event) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    run(
      "upload",
      async () => {
        await api("/documentos", {
          method: "POST",
          formData: body,
          timeoutMs: 25000,
        });
        form.current?.reset();
        setFileName("Ningún archivo seleccionado.");
        setCursor("");
      },
      "Documento guardado como borrador. Todavía no forma parte de las respuestas de Nori.",
    );
  }
  return (
    <section className="section identity-page identity-page--wide documents-page">
      <Link to="/mi-espacio">{uiText("Volver a mi espacio")}</Link>
      <p className="eyebrow">{uiText("Información para Nori")}</p>
      <h1>{uiText("Documentos")}</h1>
      <p>
        {uiText(
          "Guard\xE1 y compart\xED gu\xEDas, fichas y pol\xEDticas con las personas autorizadas. Nori solo consulta documentos aprobados. Al hacerle una pregunta, las partes necesarias del documento pueden compartirse con el servicio de IA.",
        )}
      </p>
      <details className="documents-privacy">
        <summary>{uiText("C\xF3mo usa Nori tus documentos")}</summary>
        <p>
          {uiText(
            "Al responder una consulta, Nori puede compartir partes de los documentos aprobados con Groq, el servicio que genera sus respuestas. Se respetan los permisos de tu empresa. Las respuestas no certifican la seguridad de los materiales y deben revisarse antes de tomar decisiones.",
          )}
        </p>
      </details>
      <div
        className="utility-actions documents-scopes"
        role="group"
        aria-label={uiText("Ámbito de documentos")}
      >
        {(session.empresa ? ["empresa", "plataforma"] : ["plataforma"]).map(
          (value) => (
            <button
              key={value}
              className={"button" + (ambit === value ? "" : " secondary")}
              aria-pressed={ambit === value}
              onClick={() => {
                setCursor("");
                setSelected({});
                setAmbit(value);
              }}
            >
              {uiText(
                value === "empresa"
                  ? "Documentos de mi empresa"
                  : "Documentación de Nuevo Origen",
              )}
            </button>
          ),
        )}
      </div>
      <p className="documents-scope-hint">
        {uiText(
          ambit === "empresa"
            ? "Solo las personas autorizadas de tu empresa pueden consultar estos documentos. Nori puede combinarlos con documentación autorizada de Nuevo Origen."
            : "Documentos de la plataforma disponibles para tu función. Una empresa no puede modificar ni reemplazar las políticas de Nuevo Origen.",
        )}
      </p>
      {error && (
        <p role="alert" className="form-error">
          {uiText(error)}
        </p>
      )}
      {notice && (
        <p role="status" className="documents-notice">
          {uiText(notice)}
        </p>
      )}
      {!data ? (
        <p role="status">
          {error ? (
            <button onClick={() => retry((v) => v + 1)}>
              {uiText("Reintentar carga")}
            </button>
          ) : (
            uiText("Cargando documentos\u2026")
          )}
        </p>
      ) : (
        <>
          {data.puede_cargar &&
            (session.empresa
              ? ambit === "empresa"
              : ambit === "plataforma") && (
              <details className="documents-upload">
                <summary>{uiText("Cargar una nueva versi\xF3n")}</summary>
                <form ref={form} className="identity-form" onSubmit={upload}>
                  <label>
                    {uiText("T\xEDtulo")}
                    <input
                      name="titulo"
                      required
                      minLength={3}
                      maxLength={180}
                    />
                  </label>
                  <label>
                    {uiText("Versi\xF3n")}
                    <input
                      name="version"
                      required
                      maxLength={40}
                      placeholder={uiText("Por ejemplo: 1.0-borrador")}
                    />
                  </label>
                  <label>
                    {uiText("Tipo")}
                    <select name="categoria" defaultValue="ficha">
                      <option value="ficha">
                        {uiText("Ficha de material")}
                      </option>
                      {data.puede_aprobar && (
                        <>
                          <option value="guia">
                            {uiText("Gu\xEDa de aprovechamiento")}
                          </option>
                          <option value="politica">
                            {uiText("Pol\xEDtica")}
                          </option>
                        </>
                      )}
                    </select>
                  </label>
                  <label>
                    {uiText("Archivo")}
                    <input
                      name="archivo"
                      type="file"
                      required
                      accept=".pdf,.docx,.txt"
                      aria-describedby="document-file-name document-limits"
                      disabled={Boolean(busy)}
                      onChange={(event) =>
                        setFileName(
                          event.target.files?.[0]?.name ||
                            "Ningún archivo seleccionado.",
                        )
                      }
                    />
                  </label>
                  <p
                    id="document-file-name"
                    className="documents-file-name"
                    aria-live="polite"
                  >
                    {fileName}
                  </p>
                  <p>
                    {uiText(
                      "La aprobaci\xF3n habilita la consulta documental; no reemplaza los t\xE9rminos y la privacidad del registro.",
                    )}
                  </p>
                  <p id="document-limits">
                    {uiText(
                      "PDF con texto, Word (.docx) o texto (.txt), de hasta 5 MB, 50 p\xE1ginas PDF y 80000 caracteres. Los archivos escaneados necesitan texto seleccionable. Indic\xE1 \u201Cborrador\u201D si el contenido todav\xEDa est\xE1 en revisi\xF3n.",
                    )}
                  </p>
                  <button
                    className="button button--primary"
                    disabled={Boolean(busy)}
                  >
                    {busy === "upload"
                      ? uiText("Extrayendo documento\u2026")
                      : uiText("Guardar borrador")}
                  </button>
                </form>
              </details>
            )}
          {!data.documentos.length && (
            <p>{uiText("No hay documentos accesibles en esta p\xE1gina.")}</p>
          )}
          <div className="documents-grid">
            {data.documentos.map((d) => (
              <article className="documents-card" key={d.id}>
                <p className="eyebrow">
                  {d.alcance === "global"
                    ? uiText("Documentación de Nuevo Origen")
                    : uiText("Documento de empresa")}{" "}
                  · {uiText(d.estado)}
                </p>
                <h2>{d.titulo}</h2>
                <p>
                  {uiText("Versi\xF3n") + " "}
                  {d.version} · {uiText(d.categoria)}
                </p>
                <a
                  className="documents-download"
                  href={"/api/documentos/" + d.id + "/archivo"}
                >
                  {uiText("Descargar") + " "}
                  {d.nombre}
                </a>
                <p>
                  {uiText("Acceso:")}{" "}
                  {d.roles.length
                    ? d.roles.map((r) => uiText(names[r])).join(", ")
                    : uiText("Titular y administraci\xF3n de su \xE1mbito.")}
                </p>
                {d.gestionable && d.estado === "borrador" && (
                  <fieldset disabled={Boolean(busy)}>
                    <legend>
                      {uiText(
                        "Funciones que podr\xE1n consultar esta versi\xF3n",
                      )}
                    </legend>
                    {permittedRoles.map(([code, label]) => (
                      <label className="documents-role" key={code}>
                        <input
                          type="checkbox"
                          checked={(selected[d.id] || []).includes(code)}
                          onChange={(e) =>
                            setSelected((old) => ({
                              ...old,
                              [d.id]: e.target.checked
                                ? [...(old[d.id] || []), code]
                                : (old[d.id] || []).filter((r) => r !== code),
                            }))
                          }
                        />
                        {uiText(label)}
                      </label>
                    ))}
                    <p>
                      {uiText(
                        "Al aprobar confirm\xE1s que revisaste el contenido y permit\xEDs que Nori lo consulte para las funciones seleccionadas.",
                      )}
                    </p>
                    <button
                      className="button button--primary"
                      disabled={!(selected[d.id] || []).length}
                      onClick={() =>
                        run(
                          "approve-" + d.id,
                          () =>
                            api("/documentos/" + d.id + "/aprobar", {
                              method: "POST",
                              body: {
                                roles: selected[d.id],
                              },
                              timeoutMs: 130000,
                            }),
                          "Documento aprobado. Ya está disponible para las personas autorizadas y para Nori.",
                        )
                      }
                    >
                      {busy === "approve-" + d.id
                        ? uiText("Preparando documento\u2026")
                        : uiText("Aprobar documento")}
                    </button>
                  </fieldset>
                )}
                {d.gestionable && d.estado !== "retirado" && (
                  <details>
                    <summary>{uiText("Retirar versi\xF3n")}</summary>
                    <p>
                      {uiText(
                        "Nori dejar\xE1 de consultar esta versi\xF3n y sus respuestas relacionadas dejar\xE1n de mostrarse. El archivo se conserva para poder revisar su historial.",
                      )}
                    </p>
                    <button
                      disabled={Boolean(busy)}
                      onClick={() =>
                        run(
                          "retire-" + d.id,
                          () =>
                            api("/documentos/" + d.id + "/retirar", {
                              method: "POST",
                              body: {},
                            }),
                          "Documento retirado de las consultas de Nori.",
                        )
                      }
                    >
                      {uiText("Confirmar retiro")}
                    </button>
                  </details>
                )}
              </article>
            ))}
          </div>
          <div className="team-actions">
            {cursor && (
              <button disabled={Boolean(busy)} onClick={() => setCursor("")}>
                {uiText("Volver a recientes")}
              </button>
            )}
            {data.anterior && (
              <button
                disabled={Boolean(busy)}
                onClick={() => setCursor(data.anterior)}
              >
                {uiText("Ver versiones anteriores")}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
