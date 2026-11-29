// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ERROR_STATUS, type ErrorCode } from "@/lib/game/errors";
import { PASSWORD_MAX_LEN } from "@/lib/game/limits";
import { PROMPT_PACKS } from "@/lib/packs";
import { POST } from "./route";

const PASSWORD = "pack pass";

type Sent = { status: number; body: unknown; headers: Headers };

async function send(body: unknown): Promise<Sent> {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  const res = await POST(new Request("http://localhost/api/packs", { method: "POST", body: raw }));
  return { status: res.status, body: await res.json(), headers: res.headers };
}

function expectError(res: Sent, code: ErrorCode) {
  expect({ status: res.status, body: res.body }).toEqual({
    status: ERROR_STATUS[code],
    body: { error: { code, message: expect.any(String) } },
  });
  expect(res.headers.get("cache-control")).toBe("no-store");
}

beforeEach(() => {
  vi.stubEnv("PACKS_PASSWORD", PASSWORD);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/packs", () => {
  it("returns 200 with the shipped pack list, no-store, on every right call", async () => {
    expect(PROMPT_PACKS.length).toBeGreaterThanOrEqual(1);
    for (let call = 0; call < 2; call++) {
      const res = await send({ password: PASSWORD });
      expect({ status: res.status, body: res.body }).toEqual({ status: 200, body: { packs: PROMPT_PACKS } });
      expect(res.headers.get("cache-control")).toBe("no-store");
    }
  });

  it.each<[string, unknown]>([
    ["a body that is not JSON", "{password:"],
    ["a missing password", {}],
    ["a blank password", { password: "   " }],
    ["a password over PASSWORD_MAX_LEN", { password: "a".repeat(PASSWORD_MAX_LEN + 1) }],
  ])("rejects %s with 400 invalid_request", async (_name, body) => {
    expectError(await send(body), "invalid_request");
  });

  it("accepts a password of exactly PASSWORD_MAX_LEN", async () => {
    const longest = "a".repeat(PASSWORD_MAX_LEN);
    vi.stubEnv("PACKS_PASSWORD", longest);
    expect((await send({ password: longest })).status).toBe(200);
  });

  it("returns 403 wrong_password for a wrong password", async () => {
    expectError(await send({ password: "not it" }), "wrong_password");
  });

  it.each<[string, string | undefined]>([
    ["unset", undefined],
    ["blank", "  "],
  ])("returns 503 packs_unavailable when PACKS_PASSWORD is %s", async (_name, value) => {
    vi.stubEnv("PACKS_PASSWORD", value);
    expectError(await send({ password: PASSWORD }), "packs_unavailable");
  });
});
