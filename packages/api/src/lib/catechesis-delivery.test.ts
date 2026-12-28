import { afterEach, describe, expect, it, vi } from "vitest";
import { sendMagicLink } from "./catechesis-auth";
import { handleCatechesisPlatformRoutes } from "../routes/catechesis-platform";
import type { Env } from "./types";

afterEach(() => vi.unstubAllGlobals());

describe("entrega da catequese", () => {
  it("envia o link ao provedor configurado sem expor a chave", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const env = { ENVIRONMENT: "production", RESEND_KEY: "test-key", CATECHESIS_FROM_EMAIL: "test@example.invalid" } as Env;
    expect(await sendMagicLink(env, "student@example.invalid", "https://example.invalid/area?token=test")).toBe(true);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(body.to).toEqual(["student@example.invalid"]);
    expect(body.text).toContain("https://example.invalid/area?token=test");
  });
  it("gera reprodução assinada somente dentro do prazo", async () => {
    let calls = 0;
    let expires = new Date(Date.now() + 60000).toISOString();
    const db = { prepare: () => ({ bind: () => ({ first: async () => {
      calls++;
      return calls % 2 === 1 ? { email: "student@example.invalid" } : { recording_uid: "test", expires_at: expires };
    } }) }) };
    const generateToken = vi.fn(async () => "signed-test-token");
    const env = { DB: db, CLOUDFLARE_STREAM_CUSTOMER_CODE: "test", STREAM: { video: () => ({ generateToken }) } } as unknown as Env;
    const path = "/api/catechesis-platform/meetings/test/recording";
    const request = () => new Request("https://example.invalid" + path, { headers: { Cookie: "SJ_CatechesisSession=test" } });
    const allowed = await handleCatechesisPlatformRoutes(path, new URL(request().url), request(), env);
    expect(allowed?.status).toBe(200);
    expect((await allowed!.json() as { iframe_url: string }).iframe_url).toContain("signed-test-token");
    expires = new Date(Date.now() - 60000).toISOString();
    const expired = await handleCatechesisPlatformRoutes(path, new URL(request().url), request(), env);
    expect(expired?.status).toBe(403);
    expect(generateToken).toHaveBeenCalledTimes(1);
  });
});
