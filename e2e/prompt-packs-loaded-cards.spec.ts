import { expect, test, type Page } from "@playwright/test";
import { MAX_PROMPTS } from "../src/lib/game/limits";
import { PASSWORD, expectNoHorizontalOverflow } from "./helpers";
import { PACKS_PASSWORD } from "./packs-password";

const PACK = "Classics";

const loadButton = (page: Page) => page.getByRole("button", { name: `Load ${PACK} pack`, exact: true });
const promptText = (page: Page, n: number) => page.getByLabel(`Prompt ${n} text`, { exact: true });
const addButton = (page: Page) => page.getByRole("button", { name: "Add prompt" });

async function unlockAndLoad(page: Page) {
  await page.goto("/");
  await page.getByLabel("Pack password").fill(PACKS_PASSWORD);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(loadButton(page)).toBeFocused();
  await loadButton(page).click();
  await expect(promptText(page, MAX_PROMPTS)).toBeVisible();
}

test("a reload asks for the pack password again", async ({ page }) => {
  await unlockAndLoad(page);

  await page.reload();
  await page.waitForLoadState("networkidle");

  await expect(page.getByLabel("Pack password")).toBeVisible();
});

test("loaded cards are drafted-state cards: Add is full, Remove frees a slot, Draft answers has no target, Redraft asks to regenerate", async ({
  page,
}) => {
  const drafts: { prompt: string; regenerate: boolean }[] = [];
  await page.route("**/api/drafts", async (route) => {
    drafts.push(route.request().postDataJSON());
    await route.fulfill({ json: { answers: [{ text: "Stubbed" }], cached: false } });
  });
  await unlockAndLoad(page);

  await expect(page.getByRole("group", { name: /^Prompt \d+$/ })).toHaveCount(MAX_PROMPTS);
  await expect(addButton(page)).toBeDisabled();
  await expect(page.getByRole("button", { name: "Draft answers" })).toBeDisabled();
  await expect(page.getByRole("button", { name: /^Edit prompt \d+ answers$/ })).toHaveCount(MAX_PROMPTS);

  const secondPrompt = await promptText(page, 2).inputValue();
  await page.getByRole("button", { name: "Redraft prompt 2 answers" }).click();
  await expect.poll(() => drafts.length).toBe(1);
  expect(drafts[0]).toMatchObject({ prompt: secondPrompt, regenerate: true });

  await page.getByRole("button", { name: "Remove prompt 1" }).click();
  await expect(page.getByRole("group", { name: /^Prompt \d+$/ })).toHaveCount(MAX_PROMPTS - 1);
  await expect(addButton(page)).toBeEnabled();
});

test("picking the pack again over edited cards asks first and Confirm resets every edit", async ({ page }) => {
  await unlockAndLoad(page);
  const original = await promptText(page, 3).inputValue();
  await promptText(page, 3).fill("edited by the host");
  await page.getByRole("button", { name: "Remove prompt 1" }).click();
  await expect(page.getByRole("group", { name: /^Prompt \d+$/ })).toHaveCount(MAX_PROMPTS - 1);

  await loadButton(page).click();
  await expect(page.getByText(`Replace your prompts with ${PACK}?`)).toBeVisible();
  await page.getByRole("button", { name: `Confirm load ${PACK} pack` }).click();

  await expect(page.getByRole("group", { name: /^Prompt \d+$/ })).toHaveCount(MAX_PROMPTS);
  await expect(promptText(page, 3)).toHaveValue(original);
  await expectNoHorizontalOverflow(page);
});

test("creating the room after a load sends only the password, the pack's prompts, and the timer", async ({ page }) => {
  let body: Record<string, unknown> | null = null;
  await page.route("**/api/rooms", async (route) => {
    body = route.request().postDataJSON();
    await route.continue();
  });
  await unlockAndLoad(page);
  const firstPrompt = await promptText(page, 1).inputValue();
  await page.getByLabel("Room password").fill(PASSWORD);

  await page.getByLabel("Room password").press("Enter");
  await page.waitForURL(/\/r\/[^/]+$/);

  expect(body).not.toBeNull();
  const sent = body as unknown as { prompts: { text: string }[] };
  expect(Object.keys(sent).sort()).toEqual(["password", "prompts", "timerSeconds"]);
  expect(sent.prompts).toHaveLength(MAX_PROMPTS);
  expect(sent.prompts[0].text).toBe(firstPrompt);
});
