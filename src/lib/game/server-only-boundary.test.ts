// @vitest-environment node
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Vitest aliases "server-only" to a stub, so no other test notices a dropped marker or a client import; `next build` catches a client import only when a route's module graph reaches it.
const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SERVER_ONLY_MODULES = [
  "src/lib/game/normalize",
  "src/lib/game/match",
  "src/lib/game/phrases",
  "src/lib/game/review",
  "src/lib/game/fuzzy",
  "src/lib/game/suggest",
  "src/lib/draft/draft",
  "src/lib/draft/claude",
  "src/lib/draft/deps",
  "src/lib/store/draft-store",
  "src/lib/packs/classics",
  "src/lib/packs/index",
  "src/lib/packs/pop-culture",
  "src/lib/packs/unlock",
];

// "src/lib/packs" is the directory form of the index import.
const PACK_LIST_MODULES = ["src/lib/packs", "src/lib/packs/index", "src/lib/packs/unlock"];
const PACK_DIRS = ["src/lib/packs/", "src/app/api/packs/"];
const THIS_FILE = "src/lib/game/server-only-boundary.test.ts";

const LEADING_TRIVIA = /^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*/;
const SERVER_ONLY_IMPORT = /^import\s*(["'])server-only\1\s*(?:;|\n|$)/;
const USE_CLIENT = /^(["'])use client\1/;
const MODULE_SPECIFIER = /(?:\bfrom|\bimport)\s*\(?\s*(["'])([^"']+)\1/g;

const firstStatement = (source: string) => source.replace(LEADING_TRIVIA, "");

function resolveSpecifier(fromPath: string, specifier: string): string | null {
  let target: string;
  if (specifier.startsWith("@/")) target = `src/${specifier.slice(2)}`;
  else if (specifier.startsWith(".")) {
    target = path.posix.join(path.posix.dirname(fromPath), specifier);
  } else return null;
  return target.replace(/\.(?:ts|tsx|js)$/, "");
}

function clientImportersOfServerOnly(files: [string, string][]): string[] {
  return files
    .filter(([, source]) => USE_CLIENT.test(firstStatement(source)))
    .filter(([file, source]) =>
      [...source.matchAll(MODULE_SPECIFIER)].some((m) => {
        const target = resolveSpecifier(file, m[2]);
        return target !== null && SERVER_ONLY_MODULES.includes(target);
      }),
    )
    .map(([file]) => file);
}

function importTargets(file: string, source: string): string[] {
  return [...source.matchAll(MODULE_SPECIFIER)]
    .map((m) => resolveSpecifier(file, m[2]))
    .filter((target): target is string => target !== null);
}

function packListImporters(files: [string, string][]): string[] {
  return files
    .filter(([file]) => !PACK_DIRS.some((dir) => file.startsWith(dir)))
    .filter(([file, source]) =>
      importTargets(file, source).some((target) => PACK_LIST_MODULES.includes(target)),
    )
    .map(([file]) => file);
}

function sourceFilesOnDisk(): [string, string][] {
  const srcDir = path.join(REPO_ROOT, "src");
  return readdirSync(srcDir, { recursive: true, encoding: "utf8" })
    .filter((rel) => /\.tsx?$/.test(rel))
    .map((rel) => {
      const file = `src/${rel.split(path.sep).join("/")}`;
      return [file, readFileSync(path.join(REPO_ROOT, file), "utf8")];
    });
}

describe("game modules are server-only", () => {
  it.each(SERVER_ONLY_MODULES)("%s starts with import \"server-only\"", (module) => {
    const source = readFileSync(path.join(REPO_ROOT, `${module}.ts`), "utf8");
    expect(firstStatement(source)).toMatch(SERVER_ONLY_IMPORT);
  });
});

describe("clientImportersOfServerOnly", () => {
  it.each<[string, string, string, boolean]>([
    [
      "client importing the normalizer by alias",
      "src/components/a.tsx",
      `"use client";\nimport { normalizeAnswer } from "@/lib/game/normalize";\n`,
      true,
    ],
    [
      "client re-exporting the matcher by alias",
      "src/components/a.tsx",
      `'use client';\nexport { computeReveal } from "@/lib/game/match";\n`,
      true,
    ],
    [
      "client importing the normalizer by a parent-relative path",
      "src/components/room/a.tsx",
      `// view\n"use client";\nimport {\n  normalizeAnswer,\n} from "../../lib/game/normalize";\n`,
      true,
    ],
    [
      "client importing the matcher from the same directory",
      "src/lib/game/a.ts",
      `"use client";\nimport { answerKey } from "./match";\n`,
      true,
    ],
    [
      "client importing the phrase module by alias",
      "src/components/a.tsx",
      `"use client";\nimport { pickPhrase } from "@/lib/game/phrases";\n`,
      true,
    ],
    [
      "client importing the review module by alias",
      "src/components/a.tsx",
      `"use client";\nimport { applyReview } from "@/lib/game/review";\n`,
      true,
    ],
    [
      "server file importing both",
      "src/lib/game/service.ts",
      `import "server-only";\nimport { normalizeAnswer } from "./normalize";\nimport { computeReveal } from "@/lib/game/match";\n`,
      false,
    ],
    [
      "client importing an unrelated module",
      "src/components/a.tsx",
      `"use client";\nimport type { RoundReveal } from "@/lib/game/types";\n`,
      false,
    ],
    [
      "client importing a module whose name starts like the matcher",
      "src/components/a.tsx",
      `"use client";\nimport { x } from "@/lib/game/matcher";\n`,
      false,
    ],
    [
      "use client below another statement is not a directive",
      "src/components/a.tsx",
      `import { normalizeAnswer } from "@/lib/game/normalize";\n"use client";\n`,
      false,
    ],
  ])("%s", (_name, file, source, flagged) => {
    expect(clientImportersOfServerOnly([[file, source]])).toEqual(flagged ? [file] : []);
  });
});

describe("packListImporters", () => {
  it.each<[string, string, string, boolean]>([
    [
      "room route importing the pack list by the directory alias",
      "src/app/api/rooms/route.ts",
      `import { PROMPT_PACKS } from "@/lib/packs";\n`,
      true,
    ],
    [
      "game module importing the pack index by a relative path",
      "src/lib/game/service.ts",
      `import "server-only";\nimport { getPack } from "../packs/index";\n`,
      true,
    ],
    [
      "rooms response builder with a type-only import of the unlock module",
      "src/app/api/rooms/http.ts",
      `import "server-only";\nimport type { PacksDeps } from "@/lib/packs/unlock";\n`,
      true,
    ],
    [
      "game module re-exporting the pack list",
      "src/lib/game/review.ts",
      `import "server-only";\nexport { PROMPT_PACKS } from "@/lib/packs/index";\n`,
      true,
    ],
    [
      "client component importing the unlock module",
      "src/components/a.tsx",
      `"use client";\nimport { unlockPacks } from "@/lib/packs/unlock";\n`,
      true,
    ],
    [
      "route in a directory whose name starts like the packs route",
      "src/app/api/packs-admin/route.ts",
      `import { PROMPT_PACKS } from "@/lib/packs";\n`,
      true,
    ],
    [
      "the packs route",
      "src/app/api/packs/route.ts",
      `import { getPacksDeps, unlockPacks } from "@/lib/packs/unlock";\n`,
      false,
    ],
    [
      "the packs route test",
      "src/app/api/packs/route.test.ts",
      `import { PROMPT_PACKS } from "@/lib/packs";\n`,
      false,
    ],
    [
      "a module under src/lib/packs",
      "src/lib/packs/unlock.ts",
      `import "server-only";\nimport { PROMPT_PACKS } from "./index";\n`,
      false,
    ],
    [
      "the shared schemas importing only the pack types",
      "src/lib/game/schemas.ts",
      `import type { PromptPack } from "@/lib/packs/types";\n`,
      false,
    ],
  ])("%s", (_name, file, source, flagged) => {
    expect(packListImporters([[file, source]])).toEqual(flagged ? [file] : []);
  });
});

describe("source tree", () => {
  it("has no client file importing the server-only modules", () => {
    const files = sourceFilesOnDisk();
    expect(files.map(([file]) => file)).toContain("src/lib/game/match.ts");
    expect(clientImportersOfServerOnly(files)).toEqual([]);
  });

  it("has no file outside the packs directories importing the pack list", () => {
    const files = sourceFilesOnDisk();
    expect(files.map(([file]) => file)).toContain("src/app/api/packs/route.ts");
    const self = files.filter(([file]) => file === THIS_FILE);
    const others = files.filter(([file]) => file !== THIS_FILE);
    // The table rows above hold pack imports in string sources, so this file is skipped.
    expect(packListImporters(self)).toEqual([THIS_FILE]);
    expect(packListImporters(others)).toEqual([]);
  });
});

describe("client-safe pack modules", () => {
  const read = (file: string) => readFileSync(path.join(REPO_ROOT, file), "utf8");
  const specifiers = (source: string) => [...source.matchAll(MODULE_SPECIFIER)].map((m) => m[2]);

  it("src/lib/packs/types.ts imports nothing server-only", () => {
    const file = "src/lib/packs/types.ts";
    const source = read(file);
    expect(importTargets(file, source)).toContain("src/lib/game/types");
    expect(specifiers(source)).not.toContain("server-only");
    expect(specifiers(source).filter((s) => s.startsWith("node:"))).toEqual([]);
    expect(
      importTargets(file, source).filter(
        (t) => SERVER_ONLY_MODULES.includes(t) || PACK_LIST_MODULES.includes(t),
      ),
    ).toEqual([]);
  });

  it("src/lib/game/schemas.ts reaches the packs only through src/lib/packs/types", () => {
    const file = "src/lib/game/schemas.ts";
    const packImports = importTargets(file, read(file)).filter(
      (t) => t === "src/lib/packs" || t.startsWith("src/lib/packs/"),
    );
    expect(packImports).toEqual(["src/lib/packs/types"]);
  });
});
