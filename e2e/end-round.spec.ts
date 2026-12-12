import { expect, test, type Browser, type Page } from "@playwright/test";
import type { RoomView } from "../src/lib/game/types";
import { startRound } from "./helpers";

const PROMPTS = [{ text: "Name a fruit", answers: [{ text: "apple" }] }];

type Viewer = { role: "host"; token: string } | { role: "player"; playerId: string; token: string };

async function openAs(browser: Browser, roomId: string, viewer: Viewer): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const page = await context.newPage();
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify(viewer)],
  );
  await page.goto(`/r/${roomId}`);
  return page;
}

const noAnswerCard = (page: Page) => page.locator("ol > li").filter({ hasText: "No answer" });

test("Pencils down reveals the round on the host phone, schools the silent player, and reaches the silent phone", async ({
  browser,
  request,
}) => {
  const { roomId, hostToken, players } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
  const [avery, blake] = players;
  const answered = await request.post(`/api/rooms/${roomId}/answer`, {
    headers: avery.headers,
    data: { roundIndex: 0, text: "apple" },
  });
  expect(answered.status()).toBe(200);

  const hostPage = await openAs(browser, roomId, { role: "host", token: hostToken });
  const blakePage = await openAs(browser, roomId, { role: "player", playerId: blake.playerId, token: blake.token });
  await expect(blakePage.getByRole("heading", { name: "Name a fruit" })).toBeVisible();
  await expect(noAnswerCard(blakePage)).toHaveCount(0);

  await hostPage.getByRole("button", { name: "Pencils down", exact: true }).click();
  const confirm = hostPage.getByRole("button", { name: "Yes, pencils down", exact: true });
  await expect(confirm).toBeFocused();
  await confirm.click();

  await expect(noAnswerCard(hostPage)).toContainText("Blake");
  await expect(noAnswerCard(hostPage)).toContainText("Schooled!");
  await expect(noAnswerCard(hostPage)).not.toContainText("Avery");
  await expect(hostPage.locator("ol > li").filter({ hasText: "Avery" })).toContainText("apple");
  await expect(hostPage.getByRole("button", { name: "Pencils down", exact: true })).toHaveCount(0);

  await expect(noAnswerCard(blakePage)).toContainText("Blake");

  const late = await request.post(`/api/rooms/${roomId}/answer`, {
    headers: blake.headers,
    data: { roundIndex: 0, text: "apple" },
  });
  expect(late.status()).toBe(409);
  expect(((await late.json()) as { error: { code: string } }).error.code).toBe("round_closed");

  await hostPage.context().close();
  await blakePage.context().close();
});

test("end-round by the host reveals the round, and by a player is 403 not_host", async ({ request }) => {
  const { roomId, host, players } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);

  const byPlayer = await request.post(`/api/rooms/${roomId}/end-round`, {
    headers: players[0].headers,
    data: { roundIndex: 0 },
  });
  expect(byPlayer.status()).toBe(403);
  expect(((await byPlayer.json()) as { error: { code: string } }).error.code).toBe("not_host");

  const byHost = await request.post(`/api/rooms/${roomId}/end-round`, { headers: host, data: { roundIndex: 0 } });
  expect(byHost.status()).toBe(200);
  const view = (await byHost.json()) as RoomView;
  expect(view.phase).toBe("revealed");
  expect(view.reveal?.entries.map((e) => [e.name, e.answer, e.schooled])).toEqual([
    ["Avery", null, true],
    ["Blake", null, true],
  ]);
});
