import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const PASSWORD = "e2e-password";

const bearer = (id: string, token: string) => ({ authorization: `Bearer ${id}.${token}` });

/** A room whose one prompt lists Krillin with the alias Kuririn; the browser player joins through the page, a second player by API, and the host starts the round. */
async function startedRoom(page: Page, request: APIRequestContext) {
  const created = await request.post("/api/rooms", {
    data: {
      password: PASSWORD,
      timerSeconds: 60,
      prompts: [{ text: "Name a Dragon Ball character", answers: [{ text: "Krillin", aliases: ["Kuririn"] }] }],
    },
  });
  expect(created.status()).toBe(201);
  const { roomId, hostToken } = (await created.json()) as { roomId: string; hostToken: string };

  await page.goto(`/r/${roomId}`);
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill("Avery");
  await page.getByRole("button", { name: "Join" }).click();
  await expect(page.getByText("Waiting for the host to start")).toBeVisible();

  const joined = await request.post(`/api/rooms/${roomId}/join`, { data: { password: PASSWORD, name: "Blake" } });
  expect(joined.status()).toBe(201);
  const started = await request.post(`/api/rooms/${roomId}/advance`, {
    headers: bearer("host", hostToken),
    data: { from: { phase: "lobby", roundIndex: null } },
  });
  expect(started.status()).toBe(200);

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
  await expect(page.getByText("Your answer: Krillin")).toBeVisible();
});

test("an alias shows the entry name it is corrected to", async ({ page, request }) => {
  const answer = await startedRoom(page, request);

  await answer.fill("Kuririn");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("Kuririn -> Krillin")).toBeVisible();
});
