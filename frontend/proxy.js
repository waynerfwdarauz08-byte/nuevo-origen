import { rewrite, ipAddress } from "@vercel/functions";
export const config = {
  // Uploads use ordinary CDN rewrites to preserve the application's 5 MiB
  // allowance. They still require backend session, CSRF and user rate limits.
  matcher: [
    "/api/((?!documentos/?$|ofertas/[0-9]+/fotos/?$|entregas/[0-9]+/evidencias/?$).*)",
  ],
};
export default function proxy(request) {
  let origin;
  try {
    origin = new URL(process.env.API_BACKEND_ORIGIN);
    if (
      origin.protocol !== "https:" ||
      !/^[a-z0-9-]+\.onrender\.com$/.test(origin.hostname) ||
      origin.port ||
      origin.username ||
      origin.password ||
      origin.pathname !== "/" ||
      origin.search ||
      origin.hash ||
      !/^[a-f0-9]{64,128}$/i.test(process.env.PROXY_SHARED_SECRET || "")
    )
      throw Error();
  } catch {
    return Response.json(
      {
        error: {
          code: "DEPLOYMENT_CONFIGURATION",
          message:
            "El servicio no está configurado. Avisá a la administración.",
        },
      },
      { status: 503 },
    );
  }
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/"))
    return new Response(null, { status: 404 });
  const headers = new Headers(request.headers);
  headers.set("X-NO-Proxy-Key", process.env.PROXY_SHARED_SECRET);
  headers.set("X-NO-Client-IP", ipAddress(request) || "");
  headers.delete("x-middleware-subrequest");
  return rewrite(new URL(url.pathname + url.search, origin), {
    request: { headers },
    headers: { "Cache-Control": "private, no-store" },
  });
}
