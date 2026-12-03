import { uiText } from "../services/i18n.js";
import StatusBadge from "../components/StatusBadge";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
export default function MisMateriales({ kind }) {
  const route = kind === "oferta" ? "ofertas" : "necesidades",
    { session, refresh } = useSession(),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [page, setPage] = useState(1),
    [attempt, retry] = useState(0),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [confirm, setConfirm] = useState(null);
  const write = session.permisos.includes("materiales.gestionar"),
    read = session.permisos.includes("materiales.leer");
  useEffect(() => {
    if (!read) return;
    const c = new AbortController();
    setData(null);
    setError("");
    api("/" + route + "?pagina=" + page, {
      signal: c.signal,
    })
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos cargar las fichas.");
      });
    return () => c.abort();
  }, [route, page, attempt, read]);
  async function change(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/${route}/${confirm.id}/estado`, {
        method: "POST",
        body: {
          estado: confirm.estado,
          motivo: new FormData(e.currentTarget).get("motivo"),
        },
      });
      setConfirm(null);
      setNotice("Estado actualizado.");
      retry((v) => v + 1);
    } catch (e) {
      setError(e.status ? e.message : "No pudimos cambiar el estado.");
      if (e.status === 403) await refresh();
    } finally {
      setBusy(false);
    }
  }
  function actions(row) {
    if (kind === "oferta")
      return row.estado === "borrador"
        ? [
            ["publicada", "Publicar"],
            ["archivada", "Archivar"],
          ]
        : row.estado === "publicada"
          ? [
              ["pausada", "Pausar"],
              ["archivada", "Archivar"],
            ]
          : row.estado === "pausada"
            ? [
                ["publicada", "Volver a publicar"],
                ["archivada", "Archivar"],
              ]
            : [];
    return row.estado === "borrador"
      ? [
          ["activa", "Activar"],
          ["archivada", "Archivar"],
        ]
      : ["activa", "pausada"].includes(row.estado)
        ? [
            [
              row.estado === "activa" ? "pausada" : "activa",
              row.estado === "activa" ? "Pausar" : "Activar",
            ],
            ["cerrada", "Cerrar"],
            ["archivada", "Archivar"],
          ]
        : row.estado === "cerrada"
          ? [["archivada", "Archivar"]]
          : [];
  }
  return (
    <section className="section materials-page">
      <Link to="/mi-espacio">{uiText("Volver a mi espacio")}</Link>
      <div className="material-heading">
        <h1>
          {uiText("Mis") + " "}
          {route}
        </h1>
        {write && (
          <Link className="button" to={`/mi-espacio/${route}/nueva`}>
            {uiText("Crear") + " "}
            {kind}
          </Link>
        )}
      </div>
      <p>
        {kind === "oferta"
          ? uiText(
              "Solo las ofertas publicadas y disponibles aparecen en el cat\xE1logo.",
            )
          : uiText("Las necesidades son privadas de tu empresa en esta etapa.")}
      </p>
      {!read ? (
        <p role="alert">
          {uiText("No ten\xE9s permiso para consultar estas fichas.")}
        </p>
      ) : (
        <>
          {error && <p role="alert">{uiText(error)}</p>}
          {notice && <p role="status">{uiText(notice)}</p>}
          {confirm && (
            <form className="identity-form draft-notice" onSubmit={change}>
              <h2>
                {uiText("Confirmar cambio a") + " "}
                {confirm.estado}
              </h2>
              <p>
                {confirm.titulo}
                {uiText(
                  ". Archivar es definitivo; pausar retira la oferta del cat\xE1logo.",
                )}
              </p>
              <label>
                {uiText("Motivo")}
                <input name="motivo" required maxLength={500} />
              </label>
              <div className="material-actions">
                <button className="button" disabled={busy}>
                  {uiText("Confirmar cambio")}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirm(null)}
                >
                  {uiText("Cancelar")}
                </button>
              </div>
            </form>
          )}
          {!data ? (
            <div role="status">
              {error ? (
                <button onClick={() => retry((v) => v + 1)}>
                  {uiText("Reintentar")}
                </button>
              ) : (
                uiText("Cargando fichas\u2026")
              )}
            </div>
          ) : (
            <>
              <div className="team-grid">
                {data.registros.map((row) => (
                  <article key={row.id} className="team-card">
                    <h2>{row.titulo}</h2>
                    <p>
                      <StatusBadge value={row.estado} /> ·{" "}
                      {row.categoria.nombre}
                    </p>
                    <p>
                      {kind === "oferta"
                        ? row.cantidad_disponible
                        : row.cantidad}{" "}
                      {row.unidad.codigo} · {row.ubicacion}
                    </p>
                    <div className="material-actions">
                      <Link
                        className="button secondary"
                        to={`/mi-espacio/${route}/${row.id}`}
                      >
                        {write &&
                        !["archivada", "cerrada", "agotada"].includes(
                          row.estado,
                        )
                          ? uiText("Editar ficha")
                          : uiText("Consultar ficha")}
                      </Link>
                      {kind === "oferta" && row.estado === "publicada" && (
                        <Link
                          className="button secondary"
                          to={"/materiales/" + row.id}
                        >
                          {uiText("Ver en cat\xE1logo")}
                        </Link>
                      )}
                      {write &&
                        actions(row).map(([estado, label]) => (
                          <button
                            key={estado}
                            className="button secondary"
                            disabled={busy}
                            onClick={() =>
                              setConfirm({
                                id: row.id,
                                titulo: row.titulo,
                                estado,
                              })
                            }
                          >
                            {uiText(label)}
                          </button>
                        ))}
                    </div>
                  </article>
                ))}
              </div>
              {!data.total && (
                <p>
                  {uiText("No hay") + " "}
                  {route}
                  {" " +
                    uiText(
                      "registradas. Pod\xE9s crear la primera si tu funci\xF3n lo permite.",
                    )}
                </p>
              )}
              <div className="material-actions">
                <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                  {uiText("Anterior")}
                </button>
                <span>
                  {uiText("P\xE1gina") + " "}
                  {page}
                  {" " + uiText("de") + " "}
                  {data.paginas}
                </span>
                <button
                  disabled={page >= data.paginas}
                  onClick={() => setPage(page + 1)}
                >
                  {uiText("Siguiente")}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
