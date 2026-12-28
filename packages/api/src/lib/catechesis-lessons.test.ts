import { describe, expect, it, vi } from "vitest";
import { findLesson, studentLesson } from "./catechesis-lessons";

describe("aulas editoriais", () => {
  it("busca a versão e devolve ao aluno somente a síntese e a homilia", async () => {
    const first = vi.fn(async () => ({ number: 1, title: "Aula", teacher: "Roteiro",
      summary: "Síntese", homily: "Homilia", source_file: "origem.md", source_sha256: "abc" }));
    const bind = vi.fn(() => ({ first }));
    const db = { prepare: vi.fn(() => ({ bind })) } as unknown as D1Database;
    const lesson = await findLesson(db, "basic-v1", 1);
    expect(bind).toHaveBeenCalledWith("basic-v1", 1);
    expect(lesson?.source.file).toBe("origem.md");
    expect(studentLesson(lesson!)).toEqual({ number: 1, title: "Aula", summary: "Síntese", homily: "Homilia" });
  });
  it("rejeita versões e números desconhecidos antes de consultar o banco", async () => {
    const prepare = vi.fn();
    const db = { prepare } as unknown as D1Database;
    expect(await findLesson(db, "constructor", 1)).toBeUndefined();
    expect(await findLesson(db, "basic-v1", 9)).toBeUndefined();
    expect(await findLesson(db, "basic-v1", 0)).toBeUndefined();
    expect(prepare).not.toHaveBeenCalled();
  });
});
