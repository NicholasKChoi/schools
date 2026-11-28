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
];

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

describe("source tree", () => {
  it("has no client file importing the server-only modules", () => {
    const files = sourceFilesOnDisk();
    expect(files.map(([file]) => file)).toContain("src/lib/game/match.ts");
    expect(clientImportersOfServerOnly(files)).toEqual([]);
  });
});
