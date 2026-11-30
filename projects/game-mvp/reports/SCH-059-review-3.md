# SCH-059 review 3

Branch `sch-059-fish-components`, tip `0f01295161fb173a6676955bf4292fca1a76459f`, base `origin/main` (a331609). Full review.

## Blocking findings

None.

## Acceptance criteria

1. aria-hidden svg, viewBox, no `<use>`: pass (`fish.test.tsx:13-21`, each assertion has a failing break in the record).
2. Color: pass. Rows 0, 3 and "muted" (`fish.test.tsx:23-31`) and the FishSchool order test (`:111`) fail if every fish gets one color.
3. Variant: pass (`:33-54`). Solid has an eye circle in `var(--eye)`, two currentColor-filled paths and no stroke. Outline has no circle, two `fill="none"` stroked paths and the X eye path. The default is solid.
4. Size: pass (`:56-66`), four rows including the default.
5. flip and bob: pass (`:68-81`). The four-row table asserts `motion-safe:` classes only and that the bobbing flipped fish has no `-scale-x-100`. `fish.tsx` picks `motion-safe:animate-bobflip` and no mirror class when both are set.
6. className and style merge: pass (`:83-92`). The component's own classes, `style.color` and width all survive.
7. FishSchool cap and total: pass (`:98-109`). Rows 8, 9, 12, max 3 with 5 and max 3 with 3; the text is the total.
8. FishSchool order, empty list, wrapper: pass (`:111-133`).
9. Home page unit test: pass. `page.test.tsx:32-40` checks the h1 text is "Schools" (the svg is aria-hidden, so it adds nothing to the name), the svg `aria-hidden`, the tagline and the subhead.
10. e2e one line at 375 px in both themes: pass by reading (`look-home.spec.ts:145-162`). It checks h1 height against line height, the fish within the h1 vertically, and `fish.right <= h1.right`. The existing home test already runs `expectFitsBothThemes`. I did not run it, per instructions.
11. e2e animation: pass by reading (`:164-176`). It asserts a running animation under no-preference and calls `expectStillUnderReducedMotion`. The implementer ran the spec file: 12 passed at the final tip.
12. lint, typecheck: pass. I ran `npm run lint && npm run typecheck` with zero issues. `npm test` and e2e were run by the implementer per the report (1771 passed, spec file 12 passed). I did not rerun them.
13. Invariants: hold. All four listed invariants hold. The diff renders only static decorative SVG and one fixed sentence, and reads no answer, prompt or match result.

## Mutation record check

`mutation-items.sh` over the full range prints `at 0f01295161fb173a6676955bf4292fca1a76459f a5dde589c05be639`. This equals the hash in the implementer report, so there is no stale record. Every printed item has a row whose failing line is the item's own. The two deleted assertions (the e2e `fishAnimations() === 0` check and the page.test `getByRole` name check) are justified. They could not be failed apart from other assertions, and the reduced-motion helper and the textContent check cover them. A pre-existing tests rule is not needed: no pre-existing test or assertion was edited. A Bug record is not needed: this is a Feature.

## Doc claims

The one code comment in `fish.tsx` ("The bob keyframes carry their own mirror ...") is true. `globals.css` defines `--animate-bobflip` for the `bobflip` keyframes, and the implementer's cited keyframe carries `scaleX(-1)`.

## Bot reconciliation

REPO.md has no `reviewBot` block, so section 3 was skipped.

## Non-blocking notes

- `fish.tsx` `motion` is a nested ternary on one 115-character line. A small lookup would read better. No lint rule fails.
- The `fish.right <= h1.right` assertion (`look-home.spec.ts:160`) is weak on its own because the h1 is a block as wide as its container. The one-line height check at `:157` carries the criterion, and the record shows it fails when the fish is pushed down.
- UI inspection (Playwright screenshots) did not run. The implementer's e2e passes cover the one-line, bounds and animation checks, and I judged the UI from the code. The rest is a 28x14 decorative SVG and one paragraph that uses existing token classes (`text-lg text-teal-soft`, both defined in `globals.css`).

## Coverage

Reviewed all five changed files: `fish.tsx`, `fish.test.tsx`, `page.tsx`, `page.test.tsx`, `e2e/look-home.spec.ts`. I also read `fish-color.ts` and the relevant `globals.css` tokens. The design doc was not re-read line by line. Names and prop shapes were checked against the ticket's restatement of the Contracts.

## Verdict
verdict: APPROVE
tip: 0f01295161fb173a6676955bf4292fca1a76459f
