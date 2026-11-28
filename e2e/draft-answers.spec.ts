import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import {
  ANSWER_MAX_LEN,
  DRAFT_MAX_ENTRIES,
  DRAFT_RATE_PER_HOUR,
  MAX_ALIASES_PER_ENTRY,
  MAX_PROMPTS,
  PROMPT_MAX_LEN,
} from "../src/lib/game/limits";

const VIEWPORT_WIDTH = 375;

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
  // The dev server has no ANTHROPIC_API_KEY unless the shell sets one; with one, a valid prompt would
  // reach the real API, so these tests stand down.
  test.skip(Boolean(process.env.ANTHROPIC_API_KEY), "a real API key would make drafts call Anthropic");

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

const promptText = (n: number) => `Prompt text ${n}`;
const form = (label: string) => label.padEnd(ANSWER_MAX_LEN, "w");

/** Prompt 1 drafts the largest list a draft can hold; prompt n > 1 drafts n entries. */
const draftedEntries = (n: number) => (n === 1 ? DRAFT_MAX_ENTRIES : n);
const stubAnswers = new Map(
  Array.from({ length: MAX_PROMPTS }, (_, i) => [
    promptText(i + 1),
    Array.from({ length: draftedEntries(i + 1) }, (_, e) => ({
      text: form(`entry${e}`),
      aliases: Array.from({ length: i === 0 ? MAX_ALIASES_PER_ENTRY : 0 }, (_, a) => form(`entry${e}alias${a}`)),
    })),
  ]),
);

async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(clientWidth).toBe(VIEWPORT_WIDTH);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test("a full form of drafted prompts stays collapsed and fits a phone width", async ({ page }) => {
  await page.route("**/api/drafts", async (route) => {
    const { prompt } = route.request().postDataJSON() as { prompt: string };
    await route.fulfill({ json: { answers: stubAnswers.get(prompt), cached: false } });
  });
  await page.goto("/");

  for (let n = 1; n <= MAX_PROMPTS; n++) {
    if (n > 1) await page.getByRole("button", { name: "Add prompt" }).click();
    await page.getByLabel(`Prompt ${n} text`, { exact: true }).fill(promptText(n));
  }
  await page.getByRole("button", { name: "Draft answers" }).click();

  const card = (n: number) => page.getByRole("group", { name: `Prompt ${n}`, exact: true });
  const edit = (n: number) => page.getByRole("button", { name: `Edit prompt ${n} answers` });
  const answers = page.getByLabel(/accepted answers/);
  for (let n = 1; n <= MAX_PROMPTS; n++) {
    await expect(card(n).getByText(`${draftedEntries(n)} entries`, { exact: true })).toBeVisible();
    await expect(edit(n)).toHaveAttribute("aria-expanded", "false");
  }
  await expect(answers).toHaveCount(0);
  await expectNoHorizontalOverflow(page);

  await edit(1).click();
  await expect(card(1).getByLabel(/accepted answers/)).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await edit(2).click();
  await expect(card(2).getByLabel(/accepted answers/)).toBeVisible();
  await expect(card(1).getByLabel(/accepted answers/)).toHaveCount(0);
});
