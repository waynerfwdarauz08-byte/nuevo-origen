import { dateLocale } from "../services/i18n.js";
import { uiText } from "../services/i18n.js";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSession } from "../components/SessionProvider";
import { api } from "../services/identity";
const states = {
  abierto: "Abierto",
  en_atencion: "En atención",
  resuelto: "Resuelto",
  cerrado: "Cerrado",
};
const categories = {
  acceso: "Acceso y cuenta",
  publicaciones: "Ofertas y necesidades",
  acuerdos: "Solicitudes y acuerdos",
  nori: "Nori y documentos",
  otro: "Otro problema",
};
export default function Soporte() {
  const { session } = useSession(),
    staff =
      !session.empresa && session.permisos.includes("plataforma.configurar");
  const [params, setParams] = useSearchParams(),
    id = params.get("caso");
  const historyRequest = useRef(null);
  const [list, setList] = useState(null),
    [detail, setDetail] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [version, setVersion] = useState(0),
    [page, setPage] = useState(1),
    [notice, setNotice] = useState("");
  const [draft, setDraft] = useState({
      asunto: "",
      categoria: "otro",
      descripcion: "",
    }),
    [reply, setReply] = useState(""),
    [confirmation, setConfirmation] = useState("");
  useEffect(() => {
    const c = new AbortController();
    setList(null);
    api("/soporte?pagina=" + page, {
      signal: c.signal,
    })
      .then(setList)
      .catch((e) => {
        if (!c.signal.aborted)
          setError(e.status ? e.message : "No pudimos cargar soporte.");
      });
    return () => c.abort();
  }, [page, version]);
  useEffect(() => {
    historyRequest.current?.abort();
    setDetail(null);
    setReply("");
    setConfirmation("");
    if (!id) return;
    const c = new AbortController();
    api("/soporte/" + id, {
      signal: c.signal,
    })
      .then((value) => {
        if (!c.signal.aborted) setDetail(value);
      })
      .catch((e) => {
        if (!c.signal.aborted)
          setError(e.status ? e.message : "No pudimos abrir el caso.");
      });
    return () => {
      c.abort();
      historyRequest.current?.abort();
    };
  }, [id, version]);
  async function change(path, body, method = "POST") {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await api(path, {
        method,
        body,
      });
      setVersion((v) => v + 1);
      window.dispatchEvent(new Event("notifications-changed"));
      return r;
    } catch (e) {
      setError(
        e.status
          ? e.message
          : "No pudimos guardar. Revisá la conexión y volvé a intentar.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function older() {
    if (busy || !detail?.anterior) return;
    const caseId = id,
      controller = new AbortController();
    historyRequest.current = controller;
    setBusy(true);
    try {
      const r = await api("/soporte/" + caseId + "?antes=" + detail.anterior, {
        signal: controller.signal,
      });
      if (!controller.signal.aborted)
        setDetail((current) =>
          current?.id === caseId
            ? {
                ...current,
                respuestas: [
                  ...new Map(
                    [...r.respuestas, ...current.respuestas].map((v) => [
                      v.id,
                      v,
                    ]),
                  ).values(),
                ],
                anterior: r.anterior,
              }
            : current,
        );
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e.status ? e.message : "No pudimos cargar el historial.");
    } finally {
      if (historyRequest.current === controller) {
        historyRequest.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <section className="section identity-page support-page">
      <Link to="/mi-espacio">{uiText("Volver a mi espacio")}</Link>
      <h1>{uiText("Soporte")}</h1>
      <p className="policy-shortcut"><Link to="/politicas/uso-aceptable">{uiText("Revisar política de uso aceptable")}</Link></p>
      <p>
        {staff
          ? uiText("Atend\xE9 los problemas que reportan las empresas.")
          : uiText(
              "\xBFTen\xE9s un problema con la p\xE1gina? Contanos qu\xE9 pas\xF3 y revis\xE1 las respuestas aqu\xED.",
            )}{" "}
        {uiText(
          "Este espacio no reemplaza la conversaci\xF3n de una solicitud o acuerdo. No env\xEDa correo.",
        )}
      </p>
      <p>
        {uiText(
          "No incluy\xE1s contrase\xF1as, claves ni informaci\xF3n sensible. Los integrantes activos de tu empresa y la administraci\xF3n de plataforma pueden consultar el caso.",
        )}
      </p>
      {error && (
        <div role="alert">
          <p>{uiText(error)}</p>
          <button
            onClick={() => {
              setError("");
              setVersion((v) => v + 1);
            }}
          >
            {uiText("Reintentar")}
          </button>
        </div>
      )}
      {notice && <p role="status">{uiText(notice)}</p>}
      <div className="support-layout">
        <aside className="support-list" aria-label={uiText("Casos de soporte")}>
          {!staff && (
            <details>
              <summary>{uiText("Crear un caso")}</summary>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await change("/soporte", draft);
                  if (r) {
                    setParams({
                      caso: r.id,
                    });
                    setDraft({
                      asunto: "",
                      categoria: "otro",
                      descripcion: "",
                    });
                    setNotice(
                      "Caso creado. Podés seguir la atención en esta pantalla.",
                    );
                  }
                }}
              >
                <label>
                  {uiText("Asunto")}
                  <input
                    required
                    minLength={5}
                    maxLength={160}
                    value={draft.asunto}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        asunto: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  {uiText("Tipo de problema")}
                  <select
                    value={draft.categoria}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        categoria: e.target.value,
                      })
                    }
                  >
                    {Object.entries(categories).map(([v, l]) => (
                      <option key={v} value={v}>
                        {uiText(l)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {uiText("\xBFQu\xE9 pas\xF3?")}
                  <textarea
                    required
                    minLength={10}
                    maxLength={4000}
                    value={draft.descripcion}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        descripcion: e.target.value,
                      })
                    }
                  />
                </label>
                <button disabled={busy}>
                  {busy ? uiText("Guardando\u2026") : uiText("Crear caso")}
                </button>
              </form>
            </details>
          )}
          {!list && !error && (
            <p role="status">{uiText("Cargando casos\u2026")}</p>
          )}
          {list?.casos.map((c) => (
            <article className="support-case" key={c.id}>
              <Link
                to={"?caso=" + c.id}
                aria-current={id === c.id ? "page" : undefined}
              >
                {c.asunto}
              </Link>
              <p>
                {uiText(states[c.estado])} · {uiText(categories[c.categoria])}
              </p>
              <small>
                {uiText("Caso #")}
                {c.id}
                {staff ? " · Empresa #" + c.empresa_id : ""}
              </small>
            </article>
          ))}
          {list && !list.total && <p>{uiText("No hay casos todav\xEDa.")}</p>}
          {list && list.paginas > 1 && (
            <div className="utility-actions">
              <button
                disabled={page === 1 || busy}
                onClick={() => setPage((v) => v - 1)}
              >
                {uiText("Anterior")}
              </button>
              <span>
                {page} / {list.paginas}
              </span>
              <button
                disabled={page >= list.paginas || busy}
                onClick={() => setPage((v) => v + 1)}
              >
                {uiText("Siguiente")}
              </button>
            </div>
          )}
        </aside>
        <div>
          {!id && (
            <p>
              {uiText("Eleg\xED un caso para ver sus detalles")}
              {staff ? "." : uiText("o cre\xE1 uno nuevo.")}
            </p>
          )}
          {id && !detail && !error && (
            <p role="status">{uiText("Cargando caso\u2026")}</p>
          )}
          {detail && (
            <article className="support-case">
              <h2>{detail.asunto}</h2>
              <p>
                {uiText("Caso #")}
                {detail.id} · {uiText(states[detail.estado])}
              </p>
              <p>
                {uiText(categories[detail.categoria])} ·{" "}
                {new Date(detail.creada_en).toLocaleString(dateLocale())}
              </p>
              <p className="support-message">{detail.descripcion}</p>
              <h3>{uiText("Respuestas")}</h3>
              {detail.anterior && (
                <button disabled={busy} onClick={older}>
                  {uiText("Ver respuestas anteriores")}
                </button>
              )}
              {detail.respuestas.map((r) => (
                <div
                  key={r.id}
                  className={
                    "support-message" +
                    (r.origen === "plataforma" ? " is-staff" : "")
                  }
                >
                  <strong>
                    {r.origen === "plataforma"
                      ? uiText("Equipo de soporte")
                      : uiText("Tu empresa")}
                  </strong>
                  <p>{r.texto}</p>
                  <time dateTime={r.creada_en}>
                    {new Date(r.creada_en).toLocaleString(dateLocale())}
                  </time>
                </div>
              ))}
              {!detail.respuestas.length && (
                <p>{uiText("A\xFAn no hay respuestas.")}</p>
              )}
              {detail.estado !== "cerrado" && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (
                      await change("/soporte/" + id + "/respuestas", {
                        texto: reply,
                      })
                    ) {
                      setReply("");
                      setNotice("Respuesta guardada.");
                    }
                  }}
                >
                  <label>
                    {uiText("Tu respuesta")}
                    <textarea
                      required
                      maxLength={4000}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                    />
                  </label>
                  <button disabled={busy}>
                    {busy
                      ? uiText("Guardando\u2026")
                      : uiText("Enviar respuesta")}
                  </button>
                </form>
              )}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (
                    await change(
                      "/soporte/" + id,
                      {
                        estado: confirmation,
                      },
                      "PATCH",
                    )
                  ) {
                    setConfirmation("");
                    setNotice("Estado actualizado.");
                  }
                }}
              >
                <label>
                  {uiText("Cambiar estado")}
                  <select
                    required
                    value={confirmation}
                    onChange={(e) => setConfirmation(e.target.value)}
                  >
                    <option value="">{uiText("Eleg\xED una acci\xF3n")}</option>
                    {Object.entries(states)
                      .filter(
                        ([v]) =>
                          v !== detail.estado &&
                          (staff || ["abierto", "cerrado"].includes(v)) &&
                          {
                            abierto: ["en_atencion", "cerrado"],
                            en_atencion: ["resuelto", "cerrado", "abierto"],
                            resuelto: ["cerrado", "abierto"],
                            cerrado: ["abierto"],
                          }[detail.estado].includes(v),
                      )
                      .map(([v, l]) => (
                        <option key={v} value={v}>
                          {v === "abierto" ? uiText("Reabrir caso") : uiText(l)}
                        </option>
                      ))}
                  </select>
                </label>
                <button disabled={busy || !confirmation}>
                  {uiText("Confirmar cambio de estado")}
                </button>
              </form>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
