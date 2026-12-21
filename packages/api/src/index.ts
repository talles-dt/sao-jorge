// ☩ São Jorge V2 — Main Cloudflare Worker
// Entry point: HTTP API + Cron trigger
// Refactored from monolithic 500+ line file into modular routes.

import type { Env } from "./lib/types";
import { corsHeaders, jsonResponse, todayBrasilia } from "./lib/types";
import { runScraper } from "./lib/scraper";
import { handleLiturgicalRoutes } from "./routes/liturgical";
import { handleContentRoutes } from "./routes/content";
import { handleAdminRoutes } from "./routes/admin";
import { handleOctoechosRoutes } from "./routes/octoechos";

export default {
  // HTTP API
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    // Health check
    if (path === "/api/health") {
      return jsonResponse({
        ok: true,
        env: env.ENVIRONMENT,
        date: todayBrasilia(),
      });
    }

    // Route to handlers (order matters — first match wins)
    // 1. Liturgical routes
    const liturgicalResult = await handleLiturgicalRoutes(path, request, env);
    if (liturgicalResult) return liturgicalResult;

    // 2. Content routes (services, blog, bulletin, catechesis, podcast)
    const contentResult = await handleContentRoutes(path, url, request, env);
    if (contentResult) return contentResult;

    // 3. Admin routes
    const adminResult = await handleAdminRoutes(path, request, env);
    if (adminResult) return adminResult;

    // 4. Octoechos Antioquino (public / session / admin)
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
