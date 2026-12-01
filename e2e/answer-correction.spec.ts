import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { PASSWORD, advanceFromLobby, bearer, createRoom, joinPlayer } from "./helpers";

/** A room whose one prompt lists Krillin with the alias Kuririn; the browser player joins through the page, a second player by API, and the host starts the round. */
async function startedRoom(page: Page, request: APIRequestContext) {
  const { roomId, hostToken } = await createRoom(request, {
    prompts: [{ text: "Name a Dragon Ball character", answers: [{ text: "Krillin", aliases: ["Kuririn"] }] }],
  });

  await page.goto(`/r/${roomId}`);
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill("Avery");
  await page.getByRole("button", { name: "Dive in" }).click();
  await expect(page.getByText("Waiting for the host to start")).toBeVisible();

  await joinPlayer(request, roomId, "Blake");
  await advanceFromLobby(request, roomId, bearer("host", hostToken));

  const answer = page.getByLabel("Your answer", { exact: true });
  await expect(answer).toBeVisible();
  return answer;
}

test("a close typo shows the entry name and the second Submit stores it", async ({ page, request }) => {
  const answer = await startedRoom(page, request);

  await answer.fill("krillion");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("krillion -> Krillin")).toBeVisible();
  await expect(answer).toHaveValue("krillion");

  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("Locked in: Krillin. No take-backs.")).toBeVisible();
});

test("an alias shows the entry name it is corrected to", async ({ page, request }) => {
  const answer = await startedRoom(page, request);

  await answer.fill("Kuririn");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("Kuririn -> Krillin")).toBeVisible();
});
