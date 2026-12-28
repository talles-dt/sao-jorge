// Run only against the local Wrangler Worker and Pages dev servers on ports 8789/8790.
import { execFileSync } from "node:child_process";
import { randomUUID, createHash, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const state = "/tmp/sao-catechesis-pilot-state";
const wrangler = new URL("../node_modules/.bin/wrangler", import.meta.url).pathname;
const cwd = new URL("../packages/api", import.meta.url).pathname;
const sql = (command) => execFileSync(wrangler, ["d1", "execute", "sao-jorge-db", "--local", "--persist-to", state, "--command", command, "--json"], { cwd, stdio: "pipe" });
const base = "http://localhost:8790/api/catechesis-platform";
const id = randomUUID(), email = `pilot-${id}@example.invalid`;
const now = Date.now(), iso = n => new Date(n).toISOString();
async function call(path, options = {}) {
  return fetch(base + path, { ...options, headers: { Origin: "http://localhost:8790", "Content-Type": "application/json", ...options.headers } });
}
const post = (path, data) => call(path, { method: "POST", body: JSON.stringify(data) });
assert.equal((await call("/modules")).status, 200);
assert.equal((await call("/me")).status, 401);
assert.equal((await call("/lessons/basic-v1/1")).status, 401);
sql(`INSERT INTO catechesis_cohorts (id,module_version_id,title,starts_on,ends_on,status) VALUES ('${id}','basic-v1','Piloto local','2027-05-09','2027-08-15','open');`);
const application = await post("/applications", { cohort_id: id, full_name: "Teste local", email, phone: "000000000", attendance_preference: "hybrid", consent: true });
assert.equal(application.status, 201);
const token = randomBytes(32).toString("base64url");
const hash = createHash("sha256").update(token).digest("hex");
const meeting = randomUUID();
sql(`INSERT INTO catechesis_enrollments (id,application_id,cohort_id,email,approved_by,approved_at)
 SELECT '${id}',id,cohort_id,email,'local-test','${iso(now)}' FROM catechesis_applications WHERE cohort_id='${id}';
 UPDATE catechesis_applications SET status='approved' WHERE cohort_id='${id}';
 INSERT INTO catechesis_magic_tokens (id,email,token_hash,expires_at) VALUES ('${id}','${email}','${hash}','${iso(now+900000)}');
 INSERT INTO catechesis_meetings (id,cohort_id,topic_id,meeting_number,starts_at,ends_at,live_url,recording_uid,recording_published_at,recording_expires_at)
 VALUES ('${meeting}','${id}','basic-1',1,'${iso(now-60000)}','${iso(now+3600000)}','https://example.invalid/live','local-test','${iso(now-31*86400000)}','${iso(now-86400000)}');`);
const verification = await post("/auth/verify", { token });
assert.equal(verification.status, 200);
const cookie = verification.headers.get("Set-Cookie")?.split(";")[0];
assert.ok(cookie?.startsWith("SJ_CatechesisSession="));
assert.equal((await post("/auth/verify", { token })).status, 401);
const headers = { Cookie: cookie };
const me = await (await call("/me", { headers })).json();
assert.equal(me.meetings.length, 1);
const lesson = await (await call("/lessons/basic-v1/1", { headers })).json();
assert.ok(lesson.lesson.summary && lesson.lesson.homily && !lesson.lesson.teacher);
assert.equal((await call("/lessons/advanced-v1/1", { headers })).status, 403);
assert.equal((await call(`/meetings/${meeting}/live`, { headers })).status, 200);
assert.equal((await call(`/meetings/${meeting}/recording`, { headers })).status, 403);
console.log("Piloto local passou: inscrição, sessão de uso único, conteúdo, isolamento de matrícula, acesso ao vivo e gravação expirada.");
