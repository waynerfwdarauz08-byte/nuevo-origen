import { userError } from "./userMessages.js";
const base = (import.meta.env?.VITE_API_URL || "/api").replace(/\/$/, "");
export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
async function jsonBody(response) {
  try {
    return await response.json();
  } catch {
    if (!response.ok) return null;
    throw new ApiError(
      "No pudimos interpretar la respuesta del servicio. Volvé a intentarlo.",
      response.status,
      "INVALID_RESPONSE",
    );
  }
}
export async function api(
  path,
  {
    method = "GET",
    body,
    formData,
    signal,
    responseType = "json",
    timeoutMs = 15000,
  } = {},
) {
  const timeout = AbortSignal.timeout(timeoutMs);
  signal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const target = new URL(base + path, window.location.origin);
  if (target.origin !== window.location.origin)
    throw new ApiError(
      "No pudimos conectar con el servicio. Avisá a la administración.",
      0,
      "API_ORIGIN",
    );
  const headers = { Accept: "application/json" };
  if (method !== "GET") {
    const challenge = await fetch(base + "/auth/csrf", {
      credentials: "same-origin",
      signal,
      headers: { Accept: "application/json" },
    });
    if (!challenge.ok)
      throw new ApiError(
        "No pudimos verificar la solicitud. Volvé a intentarlo.",
        challenge.status,
        "CSRF",
      );
    const challengeBody = await jsonBody(challenge);
    if (
      typeof challengeBody?.csrfToken !== "string" ||
      !/^[a-f0-9]{64}$/.test(challengeBody.csrfToken)
    )
      throw new ApiError(
        "No pudimos verificar la solicitud. Volvé a intentarlo.",
        challenge.status,
        "CSRF",
      );
    headers["X-CSRF-Token"] = challengeBody.csrfToken;
    if (!formData) headers["Content-Type"] = "application/json";
  }
  const response = await fetch(target, {
    method,
    credentials: "same-origin",
    signal,
    headers,
    body: formData || (body === undefined ? undefined : JSON.stringify(body)),
  });
  if (response.status === 204) return null;
  if (
    response.status === 401 &&
    ![
      "/auth/login",
      "/auth/sesion",
      "/auth/google/login",
      "/auth/google/registro",
    ].includes(path)
  )
    window.dispatchEvent(new Event("session-ended"));
  const data =
    response.ok && responseType === "blob"
      ? await response.blob()
      : await jsonBody(response);
  if (!response.ok) {
    throw new ApiError(
      userError(
        data?.error?.code,
        data?.error?.message || "No pudimos completar la solicitud.",
      ),
      response.status,
      data?.error?.code || "HTTP_ERROR",
    );
  }
  return data;
}
