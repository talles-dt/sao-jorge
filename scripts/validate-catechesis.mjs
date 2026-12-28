import fs from "node:fs";
import assert from "node:assert/strict";
const data = JSON.parse(fs.readFileSync(new URL("../private/catechesis-v3.json", import.meta.url), "utf8"));
let count = 0;
for (const version of ["basic-v1", "intermediate-v1", "advanced-v1"]) {
  assert.deepEqual(data[version].map(x => x.number), [1,2,3,4,5,6,7,8]);
  for (const lesson of data[version]) {
    for (const heading of ["## Roteiro de 90 minutos", "## Exposição principal", "## Fontes verificadas para esta aula"])
      assert.ok(lesson.teacher.includes(heading), version + " " + lesson.number + " " + heading);
    assert.ok(lesson.summary && lesson.homily && /^[a-f0-9]{64}$/.test(lesson.source.sha256));
    count++;
  }
}
console.log(count + " roteiros validados.");
