import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
const source = fs.readFileSync(new URL("../packages/web/lib/catechesis-proxy.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { proxyCatechesis } = await import("data:text/javascript;base64," + Buffer.from(compiled).toString("base64"));

test("proxy preserva somente a sessão da catequese", async () => {
  const upstream = async (_url, init) => {
    assert.equal(new Headers(init.headers).get("Cookie"), "SJ_CatechesisSession=abc");
    return new Response("{}", { headers: { "Set-Cookie": "SJ_CatechesisSession=xyz; Secure; HttpOnly" } });
  };
  const r = await proxyCatechesis(new Request("https://sao-jorge.pages.dev/api/catechesis-platform/me", {
    headers: { Cookie: "other=private; SJ_CatechesisSession=abc" },
  }), upstream);
  assert.match(r.headers.get("Set-Cookie"), /^SJ_CatechesisSession=xyz/);
  assert.match(r.headers.get("Cache-Control"), /no-store/);
});
test("proxy rejeita origem externa e rotas arbitrárias", async () => {
  const upstream = () => { throw Error("Não deveria chamar upstream"); };
  const r = await proxyCatechesis(new Request("https://sao-jorge.pages.dev/api/catechesis-platform/applications", {
    method: "POST", headers: { Origin: "https://evil.example" },
  }), upstream);
  assert.equal(r.status, 403);
  assert.equal((await proxyCatechesis(new Request("https://sao-jorge.pages.dev/api/private"), upstream)).status, 404);
});
