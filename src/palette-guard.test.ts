// @vitest-environment node
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC_DIR = fileURLToPath(new URL(".", import.meta.url));
const GLOBALS_CSS = path.join(SRC_DIR, "app", "globals.css");

const COLOR_UTILITY =
  "(?:bg|text|border|border-[xytblrse]|ring|ring-offset|outline|fill|stroke|from|via|to|divide|decoration|accent|caret|shadow|drop-shadow|text-shadow|inset-shadow|inset-ring|placeholder)";
const DEFAULT_COLORS =
  "(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|mauve|mist|olive|taupe)";
const DEFAULT_PALETTE = new RegExp(
  `(?<![\\w-])${COLOR_UTILITY}-(?:${DEFAULT_COLORS}-\\d{2,3}|white|black)(?![\\w-])|(?<![\\w-])dark:`,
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
  ])("ignores %s", (_label, source) => {
    expect(source).not.toMatch(DEFAULT_PALETTE);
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
