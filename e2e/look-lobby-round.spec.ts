import { expect, test, type Page } from "@playwright/test";
import { NAME_MAX_LEN } from "../src/lib/game/limits";
import {
  PASSWORD,
  advanceFromLobby,
  bearer,
  createRoom,
  expectFitsBothThemes,
  expectNoHorizontalOverflow,
  expectStillUnderReducedMotion,
  joinPlayer,
  type RoundPlayer,
} from "./helpers";

const PROMPTS = [{ text: "Name a fruit", answers: [{ text: "apple" }] }];
const LONG_NAME = "N".repeat(NAME_MAX_LEN);
const MAX_FISH = 20;

const tank = (page: Page) => page.getByTestId("lobby-tank");
const rotatingLine = (page: Page) => page.locator("p[aria-hidden=true]").filter({ hasText: /^(Still filling|Everyone is here|The host is stalling)/ });
const tankHeight = (page: Page) => tank(page).evaluate((el) => el.getBoundingClientRect().height);

async function joinMany(request: Parameters<typeof joinPlayer>[0], roomId: string, count: number, from = 0) {
  for (let i = from; i < from + count; i++) await joinPlayer(request, roomId, `Guest${String(i).padStart(2, "0")}`);
}

async function openWithSession(page: Page, roomId: string, session: object) {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify(session)],
  );
  await page.goto(`/r/${roomId}`);
}

async function joinThroughForm(page: Page, roomId: string, name: string) {
  await page.goto(`/r/${roomId}`);
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Join" }).click();
  await expect(page.getByRole("heading", { name: "Class is in session." })).toBeVisible();
}

const runningAnimationNames = (page: Page, selector: string) =>
  page.evaluate(
    (sel) =>
      Array.from(document.querySelectorAll(sel)).flatMap((el) =>
        el
          .getAnimations()
          .filter((animation) => animation.playState === "running")
          .map((animation) => (animation as CSSAnimation).animationName),
      ),
    selector,
  );

test.describe("lobby", () => {
  test("the tank stays 96 px and draws at most 20 fish from 1 to 22 players, and fits both themes with a long name", async ({
    page,
    request,
  }) => {
    const { roomId } = await createRoom(request, { prompts: PROMPTS });
    await joinThroughForm(page, roomId, LONG_NAME);
    await expect(tank(page).locator("svg")).toHaveCount(1);
    expect(await tankHeight(page)).toBe(96);
    await expectFitsBothThemes(page);

    await joinMany(request, roomId, MAX_FISH - 1);
    await expect(tank(page).locator("svg")).toHaveCount(MAX_FISH);
    await expect(tank(page)).not.toContainText("more");
    expect(await tankHeight(page)).toBe(96);

    await joinMany(request, roomId, 2, MAX_FISH);
    await expect(tank(page)).toContainText("+2 more");
    await expect(tank(page).locator("svg")).toHaveCount(MAX_FISH);
    expect(await tankHeight(page)).toBe(96);
    await expectFitsBothThemes(page);
    await expectStillUnderReducedMotion(page);
  });

  test("the host's lobby fits both themes and is still under reduced motion, with no rotating line", async ({
    page,
    request,
  }) => {
    const { roomId, hostToken } = await createRoom(request, { prompts: PROMPTS });
    await joinMany(request, roomId, 3);
    await openWithSession(page, roomId, { role: "host", token: hostToken });

    await expect(page.getByRole("heading", { name: "You are hosting this room" })).toBeVisible();
    await expect(tank(page).locator("svg")).toHaveCount(3);
    await expect(rotatingLine(page)).toHaveCount(0);
    expect(await tankHeight(page)).toBe(96);
    await expectFitsBothThemes(page);
    await expectStillUnderReducedMotion(page);
  });

  test("a fish bobs with no motion preference, and a player who joins by API drifts in alone", async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const { roomId } = await createRoom(request, { prompts: PROMPTS });
    await joinThroughForm(page, roomId, "Avery");
    await expect(tank(page).locator("svg")).toHaveCount(1);
    expect(await runningAnimationNames(page, "[data-testid=lobby-tank] svg")).toContain("bob");

    await page.evaluate(() => {
      const started: string[] = [];
      (window as unknown as { started: string[] }).started = started;
      document.addEventListener("animationstart", (e) => started.push((e as AnimationEvent).animationName), true);
    });
    await joinPlayer(request, roomId, "Blake");

    await expect(tank(page).locator("svg")).toHaveCount(2);
    const drifts = () =>
      page.evaluate(() => (window as unknown as { started: string[] }).started.filter((name) => name === "drift").length);
    expect(await drifts()).toBe(1);
    await page.waitForTimeout(2_500);
    expect(await drifts()).toBe(1);
  });

  test("the lobby tank's flipped fish stays mirrored with and without motion, and an inline transform survives the bob", async ({
    page,
    request,
  }) => {
    const { roomId } = await createRoom(request, { prompts: PROMPTS });
    await joinMany(request, roomId, 3);
    await joinThroughForm(page, roomId, "Avery");
    const fish = tank(page).locator("svg");
    await expect(fish).toHaveCount(4);

    const scaleXs = () =>
      fish.evaluateAll((els) => els.map((el) => {
        const scale = getComputedStyle(el).scale;
        return scale === "none" ? 1 : parseFloat(scale);
      }),
    );
    const running = () =>
      fish.evaluateAll((els) => els.flatMap((el) => el.getAnimations()).filter((a) => a.playState === "running").length);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await running()).toBeGreaterThan(0);
    const bobbing = await scaleXs();
    expect(bobbing.filter((x) => x < 0)).toHaveLength(1);
    expect(bobbing.filter((x) => x >= 0)).toHaveLength(3);

    await fish.nth(bobbing.findIndex((x) => x < 0)).evaluate((el) => {
      el.style.transform = "rotate(10deg)";
    });
    const transforms = await fish.evaluateAll((els) =>
      els.filter((el) => el.style.transform === "rotate(10deg)").map((el) => getComputedStyle(el).transform),
    );
    expect(transforms).toHaveLength(1);
    expect(transforms[0]).toMatch(/^matrix\(0\.98\d*, 0\.17\d*, -0\.17\d*, 0\.98\d*, /);
    expect(await running()).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await running()).toBe(0);
    const still = await scaleXs();
    expect(still.filter((x) => x < 0)).toHaveLength(1);
    expect(still.filter((x) => x >= 0)).toHaveLength(3);
  });

  test("the rotating line advances with no preference and stops advancing once reduced motion is set", async ({
    page,
    request,
  }) => {
    const { roomId } = await createRoom(request, { prompts: PROMPTS });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.clock.install();
    await joinThroughForm(page, roomId, "Avery");
    const line = page.locator("p[aria-hidden=true].font-pencil");
    await expect(line).toHaveText("Still filling up.");

    await page.clock.runFor(8_000);
    await expect(line).toHaveText("Everyone is here that is coming.");
    await page.clock.runFor(8_000);
    await expect(line).toHaveText("The host is stalling. Probably.");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.runFor(8_000);
    await expect(line).toHaveText("The host is stalling. Probably.");
  });

  test("under reduced motion the line is still on its first line after more than 3 intervals", async ({ page, request }) => {
    const { roomId } = await createRoom(request, { prompts: PROMPTS });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.install();
    await joinThroughForm(page, roomId, "Avery");
    const line = page.locator("p[aria-hidden=true].font-pencil");

    for (let tick = 0; tick < 4; tick++) {
      await page.clock.runFor(8_000);
      await expect(line).toHaveText("Still filling up.");
    }
  });
});

test.describe("round", () => {
  async function openRound(page: Page, request: Parameters<typeof joinPlayer>[0]) {
    const { roomId, hostToken } = await createRoom(request, { prompts: PROMPTS, timerSeconds: 30 });
    const ann: RoundPlayer = await joinPlayer(request, roomId, "Ann");
    await joinPlayer(request, roomId, "Blake");
    await advanceFromLobby(request, roomId, bearer("host", hostToken));
    await openWithSession(page, roomId, { role: "player", playerId: ann.playerId, token: ann.token });
    await expect(page.getByRole("timer")).toBeVisible();
  }

  const fill = (page: Page) => page.locator("[data-state]");
  const bubbles = (page: Page) => fill(page).locator("xpath=..").locator("span");
  const timer = (page: Page) => page.getByRole("timer");
  const fillColor = (page: Page) => fill(page).evaluate((el) => getComputedStyle(el).backgroundColor);
  const tokenColor = (page: Page, token: "--water" | "--red") =>
    page.evaluate((name) => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = `var(${name})`;
      document.body.append(probe);
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    }, token);

  test("the round fits both themes and is still under reduced motion", async ({ page, request }) => {
    await openRound(page, request);

    await expect(page.getByText("Prompt 1 of 1 · No conferring.")).toBeVisible();
    await expect(page.getByText("0 of 2 locked in")).toBeVisible();
    await expectFitsBothThemes(page);
    await expectStillUnderReducedMotion(page);
  });

  test("the water bar sits below the number, calm in the water color and red in the last 5 s, with a pulse only while 1 to 5 s remain", async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openRound(page, request);
    const water = await tokenColor(page, "--water");
    const red = await tokenColor(page, "--red");
    expect(water).not.toBe(red);

    const numberBox = await timer(page).boundingBox();
    const barBox = await fill(page).boundingBox();
    expect(barBox!.y).toBeGreaterThan(numberBox!.y + numberBox!.height - 1);
    expect(Number(await timer(page).textContent())).toBeGreaterThan(25);
    expect(await fillColor(page)).toBe(water);
    expect(await runningAnimationNames(page, "[role=timer]")).toEqual([]);

    await expect(timer(page)).toHaveText(/^[1-5]$/, { timeout: 30_000 });
    expect(await fillColor(page)).toBe(red);
    expect(await runningAnimationNames(page, "[role=timer]")).toContain("pulse");
    for (let i = 0; i < 4; i++) {
      await expectNoHorizontalOverflow(page);
      await page.waitForTimeout(250);
    }

    await expect(timer(page)).toHaveText("0", { timeout: 10_000 });
    expect(await fillColor(page)).toBe(red);
    expect(await runningAnimationNames(page, "[role=timer]")).toEqual([]);
    await expect(page.getByText("Time's up. Pencils down.")).toBeVisible();
  });

  test("three bubbles are displayed and animate with no preference, and none show under reduced motion", async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openRound(page, request);

    await expect(bubbles(page)).toHaveCount(3);
    for (const bubble of await bubbles(page).all()) await expect(bubble).toBeVisible();
    const names = await runningAnimationNames(page, "[data-state] ~ span");
    expect(names.filter((name) => name === "bub")).toHaveLength(3);

    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const bubble of await bubbles(page).all()) await expect(bubble).toBeHidden();
  });
});
