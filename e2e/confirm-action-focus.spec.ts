import { expect, test, type Page } from "@playwright/test";
import { startRound } from "./helpers";

const PROMPTS = [{ text: "Name a fruit", answers: [{ text: "apple" }] }];

async function openAsHost(page: Page, roomId: string, hostToken: string) {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify({ role: "host", token: hostToken })],
  );
  await page.goto(`/r/${roomId}`);
}

const dismissals = [
  ["Cancel", (page: Page) => page.getByRole("button", { name: "Never mind" }).last().click()],
  ["Escape", (page: Page) => page.keyboard.press("Escape")],
] as const;

for (const [name, dismiss] of dismissals) {
  test(`${name} on the open End game confirmation puts focus back on End game`, async ({ page, request }) => {
    const { roomId, hostToken } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
    await openAsHost(page, roomId, hostToken);

    const endGame = page.getByRole("button", { name: "End game", exact: true });
    await endGame.click();
    await expect(page.getByRole("button", { name: "Yes, end it", exact: true })).toBeFocused();

    await dismiss(page);
    await expect(endGame).toBeFocused();
  });

  test(`${name} on one Remove confirmation focuses that player's Remove and leaves the other confirmation open`, async ({
    page,
    request,
  }) => {
    const { roomId, hostToken } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake", "Casey"]);
    await openAsHost(page, roomId, hostToken);

    await page.getByRole("button", { name: "Remove Blake", exact: true }).click();
    await page.getByRole("button", { name: "Remove Casey", exact: true }).click();
    const blakeConfirm = page.getByRole("button", { name: "Confirm remove Blake" });
    await expect(blakeConfirm).toBeVisible();
    await expect(page.getByRole("button", { name: "Confirm remove Casey" })).toBeFocused();

    await dismiss(page);

    await expect(blakeConfirm).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove Casey", exact: true })).toBeFocused();
  });
}

test("confirming Remove removes only that player", async ({ page, request }) => {
  const { roomId, hostToken } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake", "Casey"]);
  await openAsHost(page, roomId, hostToken);

  await page.getByRole("button", { name: "Remove Avery", exact: true }).click();
  await page.getByRole("button", { name: "Confirm remove Avery" }).click();

  await expect(page.getByRole("list", { name: "Players" }).getByText("Avery")).toHaveCount(0);
});

test("confirming End game ends the game and the End game trigger is gone", async ({ page, request }) => {
  const { roomId, hostToken } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
  await openAsHost(page, roomId, hostToken);

  await page.getByRole("button", { name: "End game", exact: true }).click();
  await page.getByRole("button", { name: "Yes, end it", exact: true }).click();

  await expect(page.getByRole("button", { name: "End game", exact: true })).toHaveCount(0);
});
