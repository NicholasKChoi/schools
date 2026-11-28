import { expect, test, type Page, type Route } from "@playwright/test";
import { DRAFT_CONCURRENCY, MAX_PROMPTS } from "../src/lib/game/limits";
import { PASSWORD } from "./helpers";

type DraftRequest = { prompt: string; regenerate: boolean };
type HeldDraft = DraftRequest & { reply: (response: Parameters<Route["fulfill"]>[0]) => Promise<void> };

const RATE_LIMITED_MESSAGE = "Too many drafts for now. Wait a while, or type the answers yourself.";

const promptText = (n: number) => `Prompt text ${n}`;
const success = (...texts: string[]) => ({ json: { answers: texts.map((text) => ({ text })), cached: false } });
const failure = (status: number, code: string) => ({
  status,
  json: { error: { code, message: `stubbed ${code}` } },
});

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
const topButton = (page: Page) => page.getByRole("button", { name: "Draft answers" });
const cardButton = (page: Page, n: number) =>
  page.getByRole("button", { name: new RegExp(`^(Draft|Redraft) prompt ${n} answers$`) });
const createButton = (page: Page) => page.getByRole("button", { name: "Create room" });

test("a top-button result that lands after the host typed is ignored, and either button can draft the card again", async ({
  page,
}) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 1);
  await topButton(page).click();
  await expect.poll(() => held.length).toBe(1);
  await answersBox(page, 1).fill("Oslo");
  await held[0].reply(success("Paris"));

  await expect(answersBox(page, 1)).toHaveValue("Oslo");
  await expect(card(page, 1).getByText(/entr(y|ies)$/)).toHaveCount(0);
  await expect(edit(page, 1)).toHaveCount(0);
  await expect(cardButton(page, 1)).toHaveText("Draft prompt 1 answers");

  await answersBox(page, 1).fill("");
  await expect(topButton(page)).toBeEnabled();
  await topButton(page).click();
  await expect.poll(() => held.length).toBe(2);
  expect(held[1]).toMatchObject({ prompt: promptText(1), regenerate: false });
  await held[1].reply(success("Rome"));
  await expect(card(page, 1).getByText("1 entry", { exact: true })).toBeVisible();

  await fillPrompts(page, 1);
  await topButton(page).click();
  await expect.poll(() => held.length).toBe(3);
  await answersBox(page, 1).fill("Oslo");
  await held[2].reply(success("Paris"));
  await expect(answersBox(page, 1)).toHaveValue("Oslo");
  await cardButton(page, 1).click();
  await expect.poll(() => held.length).toBe(4);
  expect(held[3]).toMatchObject({ prompt: promptText(1), regenerate: false });
  await held[3].reply(success("Madrid"));
  await expect(card(page, 1).getByText("1 entry", { exact: true })).toBeVisible();
});

test("a card button starts at once with the queue full, and the queued cards still start as slots free", async ({
  page,
}) => {
  const queued = DRAFT_CONCURRENCY + 1;
  const typed = DRAFT_CONCURRENCY + 2;
  expect(MAX_PROMPTS).toBeGreaterThanOrEqual(typed);
  const held = await holdDrafts(page);
  await fillPrompts(page, typed);
  await answersBox(page, typed).fill("Oslo");
  await topButton(page).click();
  await expect.poll(() => held.length).toBe(DRAFT_CONCURRENCY);
  await expect(cardButton(page, queued)).toBeDisabled();

  await expect(cardButton(page, typed)).toBeEnabled();
  await cardButton(page, typed).click();
  await expect.poll(() => held.length).toBe(DRAFT_CONCURRENCY + 1);
  expect(held[DRAFT_CONCURRENCY]).toMatchObject({ prompt: promptText(typed), regenerate: false });

  await held[0].reply(success("Paris"));
  await expect.poll(() => held.length).toBe(DRAFT_CONCURRENCY + 2);
  expect(held[DRAFT_CONCURRENCY + 1]).toMatchObject({ prompt: promptText(queued), regenerate: false });
});

test("a failed card-button first draft leaves typed answers untouched and shows the could-not-draft status", async ({
  page,
}) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 1);
  await answersBox(page, 1).fill("Oslo\nBergen");
  await cardButton(page, 1).click();
  await expect.poll(() => held.length).toBe(1);
  await held[0].reply(failure(503, "draft_unavailable"));

  await expect(card(page, 1).getByRole("status")).toHaveText("Could not draft answers. Type them below.");
  await expect(answersBox(page, 1)).toHaveValue("Oslo\nBergen");
  await expect(edit(page, 1)).toHaveCount(0);
  await expect(cardButton(page, 1)).toBeEnabled();
});

test("a card-button result for a card removed in flight changes nothing and frees the form", async ({ page }) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 2);
  await page.getByLabel("Room password").fill(PASSWORD);
  await cardButton(page, 2).click();
  await expect.poll(() => held.length).toBe(1);
  await expect(createButton(page)).toBeDisabled();

  await page.getByRole("button", { name: "Remove prompt 2" }).click();
  const settled = page.waitForResponse("**/api/drafts");
  await held[0].reply(success("late"));
  await settled;
  await page.waitForTimeout(300);

  await expect(card(page, 2)).toHaveCount(0);
  await expect(card(page, 1).getByText(/entr(y|ies)$/)).toHaveCount(0);
  await expect(answersBox(page, 1)).toHaveValue("");
  await expect(createButton(page)).toBeEnabled();
});

test("a card button blocks Create room and the top button while it is in flight, and releases them after", async ({
  page,
}) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 2);
  await expect(createButton(page)).toBeEnabled();
  await expect(topButton(page)).toBeEnabled();

  await cardButton(page, 1).click();
  await expect.poll(() => held.length).toBe(1);
  await expect(createButton(page)).toBeDisabled();
  await expect(topButton(page)).toBeDisabled();
  await expect(cardButton(page, 1)).toBeDisabled();
  await expect(cardButton(page, 2)).toBeEnabled();

  await held[0].reply(success("Paris"));
  await expect(card(page, 1).getByText("1 entry", { exact: true })).toBeVisible();
  await expect(createButton(page)).toBeEnabled();
  await expect(topButton(page)).toBeEnabled();
  await expect(cardButton(page, 1)).toBeEnabled();
});

test("a rate limited card button shows the form message, and a later card-button success clears it", async ({
  page,
}) => {
  const held = await holdDrafts(page);
  await fillPrompts(page, 1);
  await cardButton(page, 1).click();
  await expect.poll(() => held.length).toBe(1);
  await held[0].reply(failure(429, "rate_limited"));
  await expect(page.getByText(RATE_LIMITED_MESSAGE)).toHaveCount(1);
  await expect(answersBox(page, 1)).toHaveValue("");

  await cardButton(page, 1).click();
  await expect.poll(() => held.length).toBe(2);
  await held[1].reply(success("Paris"));
  await expect(card(page, 1).getByText("1 entry", { exact: true })).toBeVisible();
  await expect(page.getByText(RATE_LIMITED_MESSAGE)).toHaveCount(0);
});
