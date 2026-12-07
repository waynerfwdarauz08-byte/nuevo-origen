import { useId, useState } from "react";
import { uiText } from "../services/i18n.js";
export default function PasswordField({ label, ...props }) {
  const id = useId(),
    [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <label htmlFor={id}>{uiText(label)}</label>
      <div className="password-control">
        <input {...props} id={id} type={visible ? "text" : "password"} />
        <button
          type="button"
          className="password-toggle"
          aria-label={uiText(
            visible ? "Ocultar contraseña" : "Mostrar contraseña",
          )}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
          disabled={props.disabled}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="m3 3 18 18" />}
          </svg>
        </button>
      </div>
    </div>
  );
}
