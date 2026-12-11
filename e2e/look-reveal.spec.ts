import { expect, test, type Locator, type Page } from "@playwright/test";
import { ANSWER_MAX_LEN, NAME_MAX_LEN } from "../src/lib/game/limits";
import type { RoomView } from "../src/lib/game/types";
import {
  expectFitsBothThemes,
  expectStillUnderReducedMotion,
  startRound,
  type AuthHeaders,
  type RoundPlayer,
} from "./helpers";

const LONG_NAME = "N".repeat(NAME_MAX_LEN);
const LONG_ANSWER = "abcdefghij".repeat(Math.ceil(ANSWER_MAX_LEN / 10)).slice(0, ANSWER_MAX_LEN);
const SCHOOL_NAMES = [LONG_NAME, ...Array.from({ length: 8 }, (_, i) => `Fin${i}`)];
const ROUND_SECONDS = 30;

type Viewer = { role: "host"; token: string } | { role: "player"; playerId: string; token: string };
type Setup = { roomId: string; host: Viewer; player: Viewer };

let setup: Setup;

async function openAs(page: Page, roomId: string, viewer: Viewer) {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify(viewer)],
  );
  await page.goto(`/r/${roomId}`);
  await expect(page.getByText("Swam alone. Safe.")).toBeVisible();
}

const cards = (page: Page) => page.locator("ol > li");
const stamp = (page: Page) => page.locator('[aria-hidden="true"]', { hasText: /^SCHOOLED/ });
const cardWith = (page: Page, text: string | RegExp) => cards(page).filter({ hasText: text });
const fishOf = (card: Locator) => card.locator("svg");

const transformOf = (fish: Locator) => fish.evaluate((el) => getComputedStyle(el).transform);

function isHalfTurn(transform: string): boolean {
  const values = transform.match(/matrix\(([^)]+)\)/)?.[1].split(",").map(Number);
  if (!values) return false;
  const [a, b, c, d] = values;
  return Math.abs(a + 1) < 1e-6 && Math.abs(d + 1) < 1e-6 && Math.abs(b) < 1e-6 && Math.abs(c) < 1e-6;
}

test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ playwright }, testInfo) => {
  test.setTimeout(ROUND_SECONDS * 1000 + 60_000);
  const baseURL = testInfo.project.use.baseURL!;
  const request = await playwright.request.newContext({ baseURL });
  const names = [...SCHOOL_NAMES, "Solo", "Ray", "Nia"];
  const { roomId, hostToken, host, players } = await startRound(
    request,
    { prompts: [{ text: "Name a long thing", answers: [] }], timerSeconds: ROUND_SECONDS },
    names,
  );
  const answerOf = (player: RoundPlayer) => {
    if (SCHOOL_NAMES.includes(player.name)) return LONG_ANSWER;
    return player.name === "Solo" ? "Alone" : player.name === "Ray" ? "Spam" : null;
  };
  for (const player of players) {
    const text = answerOf(player);
    if (text === null) continue;
    const sent = await request.post(`/api/rooms/${roomId}/answer`, {
      headers: player.headers,
      data: { roundIndex: 0, text, confirmUnlisted: true },
    });
    expect(sent.status()).toBe(200);
  }

  const stateOf = async (headers: AuthHeaders) =>
    (await (await request.get(`/api/rooms/${roomId}/state`, { headers })).json()) as RoomView;
  await expect.poll(async () => (await stateOf(host)).phase, { timeout: ROUND_SECONDS * 1000 + 30_000 }).toBe("revealed");

  const ray = players.find((p) => p.name === "Ray")!;
  const rejected = await request.post(`/api/rooms/${roomId}/review`, {
    headers: host,
    data: { roundIndex: 0, op: { type: "reject", playerId: ray.playerId } },
  });
  expect(rejected.status()).toBe(200);
  await request.dispose();

  const viewer = players[0];
  setup = {
    roomId,
    host: { role: "host", token: hostToken },
    player: { role: "player", playerId: viewer.playerId, token: viewer.token },
  };
});

for (const who of ["player", "host"] as const) {
  test.describe(`the reveal as the ${who}`, () => {
    test.beforeEach(async ({ page }) => {
      await openAs(page, setup.roomId, setup[who]);
    });

    test("every card type fits 375 px in both themes and each stamp stays inside its card", async ({ page }) => {
      await expect(cards(page)).toHaveCount(4);
      await expect(stamp(page)).toHaveCount(1);
      await expect(page.getByText("Disqualified by the host.")).toBeVisible();
      await expect(page.getByText("Floating.")).toBeVisible();
      await expectFitsBothThemes(page);

      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((animation) => ["swimin", "stamp"].includes((animation as CSSAnimation).animationName))
            .map((animation) => animation.finished),
        ),
      );
      const overflowing = await cards(page).evaluateAll((items) =>
        items.filter((item) => item.scrollWidth > item.clientWidth).map((item) => item.textContent),
      );
      expect(overflowing).toEqual([]);
      const stampBox =(await stamp(page).boundingBox())!;
      const cardBox = (await cardWith(page, /SCHOOLED/).boundingBox())!;
      expect(stampBox.x).toBeGreaterThanOrEqual(cardBox.x);
      expect(stampBox.y).toBeGreaterThanOrEqual(cardBox.y);
      expect(stampBox.x + stampBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);
      expect(stampBox.y + stampBox.height).toBeLessThanOrEqual(cardBox.y + cardBox.height);
    });

    test("the Schooled! text takes no visible room, while the stamp and captions show, and the rejected bar is the page's red", async ({
      page,
    }) => {
      const marks = page.getByText("Schooled!");
      await expect(marks).toHaveCount(3);
      for (const mark of await marks.all()) {
        const box = (await mark.boundingBox())!;
        expect(box.width).toBeLessThanOrEqual(1);
        expect(box.height).toBeLessThanOrEqual(1);
      }
      await expect(stamp(page)).toBeVisible();
      for (const caption of ["Floating.", "Disqualified by the host."]) {
        await expect(page.getByText(caption)).toBeVisible();
      }

      for (const colorScheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme });
        const red = await page.evaluate(() => {
          const probe = document.createElement("div");
          probe.style.backgroundColor = "var(--red)";
          document.body.append(probe);
          const resolved = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return resolved;
        });
        const bar = await cardWith(page, "Disqualified by the host.")
          .locator("svg + span")
          .evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(red, `${colorScheme} red resolves`).not.toBe("rgba(0, 0, 0, 0)");
        expect(bar, `${colorScheme} bar`).toBe(red);
      }
    });

    test("the stamp animates in by name, the poll replays nothing, and reduced motion shows everything in place", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      expect(await stamp(page).evaluate((el) => getComputedStyle(el).animationName)).toBe("stamp");

      await page.waitForResponse((res) => res.url().includes("/state"));
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const replayed = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && ["swimin", "stamp"].includes((a as CSSAnimation).animationName)).length,
      );
      expect(replayed).toBe(0);

      await expectStillUnderReducedMotion(page);
      for (const card of await cards(page).all()) {
        await expect(card).toBeVisible();
        expect(await card.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
      }
      for (const fish of await page.locator("ol svg").all()) await expect(fish).toBeVisible();
    });

    test("only the no-answer fish is turned belly-up", async ({ page }) => {
      expect(isHalfTurn(await transformOf(fishOf(cardWith(page, "Floating.")).first()))).toBe(true);
      const schoolFish = await fishOf(cardWith(page, /SCHOOLED/)).all();
      expect(schoolFish.length).toBeGreaterThan(1);
      for (const fish of schoolFish) expect(isHalfTurn(await transformOf(fish))).toBe(false);
    });
  });
}

test("the host's first Reject is covered by nothing, enabled at once, and sends its request", async ({ page }) => {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${setup.roomId.toLowerCase()}`, JSON.stringify(setup.host)],
  );
  await page.goto(`/r/${setup.roomId}`);
  const reject = cards(page).first().getByRole("button", { name: /^Reject / }).first();
  await reject.waitFor({ state: "attached" });

  const covered = await reject.evaluate((button) => {
    const { left, top, width, height } = button.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    return { top: hit !== null && button.contains(hit), disabled: (button as HTMLButtonElement).disabled };
  });
  expect(covered).toEqual({ top: true, disabled: false });

  const request = page.waitForRequest((req) => req.url().endsWith("/review") && req.method() === "POST");
  await reject.click({ force: true });
  expect((await request).postDataJSON()).toMatchObject({ roundIndex: 0, op: { type: "reject" } });
});
