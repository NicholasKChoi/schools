# SCH-064: Load the three chalkboard font faces with next/font/local

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M5
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (their `Paths:` match files this ticket edits; it loads fonts and touches no answer, prompt, or matching code)
- **Unverified assumptions**: `next/font/local` accepts a `src` path that points into `node_modules/@fontsource/<package>/files/` and, under Turbopack in `next dev` and `next build`, emits the `.woff2` files with the build output so a deployed page never reads `node_modules`; `next/font/local` called with a `variable` option puts a generated family name (not the literal name "Cabin Sketch") into that CSS variable, so the token's `var(--font-*-face, "<name>")` first entry is replaced by the loaded face; with `adjustFontFallback: false`, Turbopack's font loader, like the webpack loader read in next 16.4.6 (`postcss-next-font.js`, `local/loader.js`), emits no `"<family> Fallback"` `@font-face` and leaves that fallback name out of the variable; the file names under the pinned 5.3.0 packages follow `files/<package>-latin-<weight>-normal.woff2` (the implementer reads the installed packages)
- **LOC estimate**: 38 (about 28 in `src/app/layout.tsx` for three `localFont` calls and the `<html>` class, about 10 in the Vitest `next/font/local` stub; tests, `package.json`, and the lockfile are not counted)
- **Depends on**: SCH-057, SCH-059 (both edit e2e/look-home.spec.ts), SCH-060, SCH-063 (the report card's one-screen fit depends on the loaded fonts: run e2e/look-report-card.spec.ts with the faces loaded)
- **On merge**: none
- **Source**: outline H of `plans/M5.md`; owner answer to its Q1 (2026-11-29, option b); `design/M5.md` (Contracts "Tokens", Fonts paragraph; Defaults "Fonts come from npm")

## Context

SCH-057 defines the `font-display`, `font-body`, and `font-pencil` tokens as `var(--font-<role>-face, "<family>")` plus the mockup's fallback stack, so every screen already shows the fallback fonts. This ticket loads Cabin Sketch, Atkinson Hyperlegible, and Caveat and sets the three `--font-*-face` variables on `<html>`, so the tokens resolve to the real faces. Per the owner's answer the files come from the npm `@fontsource` packages through `next/font/local`, never `next/font/google`, because the agents' sandbox blocks the Google font hosts and a build that cannot download fonts fails.

## Scope

All paths are read at `origin/main`, except what SCH-057 (the font tokens in `src/app/globals.css`, the `--font-display-face`, `--font-body-face`, `--font-pencil-face` names, and `e2e/look-home.spec.ts`) and SCH-060 (the `metadata.description` edit in `src/app/layout.tsx` and the new `src/app/layout.test.ts`) add; their end state is assumed and the final names are taken from their ticket files. Read the `next/font/local` section of `node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md` before writing.

1. `package.json` and `package-lock.json`: add `@fontsource/cabin-sketch`, `@fontsource/atkinson-hyperlegible`, and `@fontsource/caveat` as devDependencies pinned to the exact version `5.3.0` (no range), through the repo's npm install under `run.sh`. All three are SIL OFL.
2. `src/app/layout.tsx`: three module-scope `localFont` calls from `next/font/local` (the loader needs literal options at module scope), each with `display: "swap"`, `adjustFontFallback: false`, a `variable` option naming the matching `--font-*-face` variable, and `src` entries for the latin-subset `.woff2` files of its package at these weights: Cabin Sketch 400 and 700, Atkinson Hyperlegible 400 and 700, Caveat 600 and 700. The three generated variable classes go on the `<html>` element beside its existing classes. The `metadata` export (including SCH-060's description) is unchanged. Latin subsets only; other scripts fall back through the token's stack. Why `adjustFontFallback: false`: the `next/font/local` default (`'Arial'`) emits a second `"<family> Fallback"` `@font-face` with a `local("Arial")` source per call and puts it in the variable right after the loaded face. Arial is installed almost everywhere, so during the swap period and for characters outside the latin files the page would show size-adjusted Arial and never reach the mockup's fallback stack that the design puts after `var(--font-*-face)` (Chalkboard SE and the rest). Turning it off keeps that stack reachable; the cost is a possible layout shift when a face swaps in.
3. Vitest stub: `next/font/local` and `next/font/google` export nothing outside Next's compiler, so any test that imports `layout.tsx` (examples: `src/app/page.test.tsx` and SCH-060's `src/app/layout.test.ts`) throws without a stub. Add a stub module under `src/test/` beside `server-only-stub.ts` and an alias for `next/font/local` in `vitest.config.mts` beside the `server-only` alias. The stub's default export returns an object with a distinct, non-empty `variable` class name per call (derived from the call's `variable` option), `className`, and `style`, so a test can tell the three faces apart. A test that already imports `layout.tsx` is not edited for this.
4. `e2e/look-fonts.spec.ts` (new, using `e2e/helpers.ts`): the checks in the criteria below, on the home page.
5. Tests that pin what this ticket changes (a rule, not a closed list): `e2e/look-home.spec.ts` (new in SCH-057) asserts the h1 and body computed `font-family` before the faces load from the `var()` fallback names; once the face variables are set, the first computed family is the loaded face's generated name, so that assertion is updated to what the loaded stack gives while keeping its check that the fallback tail (`Chalkboard SE`) is present. Any other unit or e2e test that pins a computed font family gets the same treatment; every other test keeps its expectations. The implementer lists every test it edits.
6. Docs searched (`README.md`, `src/`, `e2e/`, `playwright.config.ts`, `AGENTS.md`): no README or code comment names the fonts or `next/font` today. No doc changes.

**Out of scope:** `next/font/google`; any change to the token values or the fallback stacks in `globals.css`; latin-ext or other subsets; the `h1`, stamp, heading, caption, or countdown font assignments (they come from the screen tickets and SCH-057's base rules); a theme toggle; copy changes.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `package.json` lists `@fontsource/cabin-sketch`, `@fontsource/atkinson-hyperlegible`, and `@fontsource/caveat` as devDependencies at exactly `5.3.0` and the lockfile resolves them; `npm ci` succeeds, which fails if `package.json` and the lockfile disagree.
- [ ] With the dev server running, on the home page `<html>` has each of `--font-display-face`, `--font-body-face`, and `--font-pencil-face` resolving to a non-empty value (`e2e/look-fonts.spec.ts`); a spec step fails if one variable is not set on the root.
- [ ] (respec 1) On the home page, the first entry of the `h1`'s computed `font-family` stack is a generated family, not the literal name from the token's `var()` fallback, and `document.fonts` holds a FontFace of that first-entry family with `status` `loaded`; the same holds for the first entry of the body's stack (the Atkinson Hyperlegible face). No entry of either stack is a generated `"<family> Fallback"` family, and the h1's stack still holds the mockup fallback `Chalkboard SE` after its first entry. The spec fails if the variable is unset (the first entry is then the literal "Cabin Sketch" or "Atkinson Hyperlegible" and no matching loaded FontFace exists), and fails if `adjustFontFallback` is left at its default (the stack then holds the generated `Fallback` family right after the first entry).
- [ ] (respec 1) Among the page's `@font-face` rules (read from its stylesheets), the ones whose `src` is a `.woff2` URL on the app's own origin, grouped by family, form exactly three families whose weights are {400, 700}, {400, 700}, and {600, 700}, one set per package, and each of those rules has `font-display: swap`. No `@font-face` rule on the page has a `local(` source. The `.woff2` files the page fetches during the spec (the h1 and body faces; a face no element on the home page uses is never fetched, so the spec does not wait for one) come from the app's origin, and no request goes to `fonts.googleapis.com` or `fonts.gstatic.com`. The spec fails when a weight is missing, a `display` differs, a `local(` fallback face is present, or a request goes to a Google font host.
- [ ] A unit test renders `RootLayout` (the stub in place) and asserts the `<html>` className contains the variable class of each of the three font calls; the test fails if any one of the three is dropped from the class list. `src/app/page.test.tsx` and SCH-060's `src/app/layout.test.ts` pass without edits.
- [ ] `npm run build`, `npm run lint`, `npm test`, and `npm run test:e2e` pass in a session whose network reaches only npm (the fonts need no other host), and `look-home.spec.ts` and the other existing specs keep passing apart from the font assertion edit named in Scope.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-29

- Underspecified: the ticket left `adjustFontFallback` at the `next/font/local` default (`'Arial'`), which adds a `"<family> Fallback"` `@font-face` per call and a second entry in each variable, so criterion 4's "three families" and criterion 3's stack read were ambiguous.
- Changed: Scope 2 sets `adjustFontFallback: false` and says why (keeps the design's mockup fallback stack reachable); criterion 3 reads the first entry of the computed stack and rejects a generated `Fallback` entry; criterion 4 counts only `@font-face` rules with a same-origin `.woff2` source, forbids a `local(` face, and checks origin only for the files the page actually fetches; Unverified assumptions and the LOC estimate updated.
- Branch work: none exists yet (status was `needs_spec` before any implementation).

## Rework 1 - 2026-11-29 (review, text)

### Findings

- e2e/look-home.spec.ts:86: the test name claims a loaded face and an order its assertions never check.

### Required fixes

- [ ] e2e/look-home.spec.ts:86 - (text) rename the test to exactly `"the h1 and body stacks no longer start with the literal family names and keep the mockup fallbacks"` (keeps: h1 and body stacks; the mockup fallbacks are kept; drops the unchecked "loaded face" and "after it")
