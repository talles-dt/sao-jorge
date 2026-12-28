import type { OctoechosLevel } from '@sao-jorge/shared';

export interface CertificationEnv {
  DB: D1Database;
  MEDIA: R2Bucket;
}

const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME = new Set(['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg']);
const ALLOWED_LEVELS = new Set<OctoechosLevel>(['reader', 'cantor_functional', 'cantor_autonomous']);

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

/**
 * POST /api/octoechos/submissions (aluno autenticado via cookie first-party)
 */
export async function handleCreateSubmission(
  request: Request,
  env: CertificationEnv,
  enrollmentId: string
): Promise<Response> {
  const form = await request.formData();
  const level = String(form.get('level') ?? '') as OctoechosLevel;
  const milestoneKey = String(form.get('milestoneKey') ?? '').trim();
  const durationSeconds = Number(form.get('durationSeconds') ?? 0) || null;
  const file = form.get("audio");

  if (!ALLOWED_LEVELS.has(level) || !milestoneKey) {
    return json({ error: "level e milestoneKey válidos são obrigatórios." }, 400);
  }
  if (!(file && typeof (file as unknown as File).arrayBuffer === "function")) {
    return json({ error: 'Arquivo de áudio (campo "audio") é obrigatório.' }, 400);
  }
  const audioFile = file as unknown as File;
  const baseMime = audioFile.type.split(";")[0].trim().toLowerCase();
  if (!ALLOWED_MIME.has(baseMime)) {
    return json({ error: `Formato de áudio não suportado: ${audioFile.type}` }, 415);
  }
  if (audioFile.size <= 0 || audioFile.size > MAX_AUDIO_BYTES) {
    return json({ error: "Áudio deve ter entre 1 byte e 15 MB." }, 413);
  }

  const submissionId = crypto.randomUUID();
  const ext = baseMime === "audio/mpeg" ? "mp3" : baseMime === "audio/mp4" ? "m4a" : baseMime === "audio/ogg" ? "ogg" : "webm";
  const r2Key = `octoechos/submissions/${enrollmentId}/${submissionId}.${ext}`;

  await env.MEDIA.put(r2Key, await audioFile.arrayBuffer(), {
    httpMetadata: { contentType: baseMime },
    customMetadata: { enrollmentId, level, milestoneKey },
  });

  await env.DB.prepare(
    `INSERT INTO octoechos_submissions (id, enrollment_id, level, milestone_key, r2_key, duration_seconds, status)
     VALUES (?, ?, ?, ?, ?, ?, 'pending')`
  ).bind(submissionId, enrollmentId, level, milestoneKey, r2Key, durationSeconds).run();

  return json({ id: submissionId, r2Key, status: 'pending' }, 201);
}

/**
 * GET /api/octoechos/submissions (aluno autenticado)
 */
export async function handleListMySubmissions(env: CertificationEnv, enrollmentId: string): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT id, level, milestone_key, r2_key, duration_seconds, status, reviewer_notes, reviewed_at, created_at
     FROM octoechos_submissions
     WHERE enrollment_id = ?
     ORDER BY created_at DESC`
  ).bind(enrollmentId).all();
  return json({ submissions: results });
}

/**
 * GET /api/admin/octoechos/submissions (protegido por parish-admin / Cloudflare Access)
 */
export async function handleAdminListSubmissions(env: CertificationEnv): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT s.id, s.enrollment_id, e.full_name, e.email, e.current_level,
            s.level, s.milestone_key, s.r2_key, s.duration_seconds,
            s.status, s.reviewer_notes, s.reviewed_by, s.reviewed_at, s.created_at
     FROM octoechos_submissions s
     JOIN octoechos_enrollments e ON e.id = s.enrollment_id
     ORDER BY CASE s.status WHEN 'pending' THEN 0 WHEN 'needs_revision' THEN 1 ELSE 2 END, s.created_at DESC`
  ).all();
  return json({ submissions: results });
}

/**
 * GET /api/admin/octoechos/submissions/:id/audio (stream autenticado do R2)
 */
export async function handleAdminStreamAudio(env: CertificationEnv, submissionId: string): Promise<Response> {
  const row = await env.DB.prepare(`SELECT r2_key FROM octoechos_submissions WHERE id = ?`)
    .bind(submissionId)
    .first<{ r2_key: string }>();
  if (!row) return json({ error: 'Submissão não encontrada.' }, 404);

  const obj = await env.MEDIA.get(row.r2_key);
  if (!obj) return json({ error: 'Áudio não encontrado no R2.' }, 404);

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('Cache-Control', 'private, max-age=300');
  return new Response(obj.body, { headers });
}

/**
 * PATCH /api/admin/octoechos/submissions/:id (aprova/revisa e promove nível no D1)
 */
export async function handleAdminReviewSubmission(
  request: Request,
  env: CertificationEnv,
  submissionId: string,
  reviewerEmail: string
): Promise<Response> {
  const body = (await request.json()) as { status: 'approved' | 'needs_revision'; reviewerNotes?: string };
  if (body.status !== 'approved' && body.status !== 'needs_revision') {
    return json({ error: 'status deve ser "approved" ou "needs_revision".' }, 400);
  }

  const sub = await env.DB.prepare(
    `SELECT id, enrollment_id, level FROM octoechos_submissions WHERE id = ?`
  ).bind(submissionId).first<{ id: string; enrollment_id: string; level: OctoechosLevel }>();

  if (!sub) return json({ error: 'Submissão não encontrada.' }, 404);

  const now = new Date().toISOString();
  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `UPDATE octoechos_submissions
       SET status = ?, reviewer_notes = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?
       WHERE id = ?`
    ).bind(body.status, body.reviewerNotes ?? null, reviewerEmail, now, now, submissionId),
  ];

  if (body.status === 'approved') {
    statements.push(
      env.DB.prepare(
        `UPDATE octoechos_enrollments
         SET current_level = ?, updated_at = ?
         WHERE id = ?`
      ).bind(sub.level, now, sub.enrollment_id)
    );
  }

  await env.DB.batch(statements);
  return json({ id: submissionId, status: body.status, promotedTo: body.status === 'approved' ? sub.level : null });
}
