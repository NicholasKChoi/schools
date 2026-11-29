import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, advanceFromLobby, bearer, expectNoHorizontalOverflow, joinPlayer } from "./helpers";
import { PACKS_PASSWORD } from "./packs-password";

const PACK = "Classics";

const loadButton = (page: Page) => page.getByRole("button", { name: `Load ${PACK} pack`, exact: true });
const question = (page: Page) => page.getByText(`Replace your prompts with ${PACK}?`);
const promptText = (page: Page, n: number) => page.getByLabel(`Prompt ${n} text`, { exact: true });

/** Asserts the create form was not submitted: no room request, no navigation, no validation error. */
async function expectNotSubmitted(page: Page, roomRequests: string[]) {
  expect(roomRequests).toEqual([]);
  expect(new URL(page.url()).pathname).toBe("/");
  await expect(page.locator("form [aria-invalid]")).toHaveCount(0);
  await expect(page.locator("form").getByRole("alert")).toHaveCount(0);
}

test("the host unlocks the packs, loads Classics over typed cards, and plays its first prompt", async ({
  page,
  request,
}) => {
  const roomRequests: string[] = [];
  const draftRequests: string[] = [];
  page.on("request", (req) => {
    const path = new URL(req.url()).pathname;
    if (path === "/api/rooms" && req.method() === "POST") roomRequests.push(path);
    if (path === "/api/drafts") draftRequests.push(path);
  });

  await page.goto("/");
  const packInput = page.getByLabel("Pack password");
  await expect(packInput).toBeVisible();
  await expect(page.getByText(PACK)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);

  // Enter with a wrong password and a blank (invalid) form: the inline error, the text selected, no submit.
  const wrong = `${PACKS_PASSWORD}-wrong`;
  await packInput.fill(wrong);
  const rejected = page.waitForResponse("**/api/packs", { timeout: 10_000 });
  await packInput.press("Enter");
  expect((await rejected).status()).toBe(403);
  await expect(page.getByText(/password is wrong/i)).toBeVisible();
  expect(await packInput.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd])).toEqual([
    0,
    wrong.length,
  ]);
  await expectNotSubmitted(page, roomRequests);

  // Enter again with a valid form: still no submit.
  await page.getByLabel("Room password").fill(PASSWORD);
  await promptText(page, 1).fill("Name a fruit");
  const retried = page.waitForResponse("**/api/packs", { timeout: 10_000 });
  await packInput.press("Enter");
  expect((await retried).status()).toBe(403);
  await expectNotSubmitted(page, roomRequests);
  await promptText(page, 1).fill("");

  await packInput.fill(PACKS_PASSWORD);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(loadButton(page)).toBeFocused();
  await expect(packInput).toHaveCount(0);
  await expectNoHorizontalOverflow(page);

  // Every card blank: the pick replaces at once.
  await loadButton(page).click();
  await expect(question(page)).toHaveCount(0);
  await expect(promptText(page, 7)).toBeVisible();
  const firstPrompt = await promptText(page, 1).inputValue();
  expect(firstPrompt.trim()).not.toBe("");

  // A typed card: the pick asks, Cancel and Escape keep the cards, Confirm replaces.
  await promptText(page, 1).fill("typed by the host");
  for (const dismiss of [
    () => page.getByRole("button", { name: "Cancel" }).click(),
    () => page.keyboard.press("Escape"),
  ]) {
    await loadButton(page).click();
    await expect(question(page)).toBeVisible();
    await dismiss();
    await expect(question(page)).toHaveCount(0);
    await expect(promptText(page, 1)).toHaveValue("typed by the host");
    await expect(loadButton(page)).toBeFocused();
  }
  await loadButton(page).click();
  await page.getByRole("button", { name: `Confirm load ${PACK} pack` }).click();
  await expect(promptText(page, 1)).toHaveValue(firstPrompt);

  await page.getByRole("button", { name: "Edit prompt 1 answers" }).click();
  await expect(page.getByLabel(/^Prompt 1 accepted answers/)).not.toHaveValue("");
  expect(draftRequests).toEqual([]);

  // The dev server's overlay badge covers the Create button at 375 px; Enter in a form field submits the same way.
  await page.getByLabel("Room password").press("Enter");
  await page.waitForURL(/\/r\/[^/]+$/);
  // Next keeps the hidden home page mounted, pack buttons included, so only the visible match is the lobby's.
  await expect(page.getByText("7 prompts", { exact: true }).filter({ visible: true })).toBeVisible();

  const roomId = new URL(page.url()).pathname.split("/").at(-1)!;
  const session = await page.evaluate((key) => localStorage.getItem(key), `schools:session:${roomId.toLowerCase()}`);
  const { token } = JSON.parse(session!) as { token: string };
  await joinPlayer(request, roomId, "Avery");
  await joinPlayer(request, roomId, "Blake");
  await advanceFromLobby(request, roomId, bearer("host", token));

  await expect(page.getByRole("heading", { name: firstPrompt, exact: true })).toBeVisible();
});
