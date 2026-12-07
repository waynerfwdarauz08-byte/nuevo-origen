import { useEffect, useRef, useState } from "react";
import { api } from "../services/identity";
import { uiText, useLanguage } from "../services/i18n.js";
let sdk;
function loadSdk() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!sdk)
    sdk = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.referrerPolicy = "strict-origin-when-cross-origin";
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        sdk = null;
        reject(new Error("sdk"));
      };
      const timer = setTimeout(fail, 10000);
      script.onload = () => {
        clearTimeout(timer);
        if (window.google?.accounts?.id) resolve();
        else fail();
      };
      script.onerror = fail;
      document.head.appendChild(script);
    });
  return sdk;
}
export default function GoogleSignIn({
  onCredential,
  purpose = "acceso",
  disabled = false,
}) {
  const language = useLanguage();
  const [enabled, setEnabled] = useState(false),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0);
  const target = useRef(null),
    callback = useRef(onCredential),
    blocked = useRef(disabled),
    processing = useRef(false);
  callback.current = onCredential;
  blocked.current = disabled;
  useEffect(() => {
    const c = new AbortController();
    api("/auth/google/config", { signal: c.signal })
      .then((v) => {
        if (!c.signal.aborted) setEnabled(v.habilitado === true);
      })
      .catch(() => {});
    return () => c.abort();
  }, []);
  useEffect(() => {
    if (!enabled) return;
    const c = new AbortController();
    let timer;
    setReady(false);
    setError("");
    const node = target.current;
    node?.replaceChildren();
    async function prepare() {
      try {
        await loadSdk();
        if (c.signal.aborted) return;
        const challenge = await api(
          purpose === "vincular"
            ? "/mi-cuenta/google/desafio"
            : "/auth/google/desafio",
          { method: "POST", body: {}, signal: c.signal },
        );
        if (c.signal.aborted) return;
        window.google.accounts.id.initialize({
          client_id: challenge.client_id,
          nonce: challenge.nonce,
          auto_select: false,
          color_scheme: "light",
          ux_mode: "popup",
          callback: async (response) => {
            if (c.signal.aborted || processing.current || blocked.current)
              return;
            processing.current = true;
            setBusy(true);
            setError("");
            try {
              await callback.current(response.credential);
            } catch (e) {
              if (!c.signal.aborted) {
                setReady(false);
                node?.replaceChildren();
                setError(
                  e.status
                    ? e.message
                    : "No pudimos conectar con Google. Volvé a intentarlo.",
                );
              }
            } finally {
              processing.current = false;
              if (!c.signal.aborted) setBusy(false);
            }
          },
        });
        window.google.accounts.id.renderButton(node, {
          type: "standard",
          theme: "outline",
          shape: "rectangular",
          size: "large",
          text: "signin_with",
          locale: language,
          logo_alignment: "left",
          width: Math.max(
            200,
            Math.min(400, Math.floor(node.clientWidth || 280)),
          ),
        });
        setReady(true);
        timer = setTimeout(() => {
          if (!processing.current) retry((v) => v + 1);
        }, 540000);
      } catch (e) {
        if (!c.signal.aborted)
          setError(
            e.status
              ? e.message
              : "No pudimos conectar con Google. Volvé a intentarlo.",
          );
      }
    }
    prepare();
    return () => {
      c.abort();
      clearTimeout(timer);
      node?.replaceChildren();
    };
  }, [enabled, purpose, language, attempt]);
  if (!enabled) return null;
  return (
    <div className="google-access" aria-busy={busy || (!ready && !error)}>
      <div
        ref={target}
        className="google-access__button"
        inert={busy || disabled ? true : undefined}
      />
      {!ready && !error && (
        <p className="presentation-note" role="status">
          {uiText("Preparando acceso con Google…")}
        </p>
      )}
      {busy && <p role="status">{uiText("Ingresando…")}</p>}
      {error && (
        <div>
          <p role="alert" className="form-error">
            {uiText(error)}
          </p>
          <button
            type="button"
            className="button secondary"
            disabled={busy || disabled}
            onClick={() => retry((v) => v + 1)}
          >
            {uiText("Reintentar Google")}
          </button>
        </div>
      )}
      {purpose === "acceso" && (
        <div className="auth-divider">
          <span>{uiText("o usá tu correo")}</span>
        </div>
      )}
    </div>
  );
}
