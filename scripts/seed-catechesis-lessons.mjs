// Export SQL to a private file or pipe. Never commit the generated SQL.
import fs from "node:fs";
const data = JSON.parse(fs.readFileSync(new URL("../private/catechesis-v3.json", import.meta.url), "utf8"));
const quote = (value) => "'" + String(value).replaceAll("'", "''") + "'";
for (const version of ["basic-v1", "intermediate-v1", "advanced-v1"]) {
  if (data[version]?.length !== 8) throw Error("Versão incompleta");
  for (const lesson of data[version]) {
    if (!lesson.teacher.includes("## Roteiro de 90 minutos") || !lesson.summary || !lesson.homily) throw Error("Aula incompleta");
    const values = [version, lesson.number, lesson.title, lesson.teacher, lesson.summary, lesson.homily,
      lesson.source.file, lesson.source.sha256].map(quote).join(",");
    console.log(`INSERT INTO catechesis_v3_lessons (module_version_id,number,title,teacher,summary,homily,source_file,source_sha256) VALUES (${values}) ON CONFLICT(module_version_id,number) DO UPDATE SET title=excluded.title,teacher=excluded.teacher,summary=excluded.summary,homily=excluded.homily,source_file=excluded.source_file,source_sha256=excluded.source_sha256;`);
  }
}
