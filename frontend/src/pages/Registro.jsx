import { uiText } from "../services/i18n.js";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSession } from "../components/SessionProvider";
import { api } from "../services/identity";
import { safeReturn } from "../services/returnTo";
import GoogleAccessButton from "../components/GoogleAccessButton";
import CompanyLocationPicker from "../components/CompanyLocationPicker";
import PolicyDialog from "../components/PolicyDialog";
const provinces = ["San José", "Alajuela", "Cartago", "Heredia", "Guanacaste", "Puntarenas", "Limón"];
export default function Registro({
  google: initialGoogle = null,
  onCancel,
} = {}) {
  const { register, registerGoogle, refresh } = useSession();
  const [google, setGoogle] = useState(initialGoogle);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [policies, setPolicies] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [point, setPoint] = useState(null);
  const [openPolicy, setOpenPolicy] = useState(null);
  const [acceptedPolicies, setAcceptedPolicies] = useState({});
  const [provinces, setProvinces] = useState([]);
  const [cantons, setCantons] = useState([]);
  const [provinceId, setProvinceId] = useState("");
  const [cantonId, setCantonId] = useState("");
  const [attempt, retry] = useState(0);
  const back = safeReturn(params.get("volver"));
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api("/politicas", {
      signal: controller.signal,
    })
      .then((data) => setPolicies(data.politicas))
      .catch((e) => {
        if (e.name !== "AbortError")
          setError("No pudimos cargar las políticas oficiales. Volvé a intentarlo.");
      });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    api("/ubicaciones/provincias").then((data) => setProvinces(data.provincias || [])).catch(() => setError("No pudimos cargar las provincias. VolvÃ© a intentarlo."));
  }, []);
  useEffect(() => {
    setCantonId(""); setCantons([]);
    if (!provinceId) return;
    api(`/ubicaciones/provincias/${provinceId}/cantones`).then((data) => setCantons(data.cantones || [])).catch(() => setError("No pudimos cargar los cantones. VolvÃ© a intentarlo."));
  }, [provinceId]);
  async function submit(event) {
    event.preventDefault();
    if (!policies) return;
    if (!point || !Number.isFinite(point.latitud) || !Number.isFinite(point.longitud) || point.latitud < 8 || point.latitud > 11.5 || point.longitud < -86 || point.longitud > -82) {
      setError("Seleccioná una ubicación válida de Costa Rica en el mapa o escribí las coordenadas.");
      return;
    }
    setBusy(true);
    setError("");
    const f = new FormData(event.currentTarget);
    try {
      await (google ? registerGoogle : register)({
        ...(google ? { credential: google.credential } : {}),
        empresa: {
          nombre: f.get("empresa"),
          sector: f.get("sector"),
          correo_contacto: f.get("correo_contacto"),
          ubicacion_publica: `${f.get("provincia_nombre")}, ${f.get("canton_nombre")}`,
          provincia_id: Number(provinceId),
          canton_id: Number(cantonId),
          direccion_privada: f.get("direccion_privada"),
          latitud_privada: point.latitud,
          longitud_privada: point.longitud,
        },
        usuario: {
          nombre: f.get("nombre"),
          correo: f.get("correo"),
          password: f.get("password"),
        },
        aceptaciones: policies.map((p) => ({
          tipo: p.tipo,
          version: p.version,
          aceptada: f.get(p.tipo) === "on",
        })),
        comunicaciones_opcionales: f.get("comunicaciones") === "on",
      });
      navigate(back, {
        replace: true,
      });
    } catch (e) {
      setError(
        e.status
          ? e.message
          : "No pudimos completar el registro ahora. Intentá de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section identity-page">
      <h1>{uiText("Registr\xE1 tu empresa")}</h1>
      <p>
        {uiText(
          "Cre\xE1 tu cuenta individual de administrador. Podr\xE1s ofrecer y recibir materiales desde la misma empresa.",
        )}
      </p>
      <p className="draft-notice">
        <strong>{uiText("Políticas vigentes:")}</strong>
        {" " +
          uiText(
            "Al registrarte, aceptás los términos y la política de privacidad oficiales de Nuevo Origen.",
          )}
      </p>
      {!google && (
        <GoogleAccessButton
          disabled={busy}
          onCredential={async (credential) => {
            const result = await api("/auth/google/login", {
              method: "POST",
              body: { credential },
            });
            if (result.registro_requerido)
              setGoogle({ credential, perfil: result.perfil });
            else {
              await refresh();
              navigate(back, { replace: true });
            }
          }}
        />
      )}
      {google && (
        <div className="draft-notice">
          <p>
            {uiText(
              "Google confirmó tu correo. Completá los datos de empresa y creá una contraseña propia para confirmar operaciones sensibles.",
            )}
          </p>
          <p>
            {uiText(
              "Si ya tenés cuenta, ingresá con tu contraseña y vinculá Google desde tu perfil.",
            )}
          </p>
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={() => {
              setGoogle(null);
              onCancel?.();
            }}
          >
            {uiText("Volver al registro con contraseña")}
          </button>
        </div>
      )}
      {!policies ? (
        <div role="status">
          {error ? (
            <>
              <p role="alert">{uiText(error)}</p>
              <button className="button" onClick={() => retry(attempt + 1)}>
                {uiText("Reintentar")}
              </button>
            </>
          ) : (
            uiText("Cargando términos y privacidad\u2026")
          )}
        </div>
      ) : (
        <form className="identity-form" onSubmit={submit}>
          <fieldset>
            <legend>{uiText("Tu empresa")}</legend>
            <label>
              {uiText("Nombre de la empresa")}
              <input
                name="empresa"
                required
                maxLength={150}
                autoComplete="organization"
              />
            </label>
            <label>
              {uiText("Sector")}
              <input name="sector" required maxLength={80} />
            </label>
            <label>
              {uiText("Correo de contacto empresarial")}
              <input
                name="correo_contacto"
                type="email"
                required
                maxLength={254}
              />
            </label>
            <label>
              {uiText("Ubicaci\xF3n p\xFAblica aproximada")}
              <select
                name="provincia_id"
                value={provinceId}
                onChange={(event) => setProvinceId(event.target.value)}
                required
                defaultValue=""
              >
                <option value="" disabled>{uiText("Elegí la provincia")}</option>
                {provinces.map((province) => <option key={province.id} value={province.id}>{province.nombre}</option>)}
              </select>
              <input type="hidden" name="provincia_nombre" value={provinces.find((p) => p.id === provinceId)?.nombre || ""} />
            </label>
            <label>
              {uiText("Cantón")}
              <select name="canton_id" required value={cantonId} disabled={!provinceId} onChange={(event) => setCantonId(event.target.value)}>
                <option value="" disabled>{uiText("Elegí el cantón")}</option>
                {cantons.map((canton) => <option key={canton.id} value={canton.id}>{canton.nombre}</option>)}
              </select>
              <input type="hidden" name="canton_nombre" value={cantons.find((c) => c.id === cantonId)?.nombre || ""} />
            </label>
            <label>{uiText("Dirección privada de la empresa")}
              <textarea name="direccion_privada" maxLength={4000} required placeholder={uiText("Escribí una referencia útil para ubicar la empresa. No se mostrará en el catálogo.")} />
            </label>
            <CompanyLocationPicker point={point} onChange={setPoint} />
          </fieldset>
          <fieldset key={google?.perfil.correo || "password"}>
            <legend>{uiText("Tu cuenta de administrador")}</legend>
            <label>
              {uiText("Nombre")}
              <input
                name="nombre"
                defaultValue={google?.perfil.nombre || ""}
                autoComplete="name"
                required
                maxLength={120}
              />
            </label>
            <label>
              {uiText("Correo de acceso")}
              <input
                name="correo"
                defaultValue={google?.perfil.correo || ""}
                readOnly={!!google}
                type="email"
                autoComplete="username"
                required
                maxLength={254}
              />
            </label>
            <label>
              {uiText("Contrase\xF1a")}
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
                aria-describedby="password-help"
              />
            </label>
            <p id="password-help" className="presentation-note">
              {uiText(
                "Al menos 12 caracteres y hasta 72 bytes; algunos caracteres ocupan m\xE1s de un byte.",
              )}
            </p>
          </fieldset>
          <fieldset>
            <legend>{uiText("T\xE9rminos y privacidad")}</legend>
            {policies.map((p) => (
              <label className="check-label" key={p.tipo}>
                <input type="checkbox" name={p.tipo} required checked={!!acceptedPolicies[p.tipo]} onChange={() => setAcceptedPolicies((v) => ({ ...v, [p.tipo]: !v[p.tipo] }))} />
                <span>
                  {p.tipo === "terminos" ? uiText("Acepto los términos") : uiText("Acepto la privacidad")}{" "}
                  <button type="button" className="policy-link" onClick={() => setOpenPolicy(p)}>{uiText("Leer documento")}</button>
                </span>
              </label>
            ))}
            <label className="check-label">
              <input type="checkbox" name="comunicaciones" />
              <span>
                {uiText(
                  "Quiero comunicaciones opcionales. Esta preferencia es voluntaria; no se enviar\xE1n correos en esta etapa.",
                )}
              </span>
            </label>
          </fieldset>
          {error && (
            <p className="form-error" role="alert">
              {uiText(error)}
            </p>
          )}
          <button className="button" disabled={busy}>
            {busy
              ? uiText("Registrando\u2026")
              : uiText("Registrar mi empresa")}
          </button>
        </form>
      )}
      <p>
        {uiText("\xBFYa ten\xE9s cuenta?")}{" "}
        <Link to={"/acceso?volver=" + encodeURIComponent(back)}>
          {uiText("Inici\xE1 sesi\xF3n")}
        </Link>
        .
      </p>
      <PolicyDialog policy={openPolicy} acceptanceRequired onClose={() => setOpenPolicy(null)} onAccept={(tipo) => setAcceptedPolicies((v) => ({ ...v, [tipo]: true }))} />
    </section>
  );
}
