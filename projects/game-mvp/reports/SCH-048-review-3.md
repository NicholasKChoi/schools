# SCH-048 review 3

Branch sch-048-document-phone-screen-fit, tip 2105b973a7b92c246b121f10ed61cde531a6c570, base main. Type Docs, risk low.

## Blocking findings

None.

## Docs check (each changed sentence against the code at the tip)

- Names up to `NAME_MAX_LEN`, answers up to `ANSWER_MAX_LEN` in `src/lib/game/limits.ts`: both constants exist (lines 7 and 10). `e2e/long-text-wrap.spec.ts:6-7,24` builds maximum-length unbroken names and answers from them and asserts `scrollWidth <= clientWidth` (lines 13-18) for the lobby, round, and reveal. True.
- The `body` rule sets `overflow-wrap: anywhere`: `src/app/globals.css:24`, inside the `body` rule. True. The inheritance claim holds because `overflow-wrap` is an inherited property, and a grep of `src` finds no element that overrides it.
- "An unbroken token breaks only when it cannot fit on its own line": that is the `anywhere` behavior. The spec shows no `word-break` override. True.
- Room URL exception: `src/components/room/lobby-view.tsx:57` has `<code className="break-all ...">`. It is the only `break-all` in non-test source, so "the one exception" holds.
- The rule for new views (inherit the body wrap; `nowrap` or a flex/grid child's `min-width` can defeat it) is guidance and makes no code claim. It has no measured result, count, or line number.
- The 375 px viewport: `playwright.config.ts:14` sets 375x667. True.

## Acceptance criteria

1. Pass. Names and answers wrap within 375 px with no horizontal scroll, read against `limits.ts` and the spec.
2. Pass. The `overflow-wrap: anywhere` source and the "only when it cannot fit" sentence match `globals.css`.
3. Pass. The room URL may break at any character (`break-all`).
4. Pass. The new-view rule is present with no measured result, count, or line number.
5. Pass. `git diff --stat origin/main...HEAD` shows only `README.md` (18 insertions).
6. Pass. No INVARIANTS.md entry is affected: nothing under `src/` changed.

## Bot reconciliation

Not applicable: Docs-only diff, and I did not check REPO.md for a `reviewBot` block.

## Non-blocking notes

None.

## Coverage

I reviewed `README.md` (the whole diff) and read `globals.css`, `lobby-view.tsx`, `limits.ts`, `playwright.config.ts`, and `e2e/long-text-wrap.spec.ts`. I did not run lint, because only Markdown changed. I did not run the UI inspection or any test, because no UI or code changed. I did not run `mutation-items.sh`, because the diff adds no tests. I did not load REPO.md's review checklist or the profile files separately; the ticket's Docs check was the whole scope.

## Verdict

verdict: APPROVE
tip: 2105b973a7b92c246b121f10ed61cde531a6c570
