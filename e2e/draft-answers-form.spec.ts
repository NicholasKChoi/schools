import { expect, test, type Page, type Route } from "@playwright/test";
import {
  ANSWER_MAX_LEN,
  DRAFT_CONCURRENCY,
  MAX_PROMPTS,
  PROMPT_MAX_LEN,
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
const cardButton = (page: Page, n: number) =>
  page.getByRole("button", { name: new RegExp(`^(Draft|Redraft) prompt ${n} answers$`) });
const createButton = (page: Page) => page.getByRole("button", { name: "Create room" });

async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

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

  // The failed prompt is the only target left; the removed prompt is never requested again.
  await expect(draftButton(page)).toBeEnabled();
  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(MAX_PROMPTS + 1);
});

test("a drafted form opens one card at a time, redrafts a card twice, and creates a room from the current answers", async ({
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
  await expect(page.getByRole("button", { name: /regenerate/i })).toHaveCount(0);
  const redraft = cardButton(page, 1);
  await expect(redraft).toHaveText("Redraft prompt 1 answers");
  for (const [index, entry] of [[2, "Nice"], [3, "Lyon"]] as const) {
    await expect(redraft).toBeEnabled();
    await redraft.click();
    await expect(redraft).toBeDisabled();
    await expect.poll(() => held.length).toBe(index + 1);
    expect(held[index]).toMatchObject({ prompt: promptText(1), regenerate: true });
    await held[index].reply(success([{ text: entry }]));
    await expect(answersBox(page, 1)).toHaveValue(entry);
  }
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

test("a failed redraft keeps the answers, shows a status, and can be redrafted again", async ({ page }) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 1);
  await draftButton(page).click();
  await expect.poll(() => held.length).toBe(1);
  await held[0].reply(success([{ text: "Paris" }]));
  await edit(page, 1).click();
  const redraft = cardButton(page, 1);

  await page.getByLabel("Prompt 1 text", { exact: true }).fill("   ");
  await expect(redraft).toBeDisabled();
  await page.getByLabel("Prompt 1 text", { exact: true }).fill("x".repeat(PROMPT_MAX_LEN + 1));
  await expect(redraft).toBeDisabled();
  await page.getByLabel("Prompt 1 text", { exact: true }).fill("Capital cities");
  await expect(redraft).toBeEnabled();

  await redraft.click();
  await expect.poll(() => held.length).toBe(2);
  expect(held[1]).toMatchObject({ prompt: "Capital cities", regenerate: true });
  await held[1].reply(failure(503, "draft_unavailable"));
  await expect(card(page, 1).getByRole("status")).toHaveText("Could not redraft. The answers are unchanged.");
  await expect(answersBox(page, 1)).toHaveValue("Paris");

  await expect(redraft).toBeEnabled();
  await redraft.click();
  await expect.poll(() => held.length).toBe(3);
  expect(held[2]).toMatchObject({ prompt: "Capital cities", regenerate: true });
  await held[2].reply(success([{ text: "Rome" }]));
  await expect(answersBox(page, 1)).toHaveValue("Rome");
  await expect(card(page, 1).getByRole("status")).toHaveCount(0);
});

test("a card button drafts a not-drafted card, and drafts it again after a failure", async ({ page }) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 2);
  const draftCard = cardButton(page, 1);
  await expect(draftCard).toHaveText("Draft prompt 1 answers");

  await draftCard.click();
  await expect.poll(() => held.length).toBe(1);
  expect(held[0]).toMatchObject({ prompt: promptText(1), regenerate: false });
  await expect(draftCard).toBeDisabled();
  await expect(cardButton(page, 2)).toBeEnabled();
  await expect(draftButton(page)).toBeDisabled();
  await held[0].reply(failure(503, "draft_unavailable"));
  await expect(card(page, 1).getByRole("status")).toHaveText("Could not draft answers. Type them below.");

  await expect(draftCard).toBeEnabled();
  await draftCard.click();
  await expect.poll(() => held.length).toBe(2);
  expect(held[1]).toMatchObject({ prompt: promptText(1), regenerate: false });
  await held[1].reply(success([{ text: "Paris" }, { text: "Rome" }]));
  await expect(card(page, 1).getByText("2 entries", { exact: true })).toBeVisible();
  await expect(answersBox(page, 1)).toHaveCount(0);
  await expect(cardButton(page, 1)).toHaveText("Redraft prompt 1 answers");
});

test("a card button on a card with typed answers replaces them with the draft", async ({ page }) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 1);
  await answersBox(page, 1).fill("Oslo");
  await expect(draftButton(page)).toBeDisabled();

  await expect(cardButton(page, 1)).toBeEnabled();
  await cardButton(page, 1).click();
  await expect.poll(() => held.length).toBe(1);
  expect(held[0]).toMatchObject({ prompt: promptText(1), regenerate: false });
  await answersBox(page, 1).fill("Oslo\nBergen");
  await held[0].reply(success([{ text: "Paris" }, { text: "Rome" }]));

  await expect(card(page, 1).getByText("2 entries", { exact: true })).toBeVisible();
  await edit(page, 1).click();
  await expect(answersBox(page, 1)).toHaveValue("Paris\nRome");
});

test("a full form of drafted and not-drafted cards shows every card button and fits a phone width", async ({ page }) => {
  const unbroken = "u".repeat(ANSWER_MAX_LEN);
  await page.route("**/api/drafts", async (route) => {
    await route.fulfill(success([{ text: unbroken }]));
  });
  await fillPrompts(page, MAX_PROMPTS);
  for (let n = 1; n <= MAX_PROMPTS; n += 2) await answersBox(page, n).fill(`typed ${n}`);
  await draftButton(page).click();

  for (let n = 1; n <= MAX_PROMPTS; n++) {
    const drafted = n % 2 === 0;
    await expect(cardButton(page, n)).toHaveText(`${drafted ? "Redraft" : "Draft"} prompt ${n} answers`);
    await expect(edit(page, n)).toHaveCount(drafted ? 1 : 0);
  }
  await edit(page, 2).click();
  await expect(answersBox(page, 2)).toHaveValue(unbroken);
  await expectNoHorizontalOverflow(page);
});

test("rate limited drafts show one form message that a successful card-button redraft clears", async ({ page }) => {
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
  await cardButton(page, 2).click();
  await expect.poll(() => held.length).toBe(4);
  expect(held[3]).toMatchObject({ prompt: promptText(2), regenerate: true });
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
  await expect.poll(() => held.length).toBe(3);
  await expect(page.getByText(RATE_LIMITED_MESSAGE)).toHaveCount(0);
  expect(held.slice(1).map((h) => h.prompt)).toEqual([promptText(1), promptText(2)]);
  await held[1].reply(failure(503, "draft_unavailable"));
  await held[2].reply(failure(503, "draft_unavailable"));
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
