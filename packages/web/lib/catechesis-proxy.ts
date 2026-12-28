// Pages and the Worker share a first-party session through this restricted proxy.
const worker = "https://sao-jorge-api.talles-f1e.workers.dev";
const publicRoute = /^\/api\/catechesis-platform\/(modules|cohorts\/open|applications|auth\/(request|verify)|me|lessons\/[a-z0-9-]+\/\d+|meetings\/[a-zA-Z0-9-]+\/(live|recording))$/;
const adminRoute = /^\/api\/admin\/catechesis-platform(?:\/(cohorts|applications\/[a-zA-Z0-9-]+\/(approve|reject)|meetings\/[a-zA-Z0-9-]+|lessons\/[a-z0-9-]+\/\d+))?$/;

export async function proxyCatechesis(request: Request, upstream = fetch, localOrigin?: string): Promise<Response> {
  const url = new URL(request.url);
  const admin = adminRoute.test(url.pathname);
  if ((!admin && !publicRoute.test(url.pathname)) || !["GET", "POST", "PUT"].includes(request.method)) {
    return Response.json({ error: "Rota indisponível." }, { status: 404 });
  }
  if (request.method !== "GET" && request.headers.get("Origin") !== url.origin) {
    return Response.json({ error: "Origem inválida." }, { status: 403 });
  }
  const headers = new Headers();
  const contentType = request.headers.get("Content-Type");
  if (contentType) headers.set("Content-Type", contentType);
  const cookie = request.headers.get("Cookie")?.split(";").map(x => x.trim())
    .find(x => x.startsWith("SJ_CatechesisSession="));
  if (cookie && !admin) headers.set("Cookie", cookie);
  const assertion = request.headers.get("Cf-Access-Jwt-Assertion");
  if (admin && assertion) headers.set("Cf-Access-Jwt-Assertion", assertion);
  try {
    const target = url.hostname === "localhost" || url.hostname === "127.0.0.1"
      ? (localOrigin === "http://127.0.0.1:8789" ? localOrigin : worker) : worker;
    const response = await upstream(target + url.pathname, {
      method: request.method, headers, redirect: "manual",
      body: request.method === "GET" ? undefined : await request.text(),
    });
    if (response.status >= 300 && response.status < 400) {
      return Response.json({ error: "Autenticação da equipe necessária." }, { status: 401 });
    }
    const resultHeaders = new Headers({ "Content-Type": response.headers.get("Content-Type") ?? "application/json",
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
    const setCookie = response.headers.get("Set-Cookie");
    if (!admin && setCookie?.startsWith("SJ_CatechesisSession=")) resultHeaders.set("Set-Cookie", setCookie);
    return new Response(response.body, { status: response.status, headers: resultHeaders });
  } catch (error) {
    console.error("[catechesis-proxy] upstream failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "Serviço temporariamente indisponível." }, { status: 502 });
  }
}
