import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { api } from "../services/identity";
import { useSession } from "../components/SessionProvider";
import { useOperation, OperationStatus } from "../components/OperationForms";
export function ReportarIncidencia({ ofertaId, acuerdoId }) {
  const { session } = useSession(),
    op = useOperation();
  if (!session || (acuerdoId && !session.empresa)) return null;
  return (
    <details className="identity-card">
      <summary>{uiText("Reportar un problema")}</summary>
      <form
        className="identity-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget;
          const r = await op.run("/incidencias", {
            ...(acuerdoId
              ? {
                  acuerdo_id: acuerdoId,
                }
              : {
                  oferta_id: ofertaId,
                }),
            motivo: new FormData(f).get("motivo"),
          });
          if (r) f.reset();
        }}
      >
        <label>
          {uiText("Describ\xED el problema")}
          <textarea name="motivo" required minLength={5} maxLength={4000} />
        </label>
        <p>
          {uiText(
            "El equipo de revisi\xF3n podr\xE1 consultar los datos y evidencias necesarios para este caso. No compart\xE1s contrase\xF1as ni datos ajenos.",
          )}
        </p>
        <button disabled={op.busy}>{uiText("Enviar reporte")}</button>
        <OperationStatus operation={op} />
      </form>
    </details>
  );
}
export default function Incidencias() {
  const { session } = useSession(),
    op = useOperation(),
    [page, setPage] = useState(1),
    [revision, refresh] = useState(0),
    [list, setList] = useState(null),
    [selected, setSelected] = useState(null),
    [error, setError] = useState("");
  const allowed = session.permisos.some((p) =>
    ["incidencias.supervisar", "incidencias.resolver_caso"].includes(p),
  );
  useEffect(() => {
    if (!allowed) return;
    const c = new AbortController();
    setError("");
    api("/administracion/incidencias?pagina=" + page, {
      signal: c.signal,
    })
      .then(setList)
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [allowed, page, revision]);
  async function open(id) {
    setError("");
    setSelected(null);
    try {
      setSelected(await api("/administracion/incidencias/" + id));
    } catch (e) {
      setError(e.message);
    }
  }
  if (!allowed)
    return (
      <section className="section admin-review-page identity-page--wide">
        <h1>{uiText("Casos")}</h1>
        <p>{uiText("Tu funci\xF3n no permite revisar casos.")}</p>
      </section>
    );
  return (
    <section className="section admin-review-page identity-page--wide">
      <h1>{uiText("Revisi\xF3n de casos")}</h1>
      <p>
        {uiText(
          "La lista muestra solo referencias. Asignate un caso para consultar sus detalles; cada consulta queda auditada. Las empresas confirman sus propias entregas.",
        )}
      </p>
      <OperationStatus operation={op} />
      {error && <p role="alert">{uiText(error)}</p>}
      {!list ? (
        <p role="status">{uiText("Cargando casos\u2026")}</p>
      ) : (
        <>
          <div className="operation-list">
            {list.casos.map((c) => (
              <article className="identity-card" key={c.id}>
                <h2>
                  {uiText("Caso #")}
                  {c.id}
                </h2>
                <p>
                  {c.estado} ·{" "}
                  {c.entrega_id
                    ? "Entrega #" + c.entrega_id
                    : c.oferta_id
                      ? "Oferta #" + c.oferta_id
                      : "Acuerdo #" + c.acuerdo_id}
                </p>
                {c.estado === "abierta" && !c.revisor_id ? (
                  <button
                    disabled={op.busy}
                    onClick={async () => {
                      if (
                        await op.run(
                          `/administracion/incidencias/${c.id}/asignarme`,
                          {},
                        )
                      ) {
                        refresh((v) => v + 1);
                        open(c.id);
                      }
                    }}
                  >
                    {uiText("Asignarme")}
                  </button>
                ) : (
                  <button onClick={() => open(c.id)}>
                    {uiText("Revisar caso")}
                  </button>
                )}
              </article>
            ))}
          </div>
          {!list.casos.length && <p>{uiText("No hay casos disponibles.")}</p>}
          <div className="material-actions">
            <button disabled={page === 1} onClick={() => setPage((v) => v - 1)}>
              {uiText("Anterior")}
            </button>
            <span>
              {uiText("P\xE1gina") + " "}
              {page}
              {" " + uiText("de") + " "}
              {list.paginas}
            </span>
            <button
              disabled={page >= list.paginas}
              onClick={() => setPage((v) => v + 1)}
            >
              {uiText("Siguiente")}
            </button>
          </div>
        </>
      )}
      {selected && (
        <article className="identity-card">
          <h2>
            {uiText("Caso #")}
            {selected.id}
          </h2>
          <p>{selected.motivo}</p>
          {selected.resolucion && (
            <p>
              {uiText("Resoluci\xF3n:") + " "}
              {selected.resolucion}
            </p>
          )}
          {selected.entrega && (
            <>
              <h3>
                {uiText("Entrega #")}
                {selected.entrega.id}: {selected.entrega.estado}
              </h3>
              {selected.entrega.confirmaciones.map((c) => (
                <p key={c.empresa_id + c.tipo}>
                  {uiText("Empresa") + " "}
                  {c.empresa_id}: {c.tipo} ·{" "}
                  {c.conforme ? uiText("Conforme") : uiText("No conforme")} ·{" "}
                  {c.observacion}
                </p>
              ))}
              <div className="material-gallery">
                {selected.entrega.evidencias.map((f) => (
                  <img
                    alt={uiText("Evidencia privada del caso")}
                    key={f.id}
                    src={`/api/administracion/incidencias/${selected.id}/evidencias/${f.id}`}
                  />
                ))}
              </div>
            </>
          )}
          {selected.estado === "en_revision" && (
            <form
              className="identity-form"
              key={selected.id}
              onSubmit={async (e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                if (
                  await op.run(
                    `/administracion/incidencias/${selected.id}/resolver`,
                    {
                      accion: data.get("accion"),
                      motivo: data.get("motivo"),
                    },
                  )
                ) {
                  setSelected(null);
                  refresh((v) => v + 1);
                }
              }}
            >
              <label>
                {uiText("Acci\xF3n")}
                <select name="accion" required defaultValue="">
                  <option value="" disabled>
                    {uiText("Seleccionar")}
                  </option>
                  {selected.entrega_id ? (
                    <>
                      <option value="retomar_entrega">
                        {uiText("Volver a revisi\xF3n por ambas empresas")}
                      </option>
                      <option value="anular_entrega">
                        {uiText(
                          "Anular registro disputado; conservar evidencia",
                        )}
                      </option>
                    </>
                  ) : (
                    <>
                      <option value="sin_cambio">
                        {uiText("Cerrar sin cambiar la operaci\xF3n")}
                      </option>
                      {selected.oferta_id && (
                        <option value="pausar_oferta">
                          {uiText("Pausar oferta")}
                        </option>
                      )}
                    </>
                  )}
                </select>
              </label>
              <label>
                {uiText("Motivo y explicaci\xF3n")}
                <textarea
                  required
                  name="motivo"
                  minLength={10}
                  maxLength={4000}
                />
              </label>
              <label className="check-row">
                <input type="checkbox" required />
                {uiText(
                  "Revis\xE9 la evidencia y confirmo esta resoluci\xF3n.",
                )}
              </label>
              <button disabled={op.busy}>
                {uiText("Registrar resoluci\xF3n")}
              </button>
            </form>
          )}
        </article>
      )}
    </section>
  );
}
