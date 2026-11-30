# SCH-064 implementer report

- Ticket SCH-064, branch `sch-064-chalkboard-fonts`, tip `af6d6367366576b06076fc58b9f895f220466594` (one commit on `origin/main` 2825dc9), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-064-chalkboard-fonts`.
- Base: `origin/main`. SCH-057, 059, 060, 063 are all in it.

## Files touched
- `package.json`, `package-lock.json`: the three `@fontsource/*` devDependencies at exactly 5.3.0 (`npm install --save-exact` under run.sh; `npm ci` succeeds afterwards).
- `src/app/layout.tsx`: three module-scope `localFont` calls (display, swap, adjustFontFallback false, `variable` set), latin woff2 files at the ticket's weights; the three `.variable` classes go on `<html>` before `h-full antialiased`; `metadata` unchanged.
- `src/test/next-font-local-stub.ts` (new) and `vitest.config.mts` (alias `next/font/local`): the stub returns `className`, `style`, and a `variable` derived from the call's `variable` option (`font-display-face-variable` and so on), so the three faces differ.
- `src/app/layout-fonts.test.tsx` (new): renders `RootLayout` with `renderToStaticMarkup`, asserts `<html>` carries each of the three variable classes and still `antialiased`. A new file, so `layout.test.ts` and `page.test.tsx` are untouched and pass.
- `e2e/look-fonts.spec.ts` (new): four tests on the home page (variables set; first entry of h1 and body stack is generated, no `Fallback` entry, a FontFace of it is `loaded`, h1 stack keeps `Chalkboard SE`; own-origin woff2 `@font-face` rules form {400,700},{400,700},{600,700}, all `swap`, none with `local(`; fetched woff2 files are same-origin and no Google font host is requested).

## Tests run
- `npm test`: 61 files, 1858 passed, 63 skipped (pre-existing skips), 0 failed.
- Acceptance spec `e2e/look-fonts.spec.ts`, single-file command `npx playwright test e2e/look-fonts.spec.ts` (after `npx playwright install chromium`): 4 passed, before and after the mutation checks. I also ran `e2e/look-home.spec.ts` and `e2e/look-report-card.spec.ts` (14 passed). I did not run the whole `npm run test:e2e` suite; that is acceptance-test's.
- Invariants encoded: the three font variables are set on `<html>`; the loaded face, not the literal name, heads the h1 and body stacks; the fallback stack stays reachable (no generated `Fallback` family); weights, `swap`, and no `local(` face; fonts come from the app's origin, none from Google.

## Pre-existing tests edited
- `e2e/look-home.spec.ts:"the h1 and body stacks start with their loaded face and keep the mockup fallbacks after it"` (renamed from "the display font starts the h1 stack ... before any font is loaded"): the first entry must no longer be the literal "Cabin Sketch" or "Atkinson Hyperlegible", the h1 stack still contains `Chalkboard SE`, and the body stack contains `Segoe UI`. Scope item 5 of the ticket allows it.

## Doc claims
- `e2e/look-fonts.spec.ts` comment: "`next dev` injects its own __nextjs-Geist faces into the page." True: the run listed `__nextjs-Geist` and `__nextjs-Geist Mono` own-origin woff2 rules (400 600), which the family filter `startsWith("__nextjs")` excludes.
- No other doc or comment added.

## Pinned outputs
- Under Turbopack, the generated family names come out as the call's variable name: `displayFont`, `bodyFont`, `pencilFont`. No test pins these names; the spec only requires the first entry differ from the literal and that a loaded FontFace of it exists.

## Mutation checks
Scratch `mutate-064` (removed afterwards). Provisioned with `npm ci` and `npx playwright install chromium` through run.sh in the scratch. Before the breaks, `tree-record.sh` on the task checkout printed an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after, the same listing and the same hash.

`mutation-items.sh` was first run at `73790d3d...` (`d2f91c108831d706`). I then deleted two assertions (`rules.length > 0`, and the h1-visible wait in `beforeEach`, both redundant) and amended into the final tip. Final run: `at af6d6367366576b06076fc58b9f895f220466594 be880b1aa933920a`. The table is built from that tip's items.

| Item | Break (scratch) | Failing assertion |
|------|-----------------|-------------------|
| look-fonts:54 test, :60 `value not ""` | `layout.tsx` variable `--font-display-face` renamed (same for `--font-body-face`; and class list `[]`) | look-fonts.spec.ts:60 |
| look-fonts:64 test, :72 first entry not literal (rejected alternative: face variable unset, so the literal name leads) | rename `--font-display-face`; rename `--font-body-face` (body iteration) | look-fonts.spec.ts:72 |
| :73 no `Fallback` family | delete the `adjustFontFallback` lines (the default Arial fallback) | look-fonts.spec.ts:73 |
| :76 FontFace of first entry is `loaded` (claimed case) | `assetPrefix: "http://127.0.0.1:3100"` in `next.config.ts` (font blocked cross-origin) | look-fonts.spec.ts:76 |
| :78 h1 stack contains `Chalkboard SE` | drop `"Chalkboard SE"` from `--font-display` in `globals.css` | look-fonts.spec.ts:78 |
| :86 no `local(` source | delete the `adjustFontFallback` lines | look-fonts.spec.ts:86 |
| :97 display `swap` | first call `display: "optional"` | look-fonts.spec.ts:97 |
| :101 three families and weights | delete the `caveat-latin-700` src entry | look-fonts.spec.ts:101 |
| :106 at least 2 woff2 requests | class list `[]` plus `preload: false` on all three calls (alone, `[]` still leaves the preload requests) | look-fonts.spec.ts:106 |
| :109 woff2 same origin (rejected alternative: assets on another origin) | `assetPrefix` to `127.0.0.1` | look-fonts.spec.ts:109 |
| :111 no Google host | add `<link href="https://fonts.googleapis.com/css2?family=Caveat">` in `<head>` | look-fonts.spec.ts:111 |
| look-home:86 test, :90 h1 first entry | rename `--font-display-face` | look-home.spec.ts:90 |
| look-home:92 body first entry | rename `--font-body-face` | look-home.spec.ts:92 |
| look-home:93 `Segoe UI` kept | drop `"Segoe UI"` from `--font-body` | look-home.spec.ts:93 |
| layout-fonts.test:7 test, each of three dropped (claimed case) | class list without `bodyFont`; without `pencilFont`; without `displayFont` | layout-fonts.test.tsx:11 each time |
| layout-fonts.test:12 `antialiased` | remove `antialiased` from the class string | layout-fonts.test.tsx:12 |

Line numbers are those of the final tip (the table's item lines from `mutation-items.sh` shifted by two after the deleted assertions).

## Build, lint, codegen
- `codegen`: none set. `npm run build`: passes. `npm run lint` (eslint) and `npm run typecheck`: zero issues. `npm ci`: succeeds.
- `git diff --stat` of files outside the ticket: none. Lockfile diff is only the three packages.

## Invariant check
- No answer shown before the reveal, one matching function, prompts hidden: upheld; the change touches fonts only and no answer, prompt, or matching code.

## Unverified assumptions
- Confirmed by the build and e2e run: `next/font/local` under Turbopack accepts `src` paths into `node_modules/@fontsource/<pkg>/files/`, emits the woff2 files same-origin, and with `adjustFontFallback: false` emits no `Fallback` face (the spec failed when the option was removed). The file names follow `<package>-latin-<weight>-normal.woff2`. The loader needs the full path as a literal string (a template literal or constant gave a build error), so each path is written out.
- Added to the ticket: none. The vitest stub fakes the whole `next/font/local` compiler transform; the e2e spec covers the real one.

## Out-of-scope findings
- The `next dev` overlay adds `__nextjs-Geist` `@font-face` rules to the page, so ticket criterion 4's "exactly three families" holds only after excluding families that start with `__nextjs`; the spec does so. Spec-gate may want to word it that way.
- Next warns "ignored package-lock.json in /home/choin/git/schools because it is outside the current Git repository" in the checkout; harmless.

## Verdict
verdict: needs_review
tip: af6d6367366576b06076fc58b9f895f220466594
