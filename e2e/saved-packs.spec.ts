import { expect, test, type Page } from "@playwright/test";
import { SAVED_PACK_NAME_MAX_LEN } from "../src/lib/game/limits";
import { PASSWORD, advanceFromLobby, bearer, expectFitsBothThemes, joinPlayer } from "./helpers";

const NAME = "Friday crew";
const FIRST = "Name a pizza topping";
const SECOND = "Name a sea creature";

const promptText = (page: Page, n: number) => page.getByLabel(`Prompt ${n} text`, { exact: true });
const yourPacks = (page: Page) => page.getByRole("heading", { name: "Your packs" });
const loadButton = (page: Page, name: string) => page.getByRole("button", { name: `Load ${name} saved pack`, exact: true });

async function typeCards(page: Page, texts: string[]) {
  for (const [i, text] of texts.entries()) {
    if (i > 0) await page.getByRole("button", { name: "Add prompt" }).click();
    await promptText(page, i + 1).fill(text);
  }
}

async function savePackAs(page: Page, name: string) {
  await page.getByRole("button", { name: "Save as pack" }).click();
  await page.getByLabel("Pack name").fill(name);
  await page.getByLabel("Pack name").press("Enter");
}

test("a saved pack survives a reload, stays on this phone, and makes a room that hides its other prompts", async ({
  page,
  browser,
  request,
}) => {
  await page.goto("/");
  await typeCards(page, [FIRST, SECOND]);
  await savePackAs(page, NAME);

  await page.reload();
  await expect(yourPacks(page)).toBeVisible();
  await expect(page.getByText("2 prompts", { exact: true })).toBeVisible();

  const other = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const otherPage = await other.newPage();
  await otherPage.goto("/");
  await otherPage.getByRole("button", { name: "Save as pack" }).waitFor();
  await expect(yourPacks(otherPage)).toHaveCount(0);
  await other.close();

  await loadButton(page, NAME).click();
  await expect(promptText(page, 1)).toHaveValue(FIRST);
  await expect(promptText(page, 2)).toHaveValue(SECOND);
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Room password").press("Enter");
  await page.waitForURL(/\/r\/[^/]+$/);

  const roomId = new URL(page.url()).pathname.split("/").at(-1)!;
  const session = await page.evaluate((key) => localStorage.getItem(key), `schools:session:${roomId.toLowerCase()}`);
  const { token } = JSON.parse(session!) as { token: string };
  const player = await joinPlayer(request, roomId, "Avery");
  await joinPlayer(request, roomId, "Blake");
  await advanceFromLobby(request, roomId, bearer("host", token));

  const playerContext = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const playerPage = await playerContext.newPage();
  await playerPage.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [
      `schools:session:${roomId.toLowerCase()}`,
      JSON.stringify({ role: "player", playerId: player.playerId, token: player.token }),
    ],
  );
  await playerPage.goto(`/r/${roomId}`);
  await expect(playerPage.getByRole("heading", { name: FIRST })).toBeVisible();
  expect(await playerPage.content()).not.toContain(SECOND);
  await playerContext.close();
});

test("saving under the same name after the confirm replaces the pack, and deleting it removes the section", async ({
  page,
}) => {
  await page.goto("/");
  await typeCards(page, [FIRST, SECOND]);
  await savePackAs(page, NAME);
  await expect(page.getByText("2 prompts", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Remove prompt 2" }).click();
  await savePackAs(page, ` ${NAME.toUpperCase()} `);
  await page.getByRole("button", { name: "Confirm" }).click();

  await expect(page.getByText("1 prompt", { exact: true })).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Your packs" }).getByRole("listitem")).toHaveCount(1);

  await page.getByRole("button", { name: `Delete ${NAME.toUpperCase()} saved pack` }).click();
  await page.getByRole("button", { name: `Confirm delete ${NAME.toUpperCase()} saved pack` }).click();
  await expect(yourPacks(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Save as pack" })).toBeFocused();
});

test("a 30-character pack name fits at 375 px in both themes", async ({ page }) => {
  const longName = "W".repeat(SAVED_PACK_NAME_MAX_LEN);
  await page.goto("/");
  await typeCards(page, [FIRST]);
  await savePackAs(page, longName);
  await expect(yourPacks(page)).toBeVisible();
  await expect(page.getByText(longName, { exact: true }).first()).toBeVisible();
  await expectFitsBothThemes(page);
});
