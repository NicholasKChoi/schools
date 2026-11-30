// @vitest-environment node
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { __unstable__loadDesignSystem } from "tailwindcss";
import colors from "tailwindcss/colors";
import { beforeAll, describe, expect, it } from "vitest";

const SRC_DIR = fileURLToPath(new URL(".", import.meta.url));
const GLOBALS_CSS = path.join(SRC_DIR, "app", "globals.css");

const require = createRequire(import.meta.url);
const palettes = (Object.entries(colors) as [string, string | Record<string, string>][]).filter(
  (entry): entry is [string, Record<string, string>] => typeof entry[1] === "object",
);
const PALETTE_NAMES = palettes.map(([name]) => name);
const SHADES = [...new Set(palettes.flatMap(([, shades]) => Object.keys(shades)))];
const DEFAULT_PALETTE = new RegExp(
  `(?<![\\w-])(?!font-black(?![\\w-]))[a-z][\\w-]*-(?:(?:${PALETTE_NAMES.join("|")})-(?:${SHADES.join("|")})|white|black)(?![\\w-])|(?<![\\w-])dark:`,
);
const REMOVED_PROPERTIES = /--(?:color-)?(?:background|foreground)\s*:/;

const isTestFile = (name: string) => /\.test\.tsx?$/.test(name);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(?:tsx?|css)$/.test(entry.name) && !isTestFile(entry.name) ? [full] : [];
  });
}

describe("default palette guard", () => {
  it.each([
    ["a shaded color", 'className="text-zinc-600"'],
    ["a shaded color in a variant", 'className="aria-pressed:bg-zinc-800"'],
    ["a side border color", 'className="border-t-red-700"'],
    ["bg-white", 'className="rounded bg-white"'],
    ["text-black", 'className="text-black"'],
    ["a newer palette", 'className="bg-olive-500"'],
    ["a drop shadow color", 'className="drop-shadow-zinc-500"'],
    ["a color with an opacity modifier", 'className="bg-red-500/50"'],
    ["a dark: variant on a non-color utility", 'className="dark:flex"'],
    ["a dark: variant on a token class", 'className="dark:text-ink"'],
  ])("detects %s", (_label, source) => {
    expect(source).toMatch(DEFAULT_PALETTE);
  });

  it.each([
    ["a token color", 'className="bg-teal text-bg border-rule"'],
    ["a fish token with a digit", 'className="text-fish-1"'],
    ["a size utility", 'className="text-3xl border-2"'],
    ["opacity", 'className="disabled:opacity-60"'],
    ["font-black, a weight", 'className="font-black md:font-black"'],
  ])("ignores %s", (_label, source) => {
    expect(source).not.toMatch(DEFAULT_PALETTE);
  });

  describe("against the installed Tailwind class list", () => {
    let classNames: string[] = [];
    let prefixes: string[] = [];

    beforeAll(async () => {
      const indexCss = require.resolve("tailwindcss/index.css");
      const designSystem = await __unstable__loadDesignSystem(readFileSync(indexCss, "utf8"), {
        base: path.dirname(indexCss),
      });
      classNames = designSystem.getClassList().map(([name]) => name);
      prefixes = classNames.filter((name) => name.endsWith("-red-500")).map((name) => name.slice(0, -"-red-500".length));
    });

    const coveredClasses = () =>
      prefixes.flatMap((prefix) => [
        `${prefix}-white`,
        `${prefix}-black`,
        ...palettes.flatMap(([name, shades]) => Object.keys(shades).map((shade) => `${prefix}-${name}-${shade}`)),
      ]);

    it("reads the palettes from the installed tailwindcss/colors", () => {
      expect(PALETTE_NAMES).toEqual(expect.arrayContaining(["zinc", "olive"]));
      expect(PALETTE_NAMES).not.toContain("inherit");
      expect(PALETTE_NAMES).not.toContain("transparent");
    });

    it("flags every color utility prefix with every palette, shade, white and black", () => {
      expect(prefixes).toEqual(expect.arrayContaining(["border-bs", "scrollbar-thumb", "mask-t-from"]));
      const classListPalettes = [...new Set(classNames.flatMap((name) => /^bg-([a-z]+)-500$/.exec(name)?.[1] ?? []))];
      expect([...PALETTE_NAMES].sort()).toEqual(classListPalettes.sort());

      const missed = coveredClasses().filter((name) => !DEFAULT_PALETTE.test(name));

      expect(missed).toEqual([]);
    });

    it("flags none of Tailwind's other classes", () => {
      const covered = new Set(coveredClasses());
      const others = classNames.filter((name) => !covered.has(name));

      expect(others).toContain("font-black");
      expect(others.filter((name) => DEFAULT_PALETTE.test(name))).toEqual([]);
    });
  });

  it("finds source files to scan, none of them tests", () => {
    const files = sourceFiles(SRC_DIR);

    expect(files.length).toBeGreaterThan(20);
    expect(files).toContain(GLOBALS_CSS);
    expect(files.some((file) => isTestFile(file))).toBe(false);
  });

  it("finds no default-palette color utility or dark: variant under src/", () => {
    const offenders = sourceFiles(SRC_DIR).filter((file) => DEFAULT_PALETTE.test(readFileSync(file, "utf8")));

    expect(offenders.map((file) => path.relative(SRC_DIR, file))).toEqual([]);
  });

  it("keeps the old --background and --foreground properties out of globals.css", () => {
    expect(readFileSync(GLOBALS_CSS, "utf8")).not.toMatch(REMOVED_PROPERTIES);
    expect("--color-background: var(--background);").toMatch(REMOVED_PROPERTIES);
  });
});
