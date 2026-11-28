import { expect, test, type Locator, type Page } from "@playwright/test";
import { ANSWER_MAX_LEN, NAME_MAX_LEN } from "../src/lib/game/limits";

const PASSWORD = "e2e-password";
const VIEWPORT_WIDTH = 375;
const LONG_NAME = "N".repeat(NAME_MAX_LEN);
const LONG_ANSWER = "abcdefghij".repeat(Math.ceil(ANSWER_MAX_LEN / 10)).slice(0, ANSWER_MAX_LEN);
const TYPO = `z${LONG_ANSWER.slice(1)}`;

const bearer = (id: string, token: string) => ({ authorization: `Bearer ${id}.${token}` });

async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(clientWidth).toBe(VIEWPORT_WIDTH);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

const computed = (locator: Locator, property: "overflowWrap" | "wordBreak") =>
  locator.evaluate((el, prop) => getComputedStyle(el)[prop], property);

test("long unbroken names and answers fit 375 px in the lobby, round, and reveal", async ({ page, request }) => {
  const created = await request.post("/api/rooms", {
    data: {
      password: PASSWORD,
      timerSeconds: 60,
      prompts: [{ text: "Name a long thing", answers: [{ text: LONG_ANSWER }] }],
    },
  });
  expect(created.status()).toBe(201);
  const { roomId, hostToken } = (await created.json()) as { roomId: string; hostToken: string };

  await page.goto(`/r/${roomId}`);
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill(LONG_NAME);
  await page.getByRole("button", { name: "Join" }).click();
  await expect(page.getByText("Waiting for the host to start")).toBeVisible();
  await expect(page.getByText(LONG_NAME)).toBeVisible();
  await expectNoHorizontalOverflow(page);

  const joined = await request.post(`/api/rooms/${roomId}/join`, { data: { password: PASSWORD, name: "Blake" } });
  expect(joined.status()).toBe(201);
  const second = (await joined.json()) as { playerId: string; token: string };
  const started = await request.post(`/api/rooms/${roomId}/advance`, {
    headers: bearer("host", hostToken),
    data: { from: { phase: "lobby", roundIndex: null } },
  });
  expect(started.status()).toBe(200);

  const answer = page.getByLabel("Your answer", { exact: true });
  await answer.fill(TYPO);
  await page.getByRole("button", { name: "Submit" }).click();
  const suggestion = page.getByText(`${TYPO} -> ${LONG_ANSWER}`);
  await expect(suggestion).toBeVisible();
  await expectNoHorizontalOverflow(page);
  expect(await computed(suggestion, "overflowWrap")).toBe("anywhere");
  expect(await computed(suggestion, "wordBreak")).toBe("normal");

  await page.getByRole("button", { name: "Submit" }).click();
  const own = page.getByText(`Your answer: ${LONG_ANSWER}`);
  await expect(own).toBeVisible();
  await expectNoHorizontalOverflow(page);
  expect(await computed(own, "overflowWrap")).toBe("anywhere");
  expect(await computed(own, "wordBreak")).toBe("normal");

  const answered = await request.post(`/api/rooms/${roomId}/answer`, {
    headers: bearer(second.playerId, second.token),
    data: { roundIndex: 0, text: LONG_ANSWER },
  });
  expect(answered.status()).toBe(200);
  await expect(page.getByRole("heading", { name: LONG_ANSWER })).toBeVisible();
  const group = page.locator("section").filter({ has: page.getByRole("heading", { name: LONG_ANSWER }) });
  await expect(group.getByText(LONG_NAME)).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
