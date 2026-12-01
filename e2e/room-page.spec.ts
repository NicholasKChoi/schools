import { expect, test, type APIRequestContext } from "@playwright/test";
import { PASSWORD, createRoom as createRoomByApi, expectNoHorizontalOverflow } from "./helpers";

const PLAYER_NAME = "Avery";

async function createRoom(request: APIRequestContext) {
  const { roomId } = await createRoomByApi(request, { prompts: [{ text: "Name a fruit", answers: [{ text: "apple" }] }] });
  return roomId;
}

test("a created room can be joined and shown in the lobby without horizontal scroll", async ({
  page,
  request,
}) => {
  const roomId = await createRoom(request);

  await page.goto(`/r/${roomId}`);
  const password = page.getByLabel("Room password");
  await expect(password).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await password.fill(PASSWORD);
  await page.getByLabel("Your name").fill(PLAYER_NAME);
  await page.getByRole("button", { name: "Dive in" }).click();

  await expect(page.getByText("Waiting for the host to start")).toBeVisible();
  await expect(page.getByText(PLAYER_NAME)).toBeVisible();
  await expect(password).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
});
