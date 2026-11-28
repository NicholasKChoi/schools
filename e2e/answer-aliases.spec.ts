import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import {
  ANSWER_MAX_LEN,
  MAX_ACCEPTED_PER_PROMPT,
  MAX_ALIASES_PER_ENTRY,
  MAX_PROMPTS,
} from "../src/lib/game/limits";
import type { RoomView, SubmitAnswerResult } from "../src/lib/game/types";

const PASSWORD = "e2e-password";

type Answers = { text: string; aliases?: string[] }[];
type Prompt = { text: string; answers: Answers };

const aliasList = (n: number) => Array.from({ length: n }, (_, i) => `alias${i}`);
const entries = (n: number): Answers => Array.from({ length: n }, (_, i) => ({ text: `entry${i}` }));
const promptList = (n: number): Prompt[] =>
  Array.from({ length: n }, (_, i) => ({ text: `Prompt ${i}`, answers: [] }));

function createBody(prompts: Prompt[]) {
  return { password: PASSWORD, timerSeconds: 60, prompts };
}

async function createRoom(request: APIRequestContext, prompts: Prompt[]) {
  const response = await request.post("/api/rooms", { data: createBody(prompts) });
  expect(response.status()).toBe(201);
  return (await response.json()) as { roomId: string; hostToken: string };
}

const bearer = (id: string, token: string) => ({ authorization: `Bearer ${id}.${token}` });

test.describe("create room API", () => {
  const rejected: [string, Prompt[]][] = [
    ["a | in an entry name", [{ text: "P", answers: [{ text: "New | York" }] }]],
    ["a | in an alias", [{ text: "P", answers: [{ text: "New York", aliases: ["N|YC"] }] }]],
    [
      "an alias longer than ANSWER_MAX_LEN",
      [{ text: "P", answers: [{ text: "New York", aliases: ["x".repeat(ANSWER_MAX_LEN + 1)] }] }],
    ],
    ["an empty alias", [{ text: "P", answers: [{ text: "New York", aliases: [" "] }] }]],
    [
      "one more alias than MAX_ALIASES_PER_ENTRY",
      [{ text: "P", answers: [{ text: "New York", aliases: aliasList(MAX_ALIASES_PER_ENTRY + 1) }] }],
    ],
    ["one more prompt than MAX_PROMPTS", promptList(MAX_PROMPTS + 1)],
    [
      "one more entry than MAX_ACCEPTED_PER_PROMPT",
      [{ text: "P", answers: entries(MAX_ACCEPTED_PER_PROMPT + 1) }],
    ],
  ];

  for (const [name, prompts] of rejected) {
    test(`rejects ${name}`, async ({ request }) => {
      const response = await request.post("/api/rooms", { data: createBody(prompts) });
      expect(response.status()).toBe(400);
      const body = (await response.json()) as { error: { code: string } };
      expect(body.error.code).toBe("invalid_request");
    });
  }

  const accepted: [string, Prompt[]][] = [
    ["exactly MAX_PROMPTS prompts", promptList(MAX_PROMPTS)],
    ["exactly MAX_ACCEPTED_PER_PROMPT entries", [{ text: "P", answers: entries(MAX_ACCEPTED_PER_PROMPT) }]],
    [
      "exactly MAX_ALIASES_PER_ENTRY aliases",
      [{ text: "P", answers: [{ text: "New York", aliases: aliasList(MAX_ALIASES_PER_ENTRY) }] }],
    ],
  ];

  for (const [name, prompts] of accepted) {
    test(`accepts ${name}`, async ({ request }) => {
      const response = await request.post("/api/rooms", { data: createBody(prompts) });
      expect(response.status()).toBe(201);
    });
  }
});

test.describe("alias matching in a played round", () => {
  async function playRound(
    request: APIRequestContext,
    answers: Answers,
    typed: [string, string, string],
  ) {
    const { roomId, hostToken } = await createRoom(request, [{ text: "Name a state", answers }]);
    const host = bearer("host", hostToken);
    const players: { name: string; headers: { authorization: string } }[] = [];
    for (const name of ["Ann", "Ben", "Cy"]) {
      const res = await request.post(`/api/rooms/${roomId}/join`, { data: { password: PASSWORD, name } });
      expect(res.status()).toBe(201);
      const { playerId, token } = (await res.json()) as { playerId: string; token: string };
      players.push({ name, headers: bearer(playerId, token) });
    }
    await request.post(`/api/rooms/${roomId}/advance`, {
      headers: host,
      data: { from: { phase: "lobby", roundIndex: null } },
    });
    const offered: Record<string, string> = {};
    const send = async (headers: { authorization: string }, text: string) => {
      const res = await request.post(`/api/rooms/${roomId}/answer`, {
        headers,
        data: { roundIndex: 0, text },
      });
      expect(res.status()).toBe(200);
      return (await res.json()) as SubmitAnswerResult;
    };
    for (const [i, p] of players.entries()) {
      const body = await send(p.headers, typed[i]);
      if ("suggestion" in body) {
        offered[p.name] = body.suggestion;
        await send(p.headers, body.suggestion);
      }
    }
    const state = await request.get(`/api/rooms/${roomId}/state`, { headers: host });
    const view = (await state.json()) as RoomView;
    expect(view.phase).toBe("revealed");
    return { entriesOut: view.reveal!.entries, offered };
  }

  test("an alias groups with its entry name and both players are schooled", async ({ request }) => {
    const { entriesOut, offered } = await playRound(
      request,
      [{ text: "New York", aliases: ["NYC"] }],
      ["New York", "nyc", "Ohio"],
    );
    expect(offered).toEqual({ Ben: "New York" });
    const byName = Object.fromEntries(entriesOut.map((e) => [e.name, e]));
    expect(byName.Ann.group).not.toBeNull();
    expect(byName.Ben.group).toBe(byName.Ann.group);
    expect(byName.Ann.schooled).toBe(true);
    expect(byName.Cy.group).not.toBe(byName.Ann.group);
    expect(byName.Cy.schooled).toBe(false);
  });

  test("an alias does not group with an unrelated unlisted answer", async ({ request }) => {
    const { entriesOut, offered } = await playRound(
      request,
      [{ text: "New York", aliases: ["NYC"] }],
      ["nyc", "Ohio", "Iowa"],
    );
    expect(offered).toEqual({ Ann: "New York" });
    expect(entriesOut.map((e) => e.schooled)).toEqual([false, false, false]);
  });

  test("a form listed under two entries groups under the earlier entry", async ({ request }) => {
    const { entriesOut, offered } = await playRound(
      request,
      [{ text: "A", aliases: ["NY"] }, { text: "Z" }, { text: "NY" }],
      ["A", "NY", "Z"],
    );
    expect(offered).toEqual({});
    const byName = Object.fromEntries(entriesOut.map((e) => [e.name, e]));
    expect(byName.Ben.group).toBe(byName.Ann.group);
    expect(byName.Cy.schooled).toBe(false);
  });
});

test.describe("create form", () => {
  const answersField = (page: Page) => page.getByLabel(/Prompt 1 accepted answers/);

  async function openFilled(page: Page, answers: string) {
    await page.goto("/");
    await page.getByLabel("Room password").fill(PASSWORD);
    await page.getByLabel("Prompt 1 text").fill("Name a state");
    await answersField(page).fill(answers);
  }

  test("labels the answers field with the | separator and no longer says not used yet", async ({ page }) => {
    await page.goto("/");
    const label = await answersField(page).getAttribute("id");
    expect(label).not.toBeNull();
    const text = await page.locator(`label[for="${label}"]`).innerText();
    expect(text).toContain("|");
    expect(text).not.toContain("not used yet");
  });

  test("sends typed aliases as an entry with aliases and a bare line as an entry without the key", async ({
    page,
  }) => {
    await openFilled(page, "New York | NYC\nOhio");
    const requestPromise = page.waitForRequest(
      (r) => r.url().endsWith("/api/rooms") && r.method() === "POST",
    );
    await page.getByRole("button", { name: "Create room" }).click();
    const body = (await requestPromise).postDataJSON() as { prompts: Prompt[] };
    expect(body.prompts[0].answers).toEqual([{ text: "New York", aliases: ["NYC"] }, { text: "Ohio" }]);
    await expect(page).toHaveURL(/\/r\//);
  });

  test("names the entry when a line has more aliases than allowed", async ({ page }) => {
    await openFilled(page, `New York | ${aliasList(MAX_ALIASES_PER_ENTRY + 1).join(" | ")}`);
    await page.getByRole("button", { name: "Create room" }).click();
    await expect(page.locator("#prompt-0-answers-error")).toHaveText(
      `"New York" can have at most ${MAX_ALIASES_PER_ENTRY} aliases.`,
    );
    await expect(page).toHaveURL("/");
  });

  test("shows a different message for an alias over the length limit", async ({ page }) => {
    await openFilled(page, `New York | ${"x".repeat(ANSWER_MAX_LEN + 1)}`);
    await page.getByRole("button", { name: "Create room" }).click();
    await expect(page.locator("#prompt-0-answers-error")).toHaveText(
      `Each accepted answer and alias must be at most ${ANSWER_MAX_LEN} characters ("New York").`,
    );
  });

  test("wraps a long unbroken entry name in the error without horizontal scroll and without splitting words", async ({
    page,
  }) => {
    await openFilled(page, "y".repeat(ANSWER_MAX_LEN + 40));
    await page.getByRole("button", { name: "Create room" }).click();
    const error = page.locator("#prompt-0-answers-error");
    await expect(error).toBeVisible();
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    expect(await error.evaluate((el) => getComputedStyle(el).wordBreak)).toBe("normal");
  });

  test("keeps the entry-count message for too many entries", async ({ page }) => {
    await openFilled(page, entries(MAX_ACCEPTED_PER_PROMPT + 1).map((e) => e.text).join("\n"));
    await page.getByRole("button", { name: "Create room" }).click();
    await expect(page.locator("#prompt-0-answers-error")).toHaveText(
      `At most ${MAX_ACCEPTED_PER_PROMPT} accepted answers per prompt.`,
    );
  });

  test("disables Add prompt once the form holds MAX_PROMPTS prompts", async ({ page }) => {
    await page.goto("/");
    const add = page.getByRole("button", { name: "Add prompt" });
    for (let n = 1; n < MAX_PROMPTS; n++) {
      await expect(add).toBeEnabled();
      await add.click();
    }
    await expect(page.locator("fieldset")).toHaveCount(MAX_PROMPTS);
    await expect(add).toBeDisabled();
  });
});
