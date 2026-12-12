import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { joinPlayer, startRound } from "./helpers";

const TWO_PROMPTS = [
  { text: "Name a fruit", answers: [{ text: "apple" }] },
  { text: "Name a color", answers: [{ text: "red" }] },
];
const ONE_PROMPT = [TWO_PROMPTS[0]];

const NOTE = /you play from the next round/i;

async function openAs(browser: Browser, roomId: string, viewer: { playerId: string; token: string }): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const page = await context.newPage();
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify({ role: "player", ...viewer })],
  );
  await page.goto(`/r/${roomId}`);
  return page;
}

async function reveal(request: APIRequestContext, roomId: string, host: { authorization: string }) {
  const res = await request.post(`/api/rooms/${roomId}/end-round`, { headers: host, data: { roundIndex: 0 } });
  expect(res.status()).toBe(200);
}

test("a player who joins during a reveal is told they play from the next round, and still waits for the host", async ({
  browser,
  request,
}) => {
  const { roomId, host, players } = await startRound(request, { prompts: TWO_PROMPTS }, ["Ann", "Bob"]);
  await reveal(request, roomId, host);
  const cy = await joinPlayer(request, roomId, "Cy");

  const cyPage = await openAs(browser, roomId, cy);
  const annPage = await openAs(browser, roomId, players[0]);

  await expect(cyPage.getByText("Waiting for the host")).toBeVisible();
  await expect(cyPage.getByText(NOTE)).toBeVisible();
  await expect(annPage.getByText("Waiting for the host")).toBeVisible();
  await expect(annPage.getByText(NOTE)).toHaveCount(0);

  await cyPage.context().close();
  await annPage.context().close();
});

test("on the last round a late joiner gets no next-round note in the reveal and still waits for the host", async ({
  browser,
  request,
}) => {
  const { roomId, host } = await startRound(request, { prompts: ONE_PROMPT }, ["Ann", "Bob"]);
  await reveal(request, roomId, host);
  const cy = await joinPlayer(request, roomId, "Cy");

  const cyPage = await openAs(browser, roomId, cy);

  await expect(cyPage.getByText("Waiting for the host")).toBeVisible();
  await expect(cyPage.getByText(NOTE)).toHaveCount(0);

  await cyPage.context().close();
});

test("a late joiner sees the mid-round note while answering an earlier round, and none on the last round", async ({
  browser,
  request,
}) => {
  const early = await startRound(request, { prompts: TWO_PROMPTS }, ["Ann", "Bob"]);
  const last = await startRound(request, { prompts: ONE_PROMPT }, ["Ann", "Bob"]);
  const earlyCy = await joinPlayer(request, early.roomId, "Cy");
  const lastCy = await joinPlayer(request, last.roomId, "Cy");

  const earlyPage = await openAs(browser, early.roomId, earlyCy);
  const lastPage = await openAs(browser, last.roomId, lastCy);

  await expect(earlyPage.getByText(NOTE)).toBeVisible();
  await expect(lastPage.getByRole("heading", { name: "Name a fruit" })).toBeVisible();
  await expect(lastPage.getByText(NOTE)).toHaveCount(0);

  await earlyPage.context().close();
  await lastPage.context().close();
});
