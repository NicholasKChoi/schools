import { expect, test, type APIRequestContext } from "@playwright/test";
import { DRAFT_RATE_PER_HOUR, PROMPT_MAX_LEN } from "../src/lib/game/limits";

// The dev server has no ANTHROPIC_API_KEY unless the shell sets one; with one, a valid prompt would
// reach the real API, so these tests stand down.
test.skip(Boolean(process.env.ANTHROPIC_API_KEY), "a real API key would make drafts call Anthropic");

let nextClient = 0;
const freshClient = () => `client-${Date.now()}-${nextClient++}`;

function draft(request: APIRequestContext, data: unknown, client = freshClient()) {
  return request.post("/api/drafts", { data, headers: { "x-forwarded-for": client } });
}

async function errorCode(response: { json(): Promise<unknown> }) {
  const body = (await response.json()) as { error: { code: string; message: string } };
  expect(typeof body.error.message).toBe("string");
  return body.error.code;
}

test.describe("POST /api/drafts", () => {
  test("answers draft_unavailable with no-store and no auth header when no API key is set", async ({
    request,
  }) => {
    const response = await draft(request, { prompt: "Capital cities" });
    expect(response.status()).toBe(503);
    expect(response.headers()["cache-control"]).toBe("no-store");
    expect(await errorCode(response)).toBe("draft_unavailable");
  });

  const rejected: [string, unknown][] = [
    ["a missing prompt", {}],
    ["a prompt over PROMPT_MAX_LEN", { prompt: "x".repeat(PROMPT_MAX_LEN + 1) }],
    ["a non-boolean regenerate", { prompt: "Capital cities", regenerate: "yes" }],
    ["a prompt with no letter or digit", { prompt: "???" }],
    ["a prompt with no letter or digit and regenerate", { prompt: "???", regenerate: true }],
  ];
  for (const [name, body] of rejected) {
    test(`rejects ${name} as invalid_request`, async ({ request }) => {
      const response = await draft(request, body);
      expect(response.status()).toBe(400);
      expect(await errorCode(response)).toBe("invalid_request");
    });
  }

  test("rejects a body that is not JSON as invalid_request", async ({ request }) => {
    const response = await request.post("/api/drafts", {
      data: Buffer.from("{not json"),
      headers: { "content-type": "application/json", "x-forwarded-for": freshClient() },
    });
    expect(response.status()).toBe(400);
    expect(await errorCode(response)).toBe("invalid_request");
  });

  test("treats an omitted regenerate and a prompt at PROMPT_MAX_LEN as valid", async ({ request }) => {
    for (const body of [{ prompt: "Capital cities" }, { prompt: "x".repeat(PROMPT_MAX_LEN) }]) {
      const response = await draft(request, body);
      expect(await errorCode(response)).toBe("draft_unavailable");
    }
  });

  test("limits one client to DRAFT_RATE_PER_HOUR uncached calls per hour", async ({ request }) => {
    const client = freshClient();
    for (let i = 0; i < DRAFT_RATE_PER_HOUR; i++) {
      const response = await draft(request, { prompt: "Capital cities" }, client);
      expect(response.status()).toBe(503);
    }
    const limited = await draft(request, { prompt: "Capital cities" }, client);
    expect(limited.status()).toBe(429);
    expect(await errorCode(limited)).toBe("rate_limited");
  });

  test("a prompt rejected as invalid does not spend the client's rate", async ({ request }) => {
    const client = freshClient();
    for (let i = 0; i < DRAFT_RATE_PER_HOUR + 1; i++) {
      const response = await draft(request, { prompt: "???" }, client);
      expect(response.status()).toBe(400);
    }
    const response = await draft(request, { prompt: "Capital cities" }, client);
    expect(response.status()).toBe(503);
  });
});
