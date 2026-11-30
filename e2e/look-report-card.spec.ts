import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { MAX_PLAYERS, NAME_MAX_LEN } from "../src/lib/game/limits";
import {
  PASSWORD,
  advanceFromLobby,
  bearer,
  createRoom,
  expectFitsBothThemes,
  expectStillUnderReducedMotion,
  joinPlayer,
  type AuthHeaders,
  type RoundPlayer,
} from "./helpers";

const VIEWPORT_HEIGHT = 667;
const SHARED_ANSWER = "Shared";

type EndedRoom = { roomId: string; viewerName: string };

/**
 * Joins the viewer through the page, then `playerCount - 1` more by API, and plays one round per entry of
 * `schooledPerRound`: in round r the first `schooledPerRound[r]` players (the viewer first) give the same
 * answer and every other player gives an answer of their own, so player i drinks once per entry above i.
 */
async function endedRoom(
  page: Page,
  request: APIRequestContext,
  names: string[],
  schooledPerRound: number[],
): Promise<EndedRoom> {
  const { roomId, hostToken } = await createRoom(request, {
    prompts: schooledPerRound.map((_, i) => ({ text: `Name a thing ${i + 1}`, answers: [{ text: SHARED_ANSWER }] })),
  });
  const host = bearer("host", hostToken);
  await page.goto(`/r/${roomId}`);
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill(names[0]);
  await page.getByRole("button", { name: "Join" }).click();
  await expect(page.getByText("Waiting for the host to start")).toBeVisible();

  const stored = await page.evaluate((key) => localStorage.getItem(key), `schools:session:${roomId.toLowerCase()}`);
  const { playerId, token } = JSON.parse(stored!) as { playerId: string; token: string };
  const players: RoundPlayer[] = [{ name: names[0], playerId, token, headers: bearer(playerId, token) }];
  for (const name of names.slice(1)) players.push(await joinPlayer(request, roomId, name));
  await advanceFromLobby(request, roomId, host);

  for (const [roundIndex, schooled] of schooledPerRound.entries()) {
    for (const [i, player] of players.entries()) {
      const text = i < schooled ? SHARED_ANSWER : `${player.name} alone`;
      const sent = await request.post(`/api/rooms/${roomId}/answer`, { headers: player.headers, data: { roundIndex, text } });
      expect(sent.status()).toBe(200);
    }
    await closeRound(request, roomId, host, roundIndex);
  }
  await expect(page.getByRole("region", { name: "Report card" })).toBeVisible();
  return { roomId, viewerName: names[0] };
}

async function closeRound(request: APIRequestContext, roomId: string, host: AuthHeaders, roundIndex: number) {
  const state = await request.get(`/api/rooms/${roomId}/state`, { headers: host });
  expect((await state.json()).phase).toBe("revealed");
  const advanced = await request.post(`/api/rooms/${roomId}/advance`, {
    headers: host,
    data: { from: { phase: "revealed", roundIndex } },
  });
  expect(advanced.status()).toBe(200);
}

const card = (page: Page) => page.getByRole("region", { name: "Report card" });

test.describe("report card", () => {
  const FIT_NAMES = Array.from({ length: 30 }, (_, i) => `Student${String(i).padStart(2, "0")}`);
  // Student i drinks once per entry above i: 7 for players 0 and 1, 0 for players 26 to 29.
  const FIT_ROUNDS = [26, 22, 18, 14, 10, 6, 2];

  test("30 players fit one 375x667 screen in both themes, with every mark on screen", async ({ page, request }) => {
    expect(FIT_NAMES).toHaveLength(30);
    for (const name of FIT_NAMES) expect(name.length).toBeLessThanOrEqual(10);
    await endedRoom(page, request, FIT_NAMES, FIT_ROUNDS);

    const region = card(page);
    expect(await region.getByRole("listitem").count()).toBe(30);
    expect(await region.getByRole("list").evaluate((ul) => getComputedStyle(ul).columnCount)).toBe("2");
    expect(await region.locator("[data-slash]").count()).toBeGreaterThan(0);
    await expect(region.getByText(/^\+\d+$/).first()).toBeVisible();
    await expect(region.getByText("Most schooled").first()).toBeVisible();
    await expect(region.getByText("Teacher's pet").first()).toBeVisible();
    await expect(region.getByText("you", { exact: true })).toBeVisible();

    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await page.evaluate(() => window.scrollTo(0, 0));
      const box = (await region.boundingBox())!;
      expect(box.y + box.height, `${colorScheme} card bottom`).toBeLessThanOrEqual(VIEWPORT_HEIGHT);
      const scrolls = await region.evaluate((el) => ({
        vertical: el.scrollHeight > el.clientHeight,
        horizontal: el.scrollWidth > el.clientWidth,
      }));
      expect(scrolls, `${colorScheme} internal scroll`).toEqual({ vertical: false, horizontal: false });
    }
    await expectFitsBothThemes(page);
    await expectStillUnderReducedMotion(page);
  });

  test("a full room of longest names fits in both themes with each name in full and the pill and count on one line", async ({
    page,
    request,
  }) => {
    const names = Array.from({ length: MAX_PLAYERS }, (_, i) => {
      const n = String(i).padStart(2, "0");
      return i % 2 === 0 ? `${"N".repeat(NAME_MAX_LEN - 2)}${n}` : `${n} Alexandra Barthol`;
    });
    for (const name of names) expect(name).toHaveLength(NAME_MAX_LEN);
    expect(names.some((name) => name.includes(" "))).toBe(true);
    expect(names.some((name) => !name.includes(" "))).toBe(true);
    await endedRoom(page, request, names, [40, 20, 10, 2]);

    const region = card(page);
    expect(await region.getByRole("listitem").count()).toBe(MAX_PLAYERS);
    await expectFitsBothThemes(page);
    await expectStillUnderReducedMotion(page);

    for (const name of names) {
      const el = region.getByText(name, { exact: true });
      await expect(el).toBeVisible();
      expect(await el.evaluate((node) => node.scrollWidth <= node.clientWidth), name).toBe(true);
    }

    const viewerRow = region.getByRole("listitem").filter({ has: page.getByText("you", { exact: true }) });
    await expect(viewerRow).toHaveCount(1);
    for (const text of [viewerRow.getByText("you", { exact: true }), viewerRow.getByText(/ drinks?$/)]) {
      const lines = await text.evaluate((node) => {
        const lineHeight = parseFloat(getComputedStyle(node).lineHeight);
        return node.getBoundingClientRect().height / lineHeight;
      });
      expect(lines).toBeLessThan(1.5);
    }
  });
});
