// ☩ São Jorge V2 — Main Cloudflare Worker
// Entry point: HTTP API + Cron trigger
// Refactored from monolithic 500+ line file into modular routes.

import type { Env } from "./lib/types";
import { addBrasiliaDays, checkAdminAuth, corsHeaders, jsonResponse, todayBrasilia } from "./lib/types";
import { runScraper } from "./lib/scraper";
import { handleLiturgicalRoutes } from "./routes/liturgical";
import { handleContentRoutes } from "./routes/content";
import { handleAdminRoutes } from "./routes/admin";
import { handleCatechesisPlatformRoutes } from "./routes/catechesis-platform";
import { handleCatechesisAdminRoutes } from "./routes/catechesis-admin";
import { handleOctoechosRoutes } from "./routes/octoechos";

function isAdminUiPath(path: string): boolean {
  return path === "/admin" || path.startsWith("/admin/") || path.startsWith("/_next/");
}

function cookieValue(request: Request, name: string): string | null {
  const cookies = request.headers.get("Cookie")?.split(";") ?? [];
  const entry = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

async function proxyAdminUi(request: Request, env: Env): Promise<Response> {
  const uiOrigin = env.ADMIN_UI_ORIGIN ?? "";
  if (!uiOrigin.startsWith("https://")) {
    return jsonResponse({ error: "Admin UI is not configured" }, 503, request);
  }

  const incoming = new URL(request.url);
  const target = new URL(`${incoming.pathname}${incoming.search}`, `${uiOrigin}/`);
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("cookie");
  const upstream = await fetch(new Request(target, {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
    redirect: "manual",
  }));
  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("set-cookie");
  responseHeaders.delete("content-security-policy");
  responseHeaders.set("cache-control", "no-store");
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export default {
  // HTTP API
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env.CATECHESIS_WEB_ORIGIN) });
    }

    // Health check
    if (path === "/api/health") {
      return jsonResponse({
        ok: true,
        env: env.ENVIRONMENT,
        date: todayBrasilia(),
      });
    }

    // Serve the protected admin UI through the same Worker hostname as the
    // Access-protected API. This keeps the Access session first-party even
    // while the public website remains hosted on Vercel.
    if (isAdminUiPath(path)) {
      // Bootstrap the UI session through the already Access-protected API
      // route. The validated JWT is copied into a short-lived HttpOnly cookie
      // so nested /admin/* requests are protected by the Worker as well.
      const accessToken = cookieValue(request, "SJ_AdminAccess");
      const authRequest = new Request(request, { headers: new Headers(request.headers) });
      if (!authRequest.headers.has("Cf-Access-Jwt-Assertion") && accessToken) {
        authRequest.headers.set("Cf-Access-Jwt-Assertion", accessToken);
      }
      const auth = await checkAdminAuth(authRequest, env);
      if (!auth) {
        if (path.startsWith("/_next/")) return proxyAdminUi(request, env);
        const login = new URL("/api/admin/catechesis-signups", request.url);
        login.searchParams.set("return_to", new URL(path === "/admin" ? "/admin" : path, request.url).toString());
        return Response.redirect(login.toString(), 303);
      }
      if (auth === "forbidden") return jsonResponse({ error: "Forbidden" }, 403, request);
      return proxyAdminUi(request, env);
    }

    // Route to handlers (order matters — first match wins)
    // 1. Liturgical routes
    const withRequestCors = (response: Response) => {
      const headers = new Headers(response.headers);
      for (const name of ["access-control-allow-origin", "access-control-allow-methods", "access-control-allow-headers", "access-control-allow-credentials", "content-type"]) headers.delete(name);
      for (const [name, value] of Object.entries(corsHeaders(request, env.CATECHESIS_WEB_ORIGIN))) headers.set(name, value);
      return new Response(response.body, { status: response.status, headers });
    };
    const liturgicalResult = await handleLiturgicalRoutes(path, request, env);
    if (liturgicalResult) return withRequestCors(liturgicalResult);

    // 2. Content routes (services, blog, bulletin, catechesis, podcast)
    const contentResult = await handleContentRoutes(path, url, request, env);
    if (contentResult) return withRequestCors(contentResult);

    const catechesisPlatformResult = await handleCatechesisPlatformRoutes(path, url, request, env);
    if (catechesisPlatformResult) return withRequestCors(catechesisPlatformResult);

    // 3. Catechesis operations (same Cloudflare Access policy as admin)
    const catechesisAdminResult = await handleCatechesisAdminRoutes(path, request, env);
    if (catechesisAdminResult) return withRequestCors(catechesisAdminResult);

    // 4. Admin routes
    const adminResult = await handleAdminRoutes(path, request, env);
    if (adminResult) return withRequestCors(adminResult);

    // 5. Octoechos Antioquino (public / session / admin)
    const octoechosResult = await handleOctoechosRoutes(request, env, path);
    if (octoechosResult) return octoechosResult;

    return jsonResponse({ error: "Not found" }, 404);
  },

  // Cron trigger — daily scraper + liturgical tone cache
  async scheduled(
    _event: ScheduledEvent,
    env: Env,
    _ctx: ExecutionContext,
  ): Promise<void> {
    console.log(`[cron] ☩ São Jorge scraper — ${todayBrasilia()}`);
    try {
      await runScraper(env);
      // Atualiza o tom da semana litúrgica no cache de um dia (octoechos:week_tone)
      const today = todayBrasilia();
      const row = await env.DB.prepare(
        `SELECT tone_of_week FROM liturgical_days WHERE date = ? ORDER BY status DESC LIMIT 1`,
      )
        .bind(today)
        .first<{ tone_of_week: number }>();
      const toneId = row?.tone_of_week ?? 1;
      await env.DAY_CACHE.put(
        "octoechos:week_tone",
        JSON.stringify({ toneId, source: "liturgical_days", date: today }),
      );
      // Invalidate ALL date caches (today + next 7 days)
      const [y, m, d] = today.split("-").map(Number);
      for (let i = 0; i < 8; i++) {
        const date = new Date(y, m - 1, d + i);
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
        await env.DAY_CACHE.delete("day:" + dateStr);
      }
    } catch (e: unknown) {
      console.error("[cron] Scraper failed:", (e as Error).message);
    }
  },
};
