import { expect, test, type Locator, type Page } from "@playwright/test";
import { fallbackFishColor, type FishColor } from "../src/lib/game/fish-color";
import type { RoomView } from "../src/lib/game/types";
import { advanceFromLobby, bearer, createRoom, joinPlayer, type AuthHeaders, type RoundPlayer } from "./helpers";

const NAMES = ["Ann", "Ben", "Cy", "Di", "Ed", "Flo"];

type Viewer = { role: "host"; token: string };

let roomId: string;
let host: AuthHeaders;
let hostViewer: Viewer;
let players: Record<string, RoundPlayer>;
let colors: Record<string, FishColor>;

async function openAsHost(page: Page) {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify(hostViewer)],
  );
  await page.goto(`/r/${roomId}`);
}

/** The rgb string the browser computes for the player's fish color token, read off a probe element. */
async function tokenColor(page: Page, color: FishColor): Promise<string> {
  return page.evaluate((index) => {
    const probe = document.createElement("span");
    probe.style.color = `var(--f${index + 1})`;
    document.body.append(probe);
    const rgb = getComputedStyle(probe).color;
    probe.remove();
    return rgb;
  }, color);
}

const colorOf = (el: Locator) => el.evaluate((node) => getComputedStyle(node).color);

/** Each name is one element in scope whose computed color is the token of its expected fish color. */
async function expectNameColors(page: Page, scope: Locator, expected: Record<string, FishColor>) {
  const actual: Record<string, string> = {};
  const wanted: Record<string, string> = {};
  for (const [name, color] of Object.entries(expected)) {
    const nameEl = scope.getByText(name, { exact: true });
    await expect(nameEl).toHaveCount(1);
    actual[name] = await colorOf(nameEl);
    wanted[name] = await tokenColor(page, color);
  }
  expect(actual).toEqual(wanted);
}

async function post(page: Page, path: string, headers: AuthHeaders, data: unknown) {
  const res = await page.request.post(`/api/rooms/${roomId}/${path}`, { headers, data });
  expect(res.status()).toBe(200);
}

test.describe.configure({ mode: "serial" });

/** Di's fallback color must differ from her assigned color and from color 0, so the removed-player check cannot pass by coincidence. */
const fallbackIsDistinguishable = (di: RoundPlayer, assigned: FishColor) => {
  const fallback = fallbackFishColor(di.playerId);
  return fallback !== assigned && fallback !== 0;
};

test.beforeAll(async ({ playwright }, testInfo) => {
  const request = await playwright.request.newContext({ baseURL: testInfo.project.use.baseURL! });
  for (let attempt = 0; attempt < 40; attempt++) {
    const created = await createRoom(request, { prompts: [{ text: "Name a character", answers: [] }] });
    roomId = created.roomId;
    host = bearer("host", created.hostToken);
    hostViewer = { role: "host", token: created.hostToken };
    players = {};
    for (const name of NAMES) players[name] = await joinPlayer(request, roomId, name);
    const removed = await request.post(`/api/rooms/${roomId}/remove`, {
      headers: host,
      data: { playerId: players.Ann.playerId },
    });
    expect(removed.status()).toBe(200);
    const state = (await (await request.get(`/api/rooms/${roomId}/state`, { headers: host })).json()) as RoomView;
    colors = Object.fromEntries(state.players.map((p) => [p.name, p.color]));
    if (fallbackIsDistinguishable(players.Di, colors.Di)) break;
  }
  expect(fallbackIsDistinguishable(players.Di, colors.Di)).toBe(true);
  await request.dispose();
});

test("lobby names take each player's own color, not their list position", async ({ page }) => {
  await openAsHost(page);
  const list = page.getByRole("list", { name: "Players" });
  await expect(list.getByText("Ben", { exact: true })).toBeVisible();

  expect(colors).toEqual({ Ben: 1, Cy: 2, Di: 3, Ed: 4, Flo: 0 });
  await expectNameColors(page, list, colors);

  await page.getByRole("button", { name: "Remove Ben" }).click();
  await expect(page.getByRole("button", { name: "Confirm remove Ben" })).toBeVisible();
});

test("answering progress list colors each name by its own color", async ({ page }) => {
  await advanceFromLobby(page.request, roomId, host);
  await post(page, "answer", players.Ben.headers, { roundIndex: 0, text: "Goku" });
  await openAsHost(page);

  const progress = page.getByRole("list", { name: "Answers in" });
  await expect(progress.getByText("Ben", { exact: true })).toBeVisible();
  await expectNameColors(page, progress, colors);
});

test("reveal names match their fish for a schooled run, a lone answer, a disqualified player, and a removed player", async ({ page }) => {
  await post(page, "answer", players.Cy.headers, { roundIndex: 0, text: "Goku" });
  await post(page, "answer", players.Flo.headers, { roundIndex: 0, text: "Goku" });
  await post(page, "answer", players.Di.headers, { roundIndex: 0, text: "Vegeta" });
  await post(page, "answer", players.Ed.headers, { roundIndex: 0, text: "Spam" });
  await openAsHost(page);
  await expect(page.getByText("Swam alone. Safe.").first()).toBeVisible();
  await post(page, "review", host, { roundIndex: 0, op: { type: "reject", playerId: players.Ed.playerId } });
  await page.reload();

  const cardOf = (text: string | RegExp) => page.locator("ol > li").filter({ hasText: text });
  const schooled = cardOf(/SCHOOLED/).filter({ hasText: "Cy" });
  await expect(schooled).toHaveCount(1);
  await expectNameColors(page, schooled, { Ben: colors.Ben, Cy: colors.Cy, Flo: colors.Flo });

  const lone = cardOf("Swam alone. Safe.").filter({ hasText: "Di" });
  await expect(lone).toHaveCount(1);
  await expectNameColors(page, lone, { Di: colors.Di });
  expect(await colorOf(lone.getByText("Di", { exact: true }))).toBe(await colorOf(lone.locator("svg").first()));

  const rejected = cardOf("Disqualified by the host.");
  await expect(rejected).toHaveCount(1);
  await expectNameColors(page, rejected, { Ed: colors.Ed });

  await post(page, "remove", host, { playerId: players.Di.playerId });
  await page.reload();
  const goneLone = cardOf("Swam alone. Safe.").filter({ hasText: "Di" });
  await expect(goneLone.getByText("Di", { exact: true })).toBeVisible();
  const fallback = fallbackFishColor(players.Di.playerId);
  await expectNameColors(page, goneLone, { Di: fallback });
  expect(await colorOf(goneLone.getByText("Di", { exact: true }))).toBe(await colorOf(goneLone.locator("svg").first()));
});

test("reveal keeps the reject and select buttons' accessible names", async ({ page }) => {
  await openAsHost(page);
  await expect(page.getByRole("button", { name: "Reject Cy's answer" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Undo rejecting Ed's answer" })).toHaveCount(1);
});

test("ended summary rows color each name and keep one element per name", async ({ page }) => {
  await post(page, "end", host, { from: { phase: "revealed", roundIndex: 0 } });
  await openAsHost(page);
  const rows = page.getByRole("list", { name: "Drinks per player" });
  await expect(rows.getByText("Ben", { exact: true })).toBeVisible();
  await expectNameColors(page, rows, { Ben: colors.Ben, Cy: colors.Cy, Ed: colors.Ed, Flo: colors.Flo });
});
