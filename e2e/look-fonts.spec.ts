import { expect, test, type Page } from "@playwright/test";

const FACE_VARIABLES = ["--font-display-face", "--font-body-face", "--font-pencil-face"];
const GOOGLE_FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

type FontFaceRule = { family: string; weight: string; display: string; src: string };

const stripQuotes = (name: string) => name.trim().replace(/^["']|["']$/g, "");

const computedFamily = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => getComputedStyle(el).fontFamily);

const familyStack = async (page: Page, selector: string) =>
  (await computedFamily(page, selector)).split(",").map(stripQuotes);

const loadedFaces = (page: Page, family: string) =>
  page.evaluate(
    (name) =>
      [...document.fonts]
        .filter((face) => face.family.replace(/^["']|["']$/g, "") === name)
        .map((face) => face.status),
    family,
  );

function readFontFaceRules(page: Page): Promise<FontFaceRule[]> {
  return page.evaluate(() => {
    const found: FontFaceRule[] = [];
    const walk = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSFontFaceRule) {
          found.push({
            family: rule.style.getPropertyValue("font-family").replace(/^["']|["']$/g, ""),
            weight: rule.style.getPropertyValue("font-weight"),
            display: rule.style.getPropertyValue("font-display"),
            src: rule.style.getPropertyValue("src"),
          });
        } else if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules);
      }
    };
    for (const sheet of document.styleSheets) walk(sheet.cssRules);
    return found;
  });
}

test.describe("chalkboard fonts on the home page", () => {
  const requested: string[] = [];

  test.beforeEach(async ({ page }) => {
    requested.length = 0;
    page.on("request", (request) => requested.push(request.url()));
    await page.goto("/");
  });

  test("<html> resolves each face variable to a value", async ({ page }) => {
    for (const name of FACE_VARIABLES) {
      const value = await page.evaluate(
        (property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(),
        name,
      );
      expect(value, name).not.toBe("");
    }
  });

  test("the h1 and body stacks start with a loaded generated family and hold no generated Fallback family", async ({ page }) => {
    const cases = [
      { selector: "h1", literal: "Cabin Sketch" },
      { selector: "body", literal: "Atkinson Hyperlegible" },
    ];

    for (const { selector, literal } of cases) {
      const stack = await familyStack(page, selector);
      expect(stack[0], `${selector} first entry`).not.toBe(literal);
      expect(stack.some((entry) => /fallback/i.test(entry)), `${selector} stack ${stack.join(", ")}`).toBe(false);
      await expect
        .poll(() => loadedFaces(page, stack[0]), { message: `${selector} faces of ${stack[0]}` })
        .toContain("loaded");
    }
    expect(await familyStack(page, "h1")).toContain("Chalkboard SE");
  });

  test("the page's own woff2 @font-face rules form three families with the pinned weights, all swap, none local", async ({ page }) => {
    // `next dev` injects its own __nextjs-Geist faces into the page.
    const rules = await readFontFaceRules(page);
    const origin = new URL(page.url()).origin;

    expect(rules.filter((rule) => rule.src.includes("local(")).map((rule) => rule.family)).toEqual([]);

    const own = rules.filter((rule) =>
      !rule.family.startsWith("__nextjs") &&
      [...rule.src.matchAll(/url\(["']?([^"')]+)/g)].some(([, url]) => {
        const resolved = new URL(url, page.url());
        return resolved.origin === origin && resolved.pathname.endsWith(".woff2");
      }),
    );
    const weightsByFamily = new Map<string, string[]>();
    for (const rule of own) {
      expect(rule.display, `${rule.family} ${rule.weight} display`).toBe("swap");
      weightsByFamily.set(rule.family, [...(weightsByFamily.get(rule.family) ?? []), rule.weight].sort());
    }

    expect([...weightsByFamily.values()].sort()).toEqual([["400", "700"], ["400", "700"], ["600", "700"]]);
  });

  test("the fetched woff2 files come from the app's origin and no request goes to a Google font host", async ({ page }) => {
    const origin = new URL(page.url()).origin;
    await expect.poll(() => requested.filter((url) => url.endsWith(".woff2")).length).toBeGreaterThanOrEqual(2);

    for (const url of requested.filter((candidate) => candidate.includes(".woff2"))) {
      expect(new URL(url).origin, url).toBe(origin);
    }
    expect(requested.filter((url) => GOOGLE_FONT_HOSTS.includes(new URL(url).hostname))).toEqual([]);
  });
});
