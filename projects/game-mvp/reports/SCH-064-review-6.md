# SCH-064 review 6

Full review of `sch-064-chalkboard-fonts` at `af6d6367366576b06076fc58b9f895f220466594`, diff `origin/main...HEAD` (one commit; 8 files). Scratch `review-sch-064-chalkboard-fonts`, provisioned with `npm ci`.

## Blocking findings

- `e2e/look-home.spec.ts:86` - test - (text) the edited test's name says "the h1 and body stacks start with their loaded face", but no assertion checks that anything is loaded: lines 90 and 92 assert only that the first entry is not the literal `"Cabin Sketch"` / `"Atkinson Hyperlegible"`. If the variable named a face that never loads, the test still passes. The name claims a check the assertions do not make (the Bar), and the load check is `look-fonts.spec.ts:74-76`'s job. Direction: rename the test to exactly `"the h1 and body stacks no longer start with the literal family names and keep the mockup fallbacks"`. Facts kept from the current name: it covers the h1 and body stacks, and the stacks keep the mockup fallbacks (lines 91 and 93 check `Chalkboard SE` and `Segoe UI`). Facts dropped as the defect: "their loaded face", and "after it", which the `toContain` checks do not test for position.

## Acceptance criteria

1. Pass. `package.json` pins `@fontsource/atkinson-hyperlegible`, `@fontsource/cabin-sketch`, and `@fontsource/caveat` at exactly `5.3.0` under devDependencies. The lockfile resolves all three at 5.3.0 (`dev: true`, `OFL-1.1`), and `npm ci` in the review scratch succeeded.
2. Pass, by reading the test and the implementer's run. `look-fonts.spec.ts:54-62` reads each `--font-*-face` from `getComputedStyle(document.documentElement)` and fails on `""`. The mutation that renames the variable fails at :60.
3. Pass. `look-fonts.spec.ts:64-79`: for h1 and body, the first entry is not the literal (:72), no entry matches `/fallback/i` (:73), `document.fonts` holds a FontFace of the first entry with status `loaded` (polled, :74-76), and the h1 stack holds `Chalkboard SE` (:78). The implementer's record shows the rejected alternatives (variable unset at :72, `adjustFontFallback` default at :73) failing on their own lines. The production build confirms `@font-face` rules for `displayFont`, `bodyFont`, and `pencilFont`, all `font-display:swap`, and no `Fallback` face.
4. Pass, with the exclusion in note 1. `look-fonts.spec.ts:81-102` checks that no rule has `local(` (all rules), that every own-origin `.woff2` rule is `swap`, and that the families group as {400,700},{400,700},{600,700}. `:104-112` checks that at least two `.woff2` files are fetched, that all come from the app origin, and that no Google font host is requested. The production build emits the six woff2 files under `.next/static/media/`, so nothing reads `node_modules` at runtime.
5. Pass. `src/app/layout-fonts.test.tsx` renders `RootLayout` with the stub and asserts each of the three `*-variable` classes on `<html>`. The implementer's record shows each class's removal failing at :11. `layout.test.ts` and `page.test.tsx` are unedited and pass (I ran `npx vitest run src/app`: 7 files, 174 passed).
6. Partly verified. I ran `npm run build` (passes), `npm run lint` (clean), `npm run typecheck` (clean), and `npm test` (61 files, 1858 passed, 63 skipped) in the scratch. I did not run `npm run test:e2e`; that is acceptance-test's job. The implementer ran `look-fonts`, `look-home`, and `look-report-card` (all passed). No other unit or e2e test pins a computed font family (searched `e2e/`, `src/`, `README.md`).
7. Pass. See Invariants.

## Invariants touched

- No answer shown before the reveal (`src/app/**`): holds. The diff changes only font loading and the `<html>` class list, with no rendering of game state.
- One server-side matching function (`src/**`): holds. No comparison code is touched.
- Prompts stay hidden until played (`src/**`): holds. No payload or prompt code is touched.
- Room password gates the room: no route or `src/lib` file is touched.

## Spec checklist

- Contracts: the variable names `--font-display-face`, `--font-body-face`, and `--font-pencil-face` match design/M5.md Modules and Tokens. The `@fontsource` packages, version, weights, `display: "swap"`, and `next/font/local` match the Fonts paragraph and Defaults.
- Scope: no `next/font/google`, no change to `globals.css` tokens, latin only, no copy change. Nothing from an Out of scope list is implemented.
- No open question is answered with an invented constant.
- Naming: `displayFont`, `bodyFont`, and `pencilFont` state their role.
- Game-rules items: not affected.

## Tests and mutation record

- Pre-existing test edits: only `e2e/look-home.spec.ts:86-94`, which ticket Scope 5 allows (the implementer names it). The `Chalkboard SE` check is kept, and the new `Segoe UI` assertion has its own mutation row.
- I ran `mutation-items.sh` over `origin/main`: `at af6d6367366576b06076fc58b9f895f220466594 be880b1aa933920a`, the same as the implementer report's hash. No acceptance-test report exists for this ticket. Every printed assertion item (look-fonts :60, :72, :73, :78, :86, :97, :101, :106, :109, :111; look-home :90, :92, :93; layout-fonts :12) has a row that fails on its own line. Test items :54, :64, look-home :86, and layout-fonts :7 have rows. Test items :81 and :104 have no row of their own, but every case their names claim has a row failing inside them (:86/:97/:101 and :106/:109/:111), so I count them as covered. The multi-line poll at :74-76 and the for-loop assertion at layout-fonts :11, which the script does not print, also have rows.
- Every test can fail, and no three blocks repeat setup or differ only by input: the h1/body cases at :65-68 are already a table.

## UI inspection

I served the task checkout with `npm run dev -- --port 3164` and ran `inspect.cjs`, the inspection script, in the scratch dir `/tmp/claude-1000/review-SCH-064/`. It loaded the home page `/` and a room join page `/r/<id>` (room created through `POST /api/rooms`) at 375x667 and 1280x800, after `document.fonts.ready`.
- Clipped overflow: none. Document horizontal overflow: none.
- Overlapping siblings: only `path`/`circle` inside the header fish SVG (by design).
- Mid-word wraps: none.
- Computed families: h1 is `displayFont, "Chalkboard SE", "Comic Sans MS", system-ui, sans-serif`. Body, h2, button, and input are `bodyFont, "Segoe UI", system-ui, sans-serif`. `document.fonts` shows `displayFont 700` and `bodyFont 400/700` loaded, `pencilFont` unloaded (unused on these pages, as the ticket expects), and `__nextjs-Geist`/`__nextjs-Geist Mono` faces from the dev overlay.
- Screenshots read: `home-375.png`, `home-1280.png`, `room-join-375.png`. The Cabin Sketch heading and Atkinson body render, with no visible defect from this diff. The dev "N" indicator sits over the "Prompt 1" legend at 375 px. It is the `next dev` overlay, not app UI.
- I stopped the server (port 3164 free).

## Linter

`npm run lint && npm run typecheck`: zero issues, including the test files.

## Review bot

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Conventions

- `vitest.config.mts`: the alias sits beside the `server-only` alias in the same `fileURLToPath(new URL(...))` shape. `src/test/next-font-local-stub.ts` sits beside `src/test/server-only-stub.ts`.
- `src/app/layout.tsx`: the module-scope `localFont` calls follow `node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md` (src paths relative to the calling file; `variable` classes applied to the parent). The implementer reports that the loader needs literal path strings, and the repetition of full paths follows from that.
- `src/app/layout-fonts.test.tsx` uses `renderToStaticMarkup` rather than RTL `render` (used in `src/app/page.test.tsx:17`). This is justified: `<html>` cannot mount inside RTL's container `div`. A separate file is needed because criterion 5 forbids editing `layout.test.ts`.
- `e2e/look-fonts.spec.ts` follows `e2e/look-home.spec.ts:11-25` (`page.evaluate` over `getComputedStyle`, small local readers).

## Correctness

- `RootLayout` joins the three `.variable` classes before `h-full antialiased`, and nothing else changes. `metadata` is unchanged.
- `look-fonts.spec.ts`: `requested` is reset in `beforeEach` and is per worker. No ordering or leak issue.
- Review checklist, Every diff: Next API checked against the docs (above). No request data or uncached I/O is added. No `"use client"` file changes. App UI section: no game state is added, and no answer comparison. Shared code section: `next.config.ts` is untouched.

## Non-blocking notes

1. Criterion 4 says the own-origin `.woff2` rules "form exactly three families". Under `next dev` the dev overlay also injects same-origin woff2 `__nextjs-Geist` faces (confirmed in `document.fonts` during the inspection). The spec excludes families starting with `__nextjs` (`look-fonts.spec.ts:89`) and states why in the comment at :82. That matches the criterion's intent ("one set per package"). If spec-gate rewords the criterion, it could say "excluding the `next dev` overlay's `__nextjs-*` faces".
2. `src/app/globals.css:61` (from SCH-057, not edited here) says "the face variables are undefined until the fonts are loaded". After this change the variables are set on `<html>` as soon as the stylesheet applies, whether or not the fonts have loaded. That makes the sentence misleading. It is outside the diff, so I do not block on it. A follow-up could reword it to "the face variables are undefined when the font loader's class is missing from `<html>`, and a var() with no fallback would invalidate the whole declaration."
3. Ticket Scope 4 says the spec uses `e2e/helpers.ts`. It imports nothing from there, but no helper covers fonts and the spec copies none, so the exemplar rule is not broken.
4. `look-fonts.spec.ts:106` filters `.endsWith(".woff2")` but `:108` filters `.includes(".woff2")`. The broader `includes` is the safer one for the origin check, and the mismatch is harmless. The request listener is registered for all four tests but read only by the last.
5. Under Turbopack the generated family names are the bare JS variable names (`displayFont`, `bodyFont`, `pencilFont`), not hashed. Nothing else on the page uses those names, and no test pins them.

## Coverage

Reviewed: `e2e/look-fonts.spec.ts`, `e2e/look-home.spec.ts` (edited test), `package.json`, `package-lock.json` (the three package entries), `src/app/layout.tsx`, `src/app/layout-fonts.test.tsx`, `src/test/next-font-local-stub.ts`, and `vitest.config.mts`. Also read: `globals.css` font tokens, `e2e/helpers.ts` exports, `layout.test.ts`, `page.test.tsx`, the Next font docs, and the production build's font CSS and media output.
- Not run: `npm run test:e2e` and the look-fonts spec. Both are acceptance-test's; I judged them by reading and from the implementer's record.
- LESSONS.md has no entries. REVIEW.md does not exist. REPO.md has no review bot.

## Required fixes

- [ ] e2e/look-home.spec.ts:86 - (text) rename the test to exactly `"the h1 and body stacks no longer start with the literal family names and keep the mockup fallbacks"` (keeps: h1 and body stacks; the mockup fallbacks are kept; drops the unchecked "loaded face" and "after it")

## Verdict
verdict: REQUEST_CHANGES
tip: af6d6367366576b06076fc58b9f895f220466594
text-only: yes
