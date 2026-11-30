import { expect, test, type Page } from "@playwright/test";
import { createRoom, expectFitsBothThemes, expectStillUnderReducedMotion } from "./helpers";

const COLOR_PROPERTIES = [
  "--bg", "--paper", "--paper-2", "--ink", "--ink-soft", "--rule", "--teal", "--teal-soft", "--water", "--water-2",
  "--red", "--red-soft", "--wood", "--f1", "--f2", "--f3", "--f4", "--f5", "--eye", "--dust",
];
const DARK_SUBSET = ["--bg", "--paper", "--paper-2", "--rule", "--teal-soft", "--water-2", "--red-soft", "--eye", "--wood"];
const KEYFRAMES = ["bob", "bobflip", "stamp", "swimin", "drift", "rise", "pulse", "bub"];

async function rootProperties(page: Page): Promise<{ light: Record<string, string>; dark: Record<string, string> }> {
  const read = () =>
    page.evaluate((names) => {
      const style = getComputedStyle(document.documentElement);
      return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name).trim()]));
    }, COLOR_PROPERTIES);
  await page.emulateMedia({ colorScheme: "light" });
  const light = await read();
  await page.emulateMedia({ colorScheme: "dark" });
  const dark = await read();
  return { light, dark };
}

const bodyStyle = (page: Page, property: "backgroundColor" | "fontFamily" | "overflowWrap") =>
  page.evaluate((prop) => getComputedStyle(document.body)[prop], property);

const PROBE_ANIMATION = "bob 2s linear infinite";

async function addProbe(page: Page, plainClassRule: boolean) {
  await page.evaluate(
    ({ animation, plainClass }) => {
      const probe = document.createElement("div");
      probe.id = "motion-probe";
      probe.textContent = "probe";
      if (plainClass) {
        const style = document.createElement("style");
        style.textContent = `#motion-probe { animation: ${animation}; }`;
        document.head.append(style);
      } else {
        probe.style.setProperty("animation", animation, "important");
      }
      document.body.append(probe);
    },
    { animation: PROBE_ANIMATION, plainClass: plainClassRule },
  );
}

const probeRunning = (page: Page) =>
  page.evaluate(() =>
    document.getElementById("motion-probe")!.getAnimations().filter((a) => a.playState === "running").length,
  );

test.describe("home page look", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("every color property resolves, and only the dark subset changes under the dark scheme", async ({ page }) => {
    const { light, dark } = await rootProperties(page);

    for (const name of COLOR_PROPERTIES) {
      expect(light[name], `${name} under light`).not.toBe("");
      expect(dark[name], `${name} under dark`).not.toBe("");
      if (DARK_SUBSET.includes(name)) expect(dark[name], `${name} changes`).not.toBe(light[name]);
      else expect(dark[name], `${name} stays`).toBe(light[name]);
    }
  });

  test("both schemes are dark-scheme boards, the green one in light and the slate one in dark", async ({ page }) => {
    const colorScheme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    await page.emulateMedia({ colorScheme: "light" });
    const lightBoard = await bodyStyle(page, "backgroundColor");
    expect(await colorScheme()).toBe("dark");
    await page.emulateMedia({ colorScheme: "dark" });
    const darkBoard = await bodyStyle(page, "backgroundColor");
    expect(await colorScheme()).toBe("dark");

    expect(lightBoard).not.toBe(darkBoard);
    for (const board of [lightBoard, darkBoard]) {
      expect(board).not.toBe("rgb(255, 255, 255)");
      expect(board).not.toBe("rgb(10, 10, 10)");
    }
  });

  test("the h1 and body stacks no longer start with the literal family names and keep the mockup fallbacks", async ({ page }) => {
    const h1Family = await page.getByRole("heading", { level: 1 }).evaluate((el) => getComputedStyle(el).fontFamily);
    const bodyFamily = await bodyStyle(page, "fontFamily");

    expect(h1Family.split(",")[0]).not.toContain("Cabin Sketch");
    expect(h1Family).toContain("Chalkboard SE");
    expect(bodyFamily.split(",")[0]).not.toContain("Atkinson Hyperlegible");
    expect(bodyFamily).toContain("Segoe UI");
  });

  test("the body keeps overflow-wrap: anywhere", async ({ page }) => {
    expect(await bodyStyle(page, "overflowWrap")).toBe("anywhere");
  });

  test("the loaded stylesheets define each keyframe and no wob", async ({ page }) => {
    const names = await page.evaluate(() => {
      const found: string[] = [];
      const walk = (rules: CSSRuleList) => {
        for (const rule of rules) {
          if (rule instanceof CSSKeyframesRule) found.push(rule.name);
          else if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules);
        }
      };
      for (const sheet of document.styleSheets) walk(sheet.cssRules);
      return found;
    });

    for (const name of KEYFRAMES) expect(names, name).toContain(name);
    expect(names).not.toContain("wob");
  });

  test("reduced motion stops an animation a plain selector sets, and no-preference lets it run", async ({ page }) => {
    await addProbe(page, true);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await probeRunning(page)).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await probeRunning(page)).toBe(0);
  });

  test("expectStillUnderReducedMotion passes on the page and rejects an animation the backstop cannot stop", async ({ page }) => {
    await expectStillUnderReducedMotion(page);

    await addProbe(page, false);
    await expect(expectStillUnderReducedMotion(page)).rejects.toThrow();
  });

  test("expectFitsBothThemes rejects a page that overflows only in dark, and leaves the page on light", async ({ page }) => {
    const prefersDark = () => page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches);
    await expectFitsBothThemes(page);
    expect(await prefersDark()).toBe(false);

    await page.addStyleTag({ content: "@media (prefers-color-scheme: dark) { body { width: 900px; } }" });
    await expect(expectFitsBothThemes(page)).rejects.toThrow();
  });

  test("the home page fits 375 px in both themes and is still under reduced motion", async ({ page }) => {
    await expectFitsBothThemes(page);
    await expectStillUnderReducedMotion(page);
  });

  test("the header fish sits beside the Schools text on one line in both themes", async ({ page }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      const { h1, fish, lineHeight } = await page.evaluate(() => {
        const heading = document.querySelector("h1")!;
        return {
          h1: heading.getBoundingClientRect().toJSON(),
          fish: heading.querySelector("svg")!.getBoundingClientRect().toJSON(),
          lineHeight: parseFloat(getComputedStyle(heading).lineHeight),
        };
      });

      expect(h1.height, `${colorScheme} h1 height`).toBeLessThanOrEqual(lineHeight + 1);
      expect(fish.top, `${colorScheme} fish top`).toBeGreaterThanOrEqual(h1.top - 1);
      expect(fish.bottom, `${colorScheme} fish bottom`).toBeLessThanOrEqual(h1.bottom + 1);
      expect(fish.right, `${colorScheme} fish right`).toBeLessThanOrEqual(h1.right);
    }
  });

  test("the header fish bobs with no motion preference and holds still under reduce", async ({ page }) => {
    const fishAnimations = () =>
      page.evaluate(() =>
        document
          .querySelector("h1 svg")!
          .getAnimations()
          .filter((animation) => animation.playState === "running").length,
      );

    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await fishAnimations()).toBeGreaterThan(0);

    await expectStillUnderReducedMotion(page);
  });
});

test("the join form fits 375 px in both themes and is still under reduced motion", async ({ page, request }) => {
  const { roomId } = await createRoom(request, { prompts: [{ text: "Name a fruit", answers: [{ text: "apple" }] }] });

  await page.goto(`/r/${roomId}`);
  await expect(page.getByLabel("Room password")).toBeVisible();

  await expectFitsBothThemes(page);
  await expectStillUnderReducedMotion(page);
});
