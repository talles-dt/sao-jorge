export type Lesson = { number: number; title: string; teacher: string; summary: string; homily: string;
  source: { file: string; sha256: string } };

export async function findLesson(db: D1Database, version: string, number: number): Promise<Lesson | undefined> {
  if (!["basic-v1", "intermediate-v1", "advanced-v1"].includes(version) ||
      !Number.isInteger(number) || number < 1 || number > 8) return undefined;
  const row = await db.prepare(`SELECT number,title,teacher,summary,homily,source_file,source_sha256
    FROM catechesis_v3_lessons WHERE module_version_id = ? AND number = ?`).bind(version, number)
    .first<{ number: number; title: string; teacher: string; summary: string; homily: string; source_file: string; source_sha256: string }>();
  if (!row) return undefined;
  const { source_file, source_sha256, ...lesson } = row;
  return { ...lesson, source: { file: source_file, sha256: source_sha256 } };
}

export function studentLesson(lesson: Lesson) {
  const { number, title, summary, homily } = lesson;
  return { number, title, summary, homily };
}
