import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import playwright from "eslint-plugin-playwright";

const sharedModuleMessage =
  "This module is shared by server and client code.";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Listed by file: later server-only modules in this directory must import "server-only".
    files: [
      "src/lib/game/types.ts",
      "src/lib/game/limits.ts",
      "src/lib/game/schemas.ts",
      "src/lib/game/errors.ts",
      "src/lib/game/auth-header.ts",
      "src/lib/game/parse-answer-lines.ts",
      "src/lib/game/fish-color.ts",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "server-only",
              message: `${sharedModuleMessage} It cannot import "server-only".`,
            },
          ],
          patterns: [
            {
              group: ["node:*"],
              message: `${sharedModuleMessage} It cannot import node: modules.`,
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExpressionStatement[directive='use client']",
          message: `${sharedModuleMessage} It cannot carry a "use client" directive.`,
        },
      ],
    },
  },
  {
    files: ["e2e/**"],
    plugins: { playwright },
    rules: { "playwright/no-skipped-test": "error" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".claude/**",
  ]),
]);

export default eslintConfig;
