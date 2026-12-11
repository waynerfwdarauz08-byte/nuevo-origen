import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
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
  const isPlatformAdmin = !session.empresa && session.permisos.includes("plataforma.configurar");
  const canManageCompanyDocuments = Boolean(session.empresa && session.permisos.includes("documentos.gestionar_acceso"));
  const canUseDrive = isPlatformAdmin || canManageCompanyDocuments;
  const [driveStatus, setDriveStatus] = useState(null);
  const [driveFiles, setDriveFiles] = useState([]);
  const [driveCompanies, setDriveCompanies] = useState([]);
  const [driveTarget, setDriveTarget] = useState("plataforma");
  const [driveFolder, setDriveFolder] = useState("");
  const [driveFileId, setDriveFileId] = useState("");
  const [driveTitle, setDriveTitle] = useState("");
  const [driveVersion, setDriveVersion] = useState("1.0");
  const [driveCategory, setDriveCategory] = useState("ficha");
  const [driveError, setDriveError] = useState("");
  const [driveNotice, setDriveNotice] = useState("");
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveReload, setDriveReload] = useState(0);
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
  useEffect(() => {
    if (!canUseDrive) return;
    const controller = new AbortController();
    setDriveError("");
    api("/drive/estado", { signal: controller.signal })
      .then(setDriveStatus)
      .catch((e) => { if (!controller.signal.aborted) setDriveError(e.message || "No pudimos consultar Drive."); });
    if (isPlatformAdmin) api("/drive/empresas", { signal: controller.signal })
      .then((r) => setDriveCompanies(r.empresas || []))
      .catch((e) => { if (!controller.signal.aborted) setDriveError(e.message || "No pudimos consultar las empresas."); });
    return () => controller.abort();
  }, [canUseDrive, isPlatformAdmin, driveReload]);
  useEffect(() => {
    if (!canUseDrive || !driveStatus?.conectado || !driveStatus?.carpeta_configurada || (session.empresa ? ambit !== "empresa" : ambit !== "plataforma")) {
      setDriveFiles([]);
      return;
    }
    const controller = new AbortController();
    api("/drive/archivos", { signal: controller.signal })
      .then((r) => setDriveFiles(r.archivos || []))
      .catch((e) => { if (!controller.signal.aborted) setDriveError(e.message || "No pudimos leer la carpeta de Drive."); });
    return () => controller.abort();
  }, [canUseDrive, driveStatus, ambit, session.empresa]);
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
  async function saveDriveFolder(event) {
    event.preventDefault(); setDriveBusy(true); setDriveError(""); setDriveNotice("");
    try {
      const body = { carpeta_id: driveFolder.trim() };
      if (driveTarget !== "plataforma") body.empresa_id = Number(driveTarget);
      const result = await api("/drive/carpetas", { method: "POST", body });
      setDriveNotice("Carpeta verificada con la cuenta de servicio y asignada al ámbito seleccionado.");
      setDriveFolder(""); setDriveReload((v) => v + 1);
    } catch (e) { setDriveError(e.message || "No pudimos asignar la carpeta."); }
    finally { setDriveBusy(false); }
  }
  async function importDriveFile(event) {
    event.preventDefault(); setDriveBusy(true); setDriveError(""); setDriveNotice("");
    try {
      await api("/drive/importar", { method: "POST", body: { archivo_id: driveFileId, titulo: driveTitle.trim(), version: driveVersion.trim(), categoria: driveCategory }, timeoutMs: 130000 });
      setDriveNotice("Documento de Drive registrado como borrador. Revisalo y aprobalo antes de que Nori lo consulte.");
      retry((v) => v + 1); setDriveReload((v) => v + 1);
    } catch (e) { setDriveError(e.message || "No pudimos importar el documento."); }
    finally { setDriveBusy(false); }
  }
  async function syncDrive() {
    setDriveBusy(true); setDriveError(""); setDriveNotice("");
    try {
      const result = await api("/drive/sincronizar", { method: "POST", body: {} });
      setDriveNotice(uiText("Sincronización lista: {p0} nuevos, {p1} modificados, {p2} eliminados y {p3} sin cambios. Los nuevos y modificados requieren revisión.", {
        p0: result.nuevos, p1: result.modificados, p2: result.eliminados, p3: result.sin_cambios,
      }));
      setDriveReload((v) => v + 1);
      retry((v) => v + 1);
    } catch (e) { setDriveError(e.message || "No pudimos sincronizar esta carpeta de Drive."); }
    finally { setDriveBusy(false); }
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
      {canUseDrive && (
        <details className="documents-drive">
          <summary>{uiText("Google Drive para documentos de Nori")}</summary>
          <p>{uiText("Google Drive es la biblioteca original. El backend usa una cuenta de servicio de solo lectura para sincronizar metadatos y leer los archivos autorizados. Los documentos nuevos o modificados se registran como borradores; deben revisarse y aprobarse antes de indexarse para Nori. No se escribe ni elimina nada en Drive.")}</p>
          {driveError && <p role="alert" className="form-error">{uiText(driveError)}</p>}
          {driveNotice && <p role="status" className="documents-notice">{uiText(driveNotice)}</p>}
          <p className="documents-drive-status" role="status">
            {driveStatus ? `${uiText("Cuenta de servicio")}: ${driveStatus.configurado ? (driveStatus.cuenta_servicio || uiText("configurada")) : uiText("no configurada")} · ${uiText("Carpeta de este ámbito")}: ${driveStatus.carpeta_configurada ? uiText("asignada") : uiText("sin asignar")}${driveStatus.ultima_sincronizacion ? ` · ${uiText("Última sincronización")}: ${new Date(driveStatus.ultima_sincronizacion).toLocaleString()}` : ""}` : uiText("Consultando estado de Drive…")}
          </p>
          {isPlatformAdmin && (
            <div className="documents-drive-admin">
              <form className="identity-form" onSubmit={saveDriveFolder}>
                <label>{uiText("Ámbito de la carpeta")}
                  <select value={driveTarget} onChange={(e) => setDriveTarget(e.target.value)}>
                    <option value="plataforma">{uiText("Documentos globales de Nuevo Origen")}</option>
                    {driveCompanies.map((company) => <option key={company.id} value={company.id}>{uiText("Carpeta privada de")}: {company.nombre}</option>)}
                  </select>
                </label>
                <label>{uiText("ID de carpeta de Google Drive")}
                  <input value={driveFolder} onChange={(e) => setDriveFolder(e.target.value)} minLength={10} maxLength={100} required autoComplete="off" />
                </label>
                <p>{uiText("Compartí esta carpeta de Drive con el correo de cuenta de servicio indicado, como Lector. La administración de plataforma asigna una carpeta a cada ámbito; la aplicación limita el listado al ámbito de la sesión.")}</p>
                <button type="submit" className="button button--primary" disabled={driveBusy || !driveStatus?.configurado}>{driveBusy ? uiText("Guardando…") : uiText("Verificar y asignar carpeta")}</button>
              </form>
            </div>
          )}
          {((session.empresa && ambit === "empresa") || (isPlatformAdmin && ambit === "plataforma")) && driveStatus?.configurado && driveStatus?.carpeta_configurada && (
            <div className="documents-drive-import">
              <h2>{uiText("Sincronizar documentos desde Drive")}</h2>
              <p>{uiText("La sincronización revisa archivos nuevos, cambios y eliminaciones. Un cambio o retiro invalida la versión anterior; las versiones nuevas requieren aprobación antes de volver al índice.")}</p>
              <button type="button" className="button button--primary" disabled={driveBusy} onClick={syncDrive}>{driveBusy ? uiText("Sincronizando…") : uiText("Sincronizar ahora")}</button>
              {driveFiles.length ? (
                <form className="identity-form" onSubmit={importDriveFile}>
                  <label>{uiText("Archivo")}
                    <select value={driveFileId} onChange={(e) => { const id = e.target.value; setDriveFileId(id); const file = driveFiles.find((f) => f.id === id); if (file) setDriveTitle(file.name.replace(/\.[^.]+$/, "")); }} required>
                      <option value="">{uiText("Seleccioná un documento")}</option>
                      {driveFiles.map((file) => <option key={file.id} value={file.id}>{file.nombre} · {uiText(file.estado_sincronizacion)}</option>)}
                    </select>
                  </label>
                  <label>{uiText("Título")}
                    <input value={driveTitle} onChange={(e) => setDriveTitle(e.target.value)} minLength={3} maxLength={180} required />
                  </label>
                  <label>{uiText("Versión")}
                    <input value={driveVersion} onChange={(e) => setDriveVersion(e.target.value)} maxLength={40} required />
                  </label>
                  <label>{uiText("Tipo")}
                    <select value={driveCategory} onChange={(e) => setDriveCategory(e.target.value)}>
                      <option value="ficha">{uiText("Ficha de material")}</option>
                      <option value="guia">{uiText("Guía de aprovechamiento")}</option>
                      {isPlatformAdmin && <option value="politica">{uiText("Política")}</option>}
                    </select>
                  </label>
                  <button type="submit" className="button button--primary" disabled={driveBusy || !driveFileId}>{driveBusy ? uiText("Leyendo Drive…") : uiText("Agregar al índice como borrador")}</button>
                </form>
              ) : <p>{uiText("Sincronizá la carpeta para detectar archivos PDF, Word, texto o Documentos de Google.")}</p>}
            </div>
          )}
          {!isPlatformAdmin && session.empresa && !driveStatus?.carpeta_configurada && <p>{uiText("La administración de plataforma todavía no asignó una carpeta de Drive para esta empresa.")}</p>}
        </details>
      )}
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
