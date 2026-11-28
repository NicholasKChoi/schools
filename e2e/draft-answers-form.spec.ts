import { expect, test, type Page, type Route } from "@playwright/test";
import {
  ANSWER_MAX_LEN,
  DRAFT_CONCURRENCY,
  MAX_PROMPTS,
} from "../src/lib/game/limits";

type Entry = { text: string; aliases?: string[] };
type DraftRequest = { prompt: string; regenerate: boolean };
type HeldDraft = DraftRequest & { reply: (response: Parameters<Route["fulfill"]>[0]) => Promise<void> };

const RATE_LIMITED_MESSAGE = "Too many drafts for now. Wait a while, or type the answers yourself.";

const promptText = (n: number) => `Prompt text ${n}`;
const success = (answers: Entry[]) => ({ json: { answers, cached: false } });
const failure = (status: number, code: string) => ({
  status,
  json: { error: { code, message: `stubbed ${code}` } },
});

/** Holds every /api/drafts call until the test replies, so the test sees what is in flight. */
async function holdDrafts(page: Page) {
  const held: HeldDraft[] = [];
  await page.route("**/api/drafts", async (route) => {
    const body = route.request().postDataJSON() as DraftRequest;
    held.push({ ...body, reply: (response) => route.fulfill(response) });
  });
  return held;
}

async function fillPrompts(page: Page, count: number) {
  await page.goto("/");
  for (let n = 1; n <= count; n++) {
    if (n > 1) await page.getByRole("button", { name: "Add prompt" }).click();
    await page.getByLabel(`Prompt ${n} text`, { exact: true }).fill(promptText(n));
  }
}

const card = (page: Page, n: number) => page.getByRole("group", { name: `Prompt ${n}`, exact: true });
const answersBox = (page: Page, n: number) => card(page, n).getByLabel(/accepted answers/);
const edit = (page: Page, n: number) => page.getByRole("button", { name: `Edit prompt ${n} answers` });
const draftButton = (page: Page) => page.getByRole("button", { name: "Draft answers" });
const createButton = (page: Page) => page.getByRole("button", { name: "Create room" });

// The dev server's overlay badge sits over the Create button at 375 px, so a click never lands; Enter in a field submits the form the same way.
const submitWithEnter = (page: Page) => page.getByLabel("Room password").press("Enter");

test("the draft queue keeps DRAFT_CONCURRENCY calls in flight, in prompt order, and every outcome frees a slot", async ({
  page,
}) => {
  expect(MAX_PROMPTS).toBeGreaterThan(DRAFT_CONCURRENCY + 2);
  const held = await holdDrafts(page);
  await fillPrompts(page, MAX_PROMPTS);
  await expect(createButton(page)).toBeEnabled();

  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(DRAFT_CONCURRENCY);
  await page.waitForTimeout(300);
  expect(held.map((h) => h.prompt)).toEqual(
    Array.from({ length: DRAFT_CONCURRENCY }, (_, i) => promptText(i + 1)),
  );
  expect(held.every((h) => !h.regenerate)).toBe(true);
  await expect(createButton(page)).toBeDisabled();
  await expect(draftButton(page)).toBeDisabled();
  await expect(card(page, 1).getByRole("status")).toHaveText("Drafting…");
  await page.getByLabel("Prompt 1 text", { exact: true }).fill(`${promptText(1)} edited`);

  // A failure starts the next queued prompt.
  await held[0].reply(failure(503, "draft_unavailable"));
  await expect.poll(() => held.length).toBe(DRAFT_CONCURRENCY + 1);
  expect(held[DRAFT_CONCURRENCY].prompt).toBe(promptText(DRAFT_CONCURRENCY + 1));

  // A card removed while its call is in flight frees its slot once the call settles.
  await page.getByRole("button", { name: "Remove prompt 2" }).click();
  await held[1].reply(success([{ text: "late" }]));
  await expect.poll(() => held.length).toBe(DRAFT_CONCURRENCY + 2);
  expect(held[DRAFT_CONCURRENCY + 1].prompt).toBe(promptText(DRAFT_CONCURRENCY + 2));

  for (let i = 2; i < MAX_PROMPTS; i++) {
    await expect.poll(() => held.length).toBeGreaterThan(i);
    await held[i].reply(success([{ text: `entry ${i}` }]));
  }
  await expect(createButton(page)).toBeEnabled();

  // Card 1 failed: status and a visible textarea. Cards 2..6 are the drafted old prompts 3..7.
  await expect(card(page, 1).getByRole("status")).toHaveText("Could not draft answers. Type them below.");
  await expect(answersBox(page, 1)).toBeVisible();
  await expect(page.getByLabel(/accepted answers/)).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Edit prompt/ })).toHaveCount(MAX_PROMPTS - 2);

  // Nothing is left to target: the failed and the removed prompts are never requested again.
  await expect(draftButton(page)).toBeDisabled();
});

test("a drafted form opens one card at a time, regenerates once, and creates a room from the current answers", async ({
  page,
}) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 3);
  await answersBox(page, 3).fill("Oslo");
  await page.getByLabel("Room password").fill("e2e-password");

  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(2);
  expect(held.map((h) => h.prompt)).toEqual([promptText(1), promptText(2)]);
  await held[0].reply(success([{ text: "Paris", aliases: ["City of Light"] }, { text: "Rome" }]));
  await held[1].reply(success([{ text: "Berlin" }]));

  await expect(card(page, 1).getByText("2 entries", { exact: true })).toBeVisible();
  await expect(card(page, 2).getByText("1 entry", { exact: true })).toBeVisible();
  await expect(edit(page, 1)).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByLabel(/accepted answers/)).toHaveCount(1);
  await expect(card(page, 3).getByText(/entr(y|ies)$/)).toHaveCount(0);
  await expect(draftButton(page)).toBeDisabled();

  await edit(page, 1).click();
  await expect(edit(page, 1)).toHaveAttribute("aria-expanded", "true");
  await expect(answersBox(page, 1)).toHaveValue("Paris | City of Light\nRome");
  await expect(answersBox(page, 1)).toBeFocused();

  await edit(page, 2).click();
  await expect(answersBox(page, 1)).toHaveCount(0);
  await expect(edit(page, 1)).toHaveAttribute("aria-expanded", "false");
  await expect(answersBox(page, 2)).toBeFocused();
  await edit(page, 2).click();
  await expect(answersBox(page, 2)).toHaveCount(0);

  await edit(page, 1).click();
  await answersBox(page, 1).fill("Paris\nRome\nMilan");
  const regenerate = page.getByRole("button", { name: "Regenerate" });
  await expect(regenerate).toBeEnabled();
  await regenerate.click();
  await expect(regenerate).toBeDisabled();
  await expect.poll(() => held.length).toBe(3);
  expect(held[2]).toMatchObject({ prompt: promptText(1), regenerate: true });
  await held[2].reply(success([{ text: "Lyon" }]));
  await expect(answersBox(page, 1)).toHaveValue("Lyon");
  await expect(regenerate).toBeDisabled();
  await edit(page, 1).click();
  await expect(card(page, 1).getByText("1 entry", { exact: true })).toBeVisible();

  const created = page.waitForRequest((r) => r.url().endsWith("/api/rooms") && r.method() === "POST");
  await submitWithEnter(page);
  expect((await created).postDataJSON()).toMatchObject({
    prompts: [
      { text: promptText(1), answers: [{ text: "Lyon" }] },
      { text: promptText(2), answers: [{ text: "Berlin" }] },
      { text: promptText(3), answers: [{ text: "Oslo" }] },
    ],
  });
  await expect(page).toHaveURL(/\/r\/[a-z0-9]+$/);
});

test("a failed Regenerate keeps the answers, shows a status, and cannot be clicked again", async ({ page }) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 1);
  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(1);
  await held[0].reply(success([{ text: "Paris" }]));
  await edit(page, 1).click();
  const regenerate = page.getByRole("button", { name: "Regenerate" });

  await page.getByLabel("Prompt 1 text", { exact: true }).fill("   ");
  await expect(regenerate).toBeDisabled();
  await page.getByLabel("Prompt 1 text", { exact: true }).fill("x".repeat(201));
  await expect(regenerate).toBeDisabled();
  await page.getByLabel("Prompt 1 text", { exact: true }).fill("Capital cities");
  await expect(regenerate).toBeEnabled();

  await regenerate.click();
  await expect.poll(() => held.length).toBe(2);
  expect(held[1]).toMatchObject({ prompt: "Capital cities", regenerate: true });
  await held[1].reply(failure(503, "draft_unavailable"));
  await expect(card(page, 1).getByRole("status")).toHaveText("Could not regenerate. The answers are unchanged.");
  await expect(answersBox(page, 1)).toHaveValue("Paris");
  await expect(regenerate).toBeDisabled();
});

test("rate limited drafts show one form message that a successful Regenerate clears", async ({ page }) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 3);
  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(3);
  await held[0].reply(failure(429, "rate_limited"));
  await held[1].reply(success([{ text: "Berlin" }]));
  await held[2].reply(failure(429, "rate_limited"));

  await expect(page.getByText(RATE_LIMITED_MESSAGE)).toHaveCount(1);
  await expect(page.locator("form").getByRole("alert")).toHaveCount(0);
  await expect(card(page, 1).getByRole("status")).toHaveText("Could not draft answers. Type them below.");
  await expect(answersBox(page, 1)).toBeVisible();

  await edit(page, 2).click();
  await page.getByRole("button", { name: "Regenerate" }).click();
  await expect.poll(() => held.length).toBe(4);
  await held[3].reply(success([{ text: "Hamburg" }]));
  await expect(answersBox(page, 2)).toHaveValue("Hamburg");
  await expect(page.getByText(RATE_LIMITED_MESSAGE)).toHaveCount(0);
});

test("the rate limit message goes away on the next Draft answers tap", async ({ page }) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 1);
  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(1);
  await held[0].reply(failure(429, "rate_limited"));
  await expect(page.getByText(RATE_LIMITED_MESSAGE)).toHaveCount(1);

  await page.getByRole("button", { name: "Add prompt" }).click();
  await page.getByLabel("Prompt 2 text", { exact: true }).fill(promptText(2));
  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(2);
  await expect(page.getByText(RATE_LIMITED_MESSAGE)).toHaveCount(0);
  expect(held[1].prompt).toBe(promptText(2));
  await held[1].reply(failure(503, "draft_unavailable"));
  await expect(card(page, 2).getByRole("status")).toHaveText("Could not draft answers. Type them below.");
  await expect(page.getByText(RATE_LIMITED_MESSAGE)).toHaveCount(0);
});

test("create stays blocked while a draft is in flight, then a bad collapsed answer opens its card with focus", async ({
  page,
}) => {
  let roomRequests = 0;
  await page.route("**/api/rooms", async (route) => {
    roomRequests++;
    await route.abort();
  });
  const held = await holdDrafts(page);
  const tooLong = "n".repeat(ANSWER_MAX_LEN + 1);
  await fillPrompts(page, 3);
  await page.getByLabel("Room password").fill("e2e-password");
  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(3);
  await expect(createButton(page)).toBeDisabled();
  await held[0].reply(success([{ text: "Paris" }]));
  await held[1].reply(success([{ text: tooLong }]));
  await held[2].reply(success([{ text: tooLong }]));
  await expect(createButton(page)).toBeEnabled();

  await edit(page, 1).click();
  await expect(answersBox(page, 1)).toBeFocused();
  await expect(page.getByLabel(/accepted answers/)).toHaveCount(1);

  await submitWithEnter(page);
  await expect(answersBox(page, 2)).toBeVisible();
  await expect(answersBox(page, 2)).toBeFocused();
  await expect(answersBox(page, 2)).toHaveAttribute("aria-invalid", "true");
  await expect(card(page, 2).getByText(/at most \d+ characters/)).toBeVisible();
  await expect(edit(page, 1)).toHaveAttribute("aria-expanded", "false");
  await expect(answersBox(page, 3)).toHaveCount(0);
  await expect(card(page, 3).getByText(/at most \d+ characters/)).toBeVisible();
  expect(roomRequests).toBe(0);
});

test("Draft answers waits for in-flight drafts even when another prompt could be drafted", async ({ page }) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 1);
  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(1);

  await page.getByRole("button", { name: "Add prompt" }).click();
  await page.getByLabel("Prompt 2 text", { exact: true }).fill(promptText(2));
  await expect(draftButton(page)).toBeDisabled();

  await held[0].reply(success([{ text: "Paris" }]));
  await expect(draftButton(page)).toBeEnabled();
  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(2);
  expect(held[1].prompt).toBe(promptText(2));
});
