import { applySrsReview, type SrsQueue, type SrsRating } from '@sao-jorge/shared';

export interface OctoechosEnv {
  DB: D1Database;
  DAY_CACHE: KVNamespace;
  MEDIA: R2Bucket;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

/**
 * Blueprint de handlers do Worker para o namespace /api/octoechos/* e /api/admin/octoechos/*.
 * Conectar ao middleware de sessão first-party (octoechos_sessions) e ao guard parish-admin (Cloudflare Access / jose).
 */
export async function handleOctoechosPublic(request: Request, env: OctoechosEnv, pathname: string): Promise<Response | null> {
  if (request.method === 'GET' && pathname === '/api/octoechos/today') {
    const cached = await env.DAY_CACHE.get('octoechos:week_tone', 'json');
    return json(cached ?? { toneId: 1, apichima: 'Ananes', source: 'fallback' });
  }

  if (request.method === 'GET' && pathname === '/api/octoechos/modules') {
    const { results } = await env.DB.prepare(
      `SELECT id, slug, level, module_number, title, objective, mastery_criterion
       FROM octoechos_modules
       WHERE status = 'published'
       ORDER BY module_number ASC`
    ).all();
    return json({ modules: results });
  }

  return null;
}

export async function handleOctoechosReview(
  request: Request,
  env: OctoechosEnv,
  enrollmentId: string
): Promise<Response> {
  const body = (await request.json()) as { cardKey: string; queue: SrsQueue; rating: SrsRating };
  if (!body.cardKey || !body.queue || !body.rating) {
    return json({ error: 'Campos cardKey, queue e rating são obrigatórios.' }, 400);
  }

  const existing = await env.DB.prepare(
    `SELECT id, card_key, queue, ease_factor, interval_days, repetitions, due_at, last_reviewed_at
     FROM octoechos_srs_cards
     WHERE enrollment_id = ? AND card_key = ?`
  ).bind(enrollmentId, body.cardKey).first<{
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
       last_reviewed_at = excluded.last_reviewed_at`
  ).bind(
    id,
    enrollmentId,
    next.cardKey,
    next.queue,
    next.easeFactor,
    next.intervalDays,
    next.repetitions,
    next.dueAt,
    next.lastReviewedAt
  ).run();

  return json({ card: next });
}
