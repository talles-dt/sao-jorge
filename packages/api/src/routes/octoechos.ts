// ☩ São Jorge V2 — Octoechos Antioquino routes
// Implements the public, session and admin surface from docs/OCTOECHOS_SPEC.md
// over tables created by migration 009_octoechos_platform.sql.

import { applySrsReview, type SrsQueue, type SrsRating } from "@sao-jorge/shared";
import type { Env } from "../lib/types";
import { checkAdminAuth, jsonResponse } from "../lib/types";

export interface OctoechosEnv {
  DB: D1Database;
  DAY_CACHE: KVNamespace;
  MEDIA: R2Bucket;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

/** ─── Public ─────────────────────────────────────────────────────────────── */

export async function handleOctoechosPublic(
  request: Request,
  env: OctoechosEnv,
  pathname: string,
): Promise<Response | null> {
  if (request.method === "GET" && pathname === "/api/octoechos/today") {
    const cached = await env.DAY_CACHE.get("octoechos:week_tone", "json");
    return json(cached ?? { toneId: 1, apichima: "Ananes", source: "fallback" });
  }

  if (request.method === "GET" && pathname === "/api/octoechos/modules") {
    const { results } = await env.DB.prepare(
      `SELECT id, slug, level, module_number, title, objective, mastery_criterion
       FROM octoechos_modules
       WHERE status = 'published'
       ORDER BY module_number ASC`,
    ).all();
    return json({ modules: results });
  }

  return null;
}

/** ─── Session (first-party cookie) ───────────────────────────────────────── */

async function readSession(env: OctoechosEnv, cookieHeader: string | null) {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)octoechos_session=([^;]+)/);
  if (!match) return null;
  const tokenHash = match[1];
  const session = await env.DB.prepare(
    `SELECT email, expires_at, revoked_at
     FROM octoechos_sessions
     WHERE token_hash = ? AND revoked_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
  )
    .bind(tokenHash)
    .first<{ email: string; expires_at: string; revoked_at: string | null }>();
  if (!session) return null;
  if (new Date(session.expires_at) < new Date()) return null;
  return session;
}

async function requireEnrollment(env: OctoechosEnv, email: string) {
  const enrollment = await env.DB.prepare(
    `SELECT id, email, current_level, base_ni_hz, status
     FROM octoechos_enrollments
     WHERE email = ? AND status = 'active'
     LIMIT 1`,
  )
    .bind(email)
    .first<{ id: string; email: string; current_level: string; base_ni_hz: number; status: string }>();
  return enrollment;
}

export async function handleOctoechosSession(
  request: Request,
  env: OctoechosEnv,
  pathname: string,
): Promise<Response | null> {
  const session = await readSession(env, request.headers.get("cookie"));
  if (!session) {
    return json({ error: "Sessão não encontrada. Faça o login por magic link." }, 401);
  }
  const enrollment = await requireEnrollment(env, session.email);
  if (!enrollment) {
    return json({ error: "Matrícula não encontrada para este e-mail." }, 404);
  }

  // GET /api/octoechos/me
  if (request.method === "GET" && pathname === "/api/octoechos/me") {
    const { results } = await env.DB.prepare(
      `SELECT m.slug, m.module_number, m.title, mp.status, mp.completed_drills_json, mp.updated_at
       FROM octoechos_modules m
       LEFT JOIN octoechos_module_progress mp
         ON mp.module_id = m.id AND mp.enrollment_id = ?
       WHERE m.status = 'published'
       ORDER BY m.module_number ASC`,
    )
      .bind(enrollment.id)
      .all();
    const due = await env.DB.prepare(
      `SELECT card_key, queue, due_at, ease_factor, interval_days, repetitions
       FROM octoechos_srs_cards
       WHERE enrollment_id = ? AND due_at <= CURRENT_TIMESTAMP
       ORDER BY due_at ASC`,
    )
      .bind(enrollment.id)
      .all();
    return json({
      enrollment: {
        id: enrollment.id,
        email: enrollment.email,
        current_level: enrollment.current_level,
        base_ni_hz: enrollment.base_ni_hz,
      },
      progress: results,
      srs_due: due.results,
    });
  }

  // PATCH /api/octoechos/me/progress
  if (request.method === "PATCH" && pathname === "/api/octoechos/me/progress") {
    const body = (await request.json()) as {
      module_id?: string;
      status?: "not_started" | "in_progress" | "completed";
      completed_drills_json?: string;
    };
    if (!body.module_id || !body.status) {
      return json({ error: "module_id e status são obrigatórios." }, 400);
    }
    await env.DB.prepare(
      `INSERT INTO octoechos_module_progress (id, enrollment_id, module_id, status, completed_drills_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(enrollment_id, module_id) DO UPDATE SET
         status = excluded.status,
         completed_drills_json = excluded.completed_drills_json,
         updated_at = excluded.updated_at`,
    )
      .bind(
        crypto.randomUUID(),
        enrollment.id,
        body.module_id,
        body.status,
        body.completed_drills_json ?? "[]",
        new Date().toISOString(),
      )
      .run();
    return json({ ok: true });
  }

  // GET /api/octoechos/srs/due
  if (request.method === "GET" && pathname === "/api/octoechos/srs/due") {
    const { results } = await env.DB.prepare(
      `SELECT card_key, queue, due_at, ease_factor, interval_days, repetitions, last_reviewed_at
       FROM octoechos_srs_cards
       WHERE enrollment_id = ? AND due_at <= CURRENT_TIMESTAMP
       ORDER BY due_at ASC`,
    )
      .bind(enrollment.id)
      .all();
    return json({ due: results });
  }

  // POST /api/octoechos/srs/review
  if (request.method === "POST" && pathname === "/api/octoechos/srs/review") {
    const body = (await request.json()) as { cardKey: string; queue: SrsQueue; rating: SrsRating };
    if (!body.cardKey || !body.queue || !body.rating) {
      return json({ error: "Campos cardKey, queue e rating são obrigatórios." }, 400);
    }
    const existing = await env.DB.prepare(
      `SELECT id, card_key, queue, ease_factor, interval_days, repetitions, due_at, last_reviewed_at
       FROM octoechos_srs_cards
       WHERE enrollment_id = ? AND card_key = ?`,
    )
      .bind(enrollment.id, body.cardKey)
      .first<{
        id: string;
        card_key: string;
        queue: SrsQueue;
        ease_factor: number;
        interval_days: number;
        repetitions: number;
        due_at: string;
        last_reviewed_at: string | null;
      }>();
    const currentState = existing
      ? {
          cardKey: existing.card_key,
          queue: existing.queue,
          easeFactor: existing.ease_factor,
          intervalDays: existing.interval_days,
          repetitions: existing.repetitions,
          dueAt: existing.due_at,
          lastReviewedAt: existing.last_reviewed_at,
        }
      : {
          cardKey: body.cardKey,
          queue: body.queue,
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          dueAt: new Date().toISOString(),
          lastReviewedAt: null,
        };
    const next = applySrsReview(currentState, body.rating);
    const id = existing?.id ?? crypto.randomUUID();
    await env.DB.prepare(
      `INSERT INTO octoechos_srs_cards (id, enrollment_id, card_key, queue, ease_factor, interval_days, repetitions, due_at, last_reviewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(enrollment_id, card_key) DO UPDATE SET
         ease_factor = excluded.ease_factor,
         interval_days = excluded.interval_days,
         repetitions = excluded.repetitions,
         due_at = excluded.due_at,
         last_reviewed_at = excluded.last_reviewed_at`,
    )
      .bind(
        id,
        enrollment.id,
        next.cardKey,
        next.queue,
        next.easeFactor,
        next.intervalDays,
        next.repetitions,
        next.dueAt,
        next.lastReviewedAt,
      )
      .run();
    return json({ card: next });
  }

  // POST /api/octoechos/submissions
  if (request.method === "POST" && pathname === "/api/octoechos/submissions") {
    const form = await request.formData();
    const level = form.get("level") as string;
    const milestoneKey = form.get("milestone_key") as string;
    const audio = form.get("audio") as File | null;
    if (!level || !milestoneKey || !audio) {
      return json({ error: "level, milestone_key e audio são obrigatórios." }, 400);
    }
    const submissionId = crypto.randomUUID();
    const r2Key = `octoechos/submissions/${enrollment.id}/${submissionId}.webm`;
    const arrayBuffer = await audio.arrayBuffer();
    await env.MEDIA.put(r2Key, arrayBuffer);
    await env.DB.prepare(
      `INSERT INTO octoechos_submissions (id, enrollment_id, level, milestone_key, r2_key, duration_seconds, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NULL, 'pending', ?, ?)`,
    )
      .bind(submissionId, enrollment.id, level, milestoneKey, r2Key, new Date().toISOString(), new Date().toISOString())
      .run();
    return json({ id: submissionId, r2_key: r2Key, status: "pending" }, 201);
  }

  return null;
}

/** ─── Admin (parish-admin / Bearer token) ───────────────────────────────── */

export async function handleOctoechosAdmin(
  request: Request,
  env: OctoechosEnv,
  pathname: string,
): Promise<Response | null> {
  if (!pathname.startsWith("/api/admin/octoechos/")) return null;

  const auth = await checkAdminAuth(request, env as Env);
  if (!auth || auth === "forbidden") {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  // GET /api/admin/octoechos/submissions
  if (request.method === "GET" && pathname === "/api/admin/octoechos/submissions") {
    const url = new URL(request.url);
    const status = url.searchParams.get("status") ?? "pending";
    const { results } = await env.DB.prepare(
      `SELECT s.id, s.enrollment_id, e.email, s.level, s.milestone_key, s.r2_key, s.status, s.reviewer_notes, s.created_at
       FROM octoechos_submissions s
       JOIN octoechos_enrollments e ON e.id = s.enrollment_id
       WHERE s.status = ?
       ORDER BY s.created_at DESC`,
    )
      .bind(status)
      .all();
    return json({ submissions: results });
  }

  // PATCH /api/admin/octoechos/submissions/:id
  if (request.method === "PATCH" && /^\/api\/admin\/octoechos\/submissions\/[^/]+$/.test(pathname)) {
    const id = pathname.split("/").pop()!;
    const body = (await request.json()) as { status: "approved" | "needs_revision"; reviewer_notes?: string };
    if (!body.status) {
      return json({ error: "status é obrigatório (approved | needs_revision)." }, 400);
    }
    const now = new Date().toISOString();
    const submission = await env.DB.prepare(
      `SELECT enrollment_id, level, milestone_key, status FROM octoechos_submissions WHERE id = ?`,
    )
      .bind(id)
      .first<{ enrollment_id: string; level: string; milestone_key: string; status: string }>();
    if (!submission) {
      return json({ error: "Submissão não encontrada." }, 404);
    }
    await env.DB.prepare(
      `UPDATE octoechos_submissions
       SET status = ?, reviewer_notes = ?, reviewed_by = 'admin', reviewed_at = ?, updated_at = ?
       WHERE id = ?`,
    )
      .bind(body.status, body.reviewer_notes ?? null, now, now, id)
      .run();

    // Ao aprovar um marco de certificação, promove o nível do aluno
    if (body.status === "approved" && submission.status !== "approved") {
      const levelOrder: Record<string, number> = { reader: 1, cantor_functional: 2, cantor_autonomous: 3 };
      const enrollment = await env.DB.prepare(
        `SELECT current_level FROM octoechos_enrollments WHERE id = ?`,
      )
        .bind(submission.enrollment_id)
        .first<{ current_level: string }>();
      if (enrollment && levelOrder[submission.level]! > (levelOrder[enrollment.current_level] ?? 0)) {
        await env.DB.prepare(
          `UPDATE octoechos_enrollments SET current_level = ?, updated_at = ? WHERE id = ?`,
        )
          .bind(submission.level, now, submission.enrollment_id)
          .run();
      }
    }
    return json({ ok: true, id, status: body.status });
  }

  return null;
}

/** ─── Router ─────────────────────────────────────────────────────────────── */

export async function handleOctoechosRoutes(
  request: Request,
  env: OctoechosEnv,
  pathname: string,
): Promise<Response | null> {
  // Public
  const publicResult = await handleOctoechosPublic(request, env, pathname);
  if (publicResult) return publicResult;

  // Session-protected
  const sessionResult = await handleOctoechosSession(request, env, pathname);
  if (sessionResult) return sessionResult;

  // Admin
  const adminResult = await handleOctoechosAdmin(request, env, pathname);
  if (adminResult) return adminResult;

  return null;
}
