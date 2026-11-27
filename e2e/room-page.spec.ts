import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const PASSWORD = "e2e-password";
const PLAYER_NAME = "Avery";
const VIEWPORT_WIDTH = 375;

async function createRoom(request: APIRequestContext) {
  const response = await request.post("/api/rooms", {
    data: {
      password: PASSWORD,
      timerSeconds: 60,
      prompts: [{ text: "Name a fruit", answers: [{ text: "apple" }] }],
    },
  });
  expect(response.ok()).toBe(true);
  const { roomId } = (await response.json()) as { roomId: string };
  return roomId;
}

async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(clientWidth).toBe(VIEWPORT_WIDTH);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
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
  await page.getByRole("button", { name: "Join" }).click();

  await expect(page.getByText("Waiting for the host to start")).toBeVisible();
  await expect(page.getByText(PLAYER_NAME)).toBeVisible();
  await expect(password).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
});
