import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/identity";
import MaterialCard from "../components/MaterialCard";
export default function Catalogo() {
  const [params, setParams] = useSearchParams(),
    [meta, setMeta] = useState(null),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0);
  const query = params.toString();
  useEffect(() => {
    const c = new AbortController();
    api("/catalogos/materiales", {
      signal: c.signal,
    })
      .then(setMeta)
      .catch((e) => {
        if (e.name !== "AbortError") setError("No pudimos cargar los filtros.");
      });
    return () => c.abort();
  }, [attempt]);
  useEffect(() => {
    if (!meta) return;
    const c = new AbortController();
    setData(null);
    setError("");
    const q = new URLSearchParams(params);
    const category = q.get("categoria");
    q.delete("categoria");
    if (category && !q.get("categoria_id")) {
      const found = meta.categorias.find((c) => c.nombre === category);
      if (found) q.set("categoria_id", found.id);
      else {
        setData({
          ofertas: [],
          total: 0,
          pagina: 1,
          paginas: 1,
        });
        return () => c.abort();
      }
    }
    api("/catalogo/ofertas?" + q, {
      signal: c.signal,
    })
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(e.status ? e.message : "No pudimos cargar el catálogo.");
      });
    return () => c.abort();
  }, [query, meta, attempt]);
  function filter(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (form.get("minimo") && !form.get("unidad_id")) {
      setError("Elegí una unidad para filtrar por cantidad mínima.");
      return;
    }
    const next = new URLSearchParams();
    for (const [k, v] of form) if (v) next.set(k, v);
    setParams(next);
  }
  return (
    <section className="section materials-page">
      <div className="material-heading">
        <div>
          <h1>{uiText("Materiales disponibles")}</h1>
          <p>
            {uiText(
              "Ofertas publicadas por empresas. Revis\xE1 caracter\xEDsticas y condiciones antes de coordinar.",
            )}
          </p>
        </div>
        <div className="operation-actions">
          <Link className="button secondary" to="/mapa">Ver mapa de empresas</Link>
          <Link className="button" to="/mi-espacio/ofertas/nueva">
            {uiText("Publicar material")}
          </Link>
        </div>
      </div>
      {meta && (
        <form
          key={query}
          className="identity-form catalog-filters"
          onSubmit={filter}
        >
          <label>
            {uiText("Buscar material")}
            <input
              name="q"
              maxLength={120}
              defaultValue={params.get("q") || ""}
              placeholder={uiText("Madera, cart\xF3n, textiles\u2026")}
            />
          </label>
          <label>
            {uiText("Categor\xEDa")}
            <select
              name="categoria_id"
              defaultValue={
                params.get("categoria_id") ||
                meta.categorias.find(
                  (c) => c.nombre === params.get("categoria"),
                )?.id ||
                ""
              }
            >
              <option value="">{uiText("Todas")}</option>
              {meta.categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            {uiText("Ubicaci\xF3n aproximada")}
            <input
              name="ubicacion"
              maxLength={160}
              defaultValue={params.get("ubicacion") || ""}
            />
          </label>
          <label>
            {uiText("Modalidad")}
            <select
              name="modalidad"
              defaultValue={params.get("modalidad") || ""}
            >
              <option value="">{uiText("Todas")}</option>
              <option value="venta">{uiText("Venta")}</option>
              <option value="donacion">{uiText("Donaci\xF3n")}</option>
              <option value="intercambio">{uiText("Intercambio")}</option>
            </select>
          </label>
          <label>
            {uiText("Estado del material")}
            <select
              name="estado_material"
              defaultValue={params.get("estado_material") || ""}
            >
              <option value="">{uiText("Todos")}</option>
              <option value="retazo">{uiText("Retazo")}</option>
              <option value="sobrante">{uiText("Sobrante")}</option>
              <option value="usado_aprovechable">
                {uiText("Usado aprovechable")}
              </option>
              <option value="nuevo_sin_uso">{uiText("Nuevo sin uso")}</option>
            </select>
          </label>
          <label>
            {uiText("Frecuencia")}
            <select
              name="frecuencia"
              defaultValue={params.get("frecuencia") || ""}
            >
              <option value="">{uiText("Todas")}</option>
              <option value="puntual">{uiText("Puntual")}</option>
              <option value="recurrente">{uiText("Recurrente")}</option>
            </select>
          </label>
          <label>
            {uiText("Cantidad m\xEDnima")}
            <input
              name="minimo"
              inputMode="decimal"
              pattern="(0|[1-9][0-9]*)(\.[0-9]{1,3})?"
              defaultValue={params.get("minimo") || ""}
            />
          </label>
          <label>
            {uiText("Unidad")}
            <select
              name="unidad_id"
              defaultValue={params.get("unidad_id") || ""}
            >
              <option value="">{uiText("Eleg\xED unidad")}</option>
              {meta.unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre} ({u.codigo})
                </option>
              ))}
            </select>
          </label>
          <label>
            {uiText("Orden")}
            <select
              name="orden"
              defaultValue={params.get("orden") || "reciente"}
            >
              <option value="reciente">{uiText("M\xE1s recientes")}</option>
              <option value="titulo">{uiText("T\xEDtulo")}</option>
            </select>
          </label>
          <div className="material-actions">
            <button className="button">{uiText("Aplicar filtros")}</button>
            <button
              className="button secondary"
              type="button"
              onClick={() => setParams({})}
            >
              {uiText("Limpiar")}
            </button>
          </div>
        </form>
      )}
      {error ? (
        <div role="alert">
          <p>{uiText(error)}</p>
          <button
            className="button secondary"
            onClick={() => retry((v) => v + 1)}
          >
            {uiText("Reintentar")}
          </button>
        </div>
      ) : !data ? (
        <p role="status">{uiText("Cargando materiales\u2026")}</p>
      ) : (
        <>
          <p role="status">
            {data.total}
            {" " +
              uiText(
                "ofertas encontradas. No se convierten cantidades entre unidades.",
              )}
          </p>
          {data.ofertas.length ? (
            <div className="materials-grid">
              {data.ofertas.map((o) => (
                <MaterialCard key={o.id} offer={o} />
              ))}
            </div>
          ) : (
            <div className="material-empty">
              <h2>{uiText("No encontramos materiales con esos filtros")}</h2>
              <p>
                {uiText(
                  "Prob\xE1 otra categor\xEDa o ubicaci\xF3n. Solo aparecen ofertas reales publicadas y disponibles.",
                )}
              </p>
            </div>
          )}
          <div className="material-actions">
            <button
              disabled={data.pagina <= 1}
              onClick={() =>
                setParams((p) => {
                  p.set("pagina", data.pagina - 1);
                  return p;
                })
              }
            >
              {uiText("Anterior")}
            </button>
            <span>
              {uiText("P\xE1gina") + " "}
              {data.pagina}
              {" " + uiText("de") + " "}
              {data.paginas}
            </span>
            <button
              disabled={data.pagina >= data.paginas}
              onClick={() =>
                setParams((p) => {
                  p.set("pagina", data.pagina + 1);
                  return p;
                })
              }
            >
              {uiText("Siguiente")}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
