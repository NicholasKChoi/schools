import { expect, test, type Locator } from "@playwright/test";
import { ANSWER_MAX_LEN, NAME_MAX_LEN } from "../src/lib/game/limits";
import { PASSWORD, advanceFromLobby, bearer, createRoom, expectNoHorizontalOverflow, joinPlayer } from "./helpers";

const LONG_NAME = "N".repeat(NAME_MAX_LEN);
const LONG_ANSWER = "abcdefghij".repeat(Math.ceil(ANSWER_MAX_LEN / 10)).slice(0, ANSWER_MAX_LEN);
const TYPO = `z${LONG_ANSWER.slice(1)}`;

const computed = (locator: Locator, property: "overflowWrap" | "wordBreak") =>
  locator.evaluate((el, prop) => getComputedStyle(el)[prop], property);

test("long unbroken names and answers fit 375 px in the lobby, round, and reveal", async ({ page, request }) => {
  const { roomId, hostToken } = await createRoom(request, {
    prompts: [{ text: "Name a long thing", answers: [{ text: LONG_ANSWER }] }],
  });

  await page.goto(`/r/${roomId}`);
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill(LONG_NAME);
  await page.getByRole("button", { name: "Dive in" }).click();
  await expect(page.getByText("Waiting for the host to start")).toBeVisible();
  await expect(page.getByText(LONG_NAME)).toBeVisible();
  await expectNoHorizontalOverflow(page);

  const second = await joinPlayer(request, roomId, "Blake");
  await advanceFromLobby(request, roomId, bearer("host", hostToken));

  const answer = page.getByLabel("Your answer", { exact: true });
  await answer.fill(TYPO);
  await page.getByRole("button", { name: "Submit" }).click();
  const suggestion = page.getByText(`${TYPO} -> ${LONG_ANSWER}`);
  await expect(suggestion).toBeVisible();
  await expectNoHorizontalOverflow(page);
  expect(await computed(suggestion, "overflowWrap")).toBe("anywhere");
  expect(await computed(suggestion, "wordBreak")).toBe("normal");

  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText(`Locked in: ${LONG_ANSWER}. No take-backs.`)).toBeVisible();
  const own = page.getByText(LONG_ANSWER, { exact: true });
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
