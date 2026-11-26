# SCH-022 review (15)

Verdict: **REQUEST CHANGES**

Branch: sch-022-reveal-group-sections-with-answer-heading, tip 67652377104c587dfd49ac9806a8a07adf6455c0. Base: origin/main ccac500 (the merge-base). Full review, not delta mode: no approved tip was passed, and review 10 bounced the branch. Scratch: review-sch-022-reveal-group-sections-with-answer-heading.

The code is correct against the contract, and every review-10 finding landed: the leak test setup and precondition, the `heading` doc comment fallback, and the listed assertion records. Two blocking findings remain. Both are gaps in the mutation record (ticket criterion 10). No production code needs to change.

## Blocking findings

1. `src/lib/game/match.test.ts:218` - test - The second assertion of "gives every member the first member's form when readable forms differ" (`{ p1: "tacos", p2: "Taco" }` -> `["tacos", "tacos"]`) has no recorded break that fails on it. The only recorded break for this test (implementer-9, "per-member heading (later member's text)") fails first on line 217, so line 218 never runs under it. Implementer-14 did not re-run anything for this test. - why it matters - Criterion 10 requires a break that fails on each assertion itself. Line 218 is the assertion that pins join order rather than any form-based choice, so it is the one that catches a "canonical form" implementation. - direction - Run this break at `match.ts:83-86`: set each group's heading to the alphabetically lowest `readableAnswer` among its members, a working "canonical form" alternative. Precondition: line 217 still passes under it, because min("taco", "tacos") = "taco", the first member's form there. Line 218 goes from `["tacos", "tacos"]` before the break to `["taco", "taco"]` after it, so it fails on line 218. Record the break against line 218. If you turn the two assertions into `it.each` rows instead, the same break fails the reversed row.

2. `src/lib/game/match.test.ts:211-213` - test - The test name claims "not raw text, the strict value or an n: key". The record covers raw text (implementer-9, heading = raw display text) and the strict value (heading = strict `normalizeAnswer`). Nothing covers the "n: key" case for this test: implementer-9's key-form break lists only "listed-group test, leak test, whole-reveal leak list", and implementer-14's `n:` breaks were run only against the leak test. - why it matters - A case the test name claims with no failing break is an unrecorded item (common.md, Tests: "each case a test's name claims"). - direction - Run `match.ts:85` `heading = answerKey(first, index)`, a key-form heading (`index` is already in scope at `match.ts:46`), and record its failure on line 213. Before the break the result is `["the big apple", "the big apple"]`; after it, `["n:bigapple", "n:bigapple"]`. If the break does not fail there, remove "or an n: key" from the test name.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

1. pass - `normalize.test.ts:51-63` has the plain, ampersand-and-punctuation, and whitespace rows, all giving "mac and cheese". The `join("")` break failed them (implementer-9).
2. pass - the "Beatles", "Cherries", "The Tacos", and "Cake" rows. The singularize and article-strip breaks failed them (implementer-9).
3. pass - `normalizeAnswer` keeps the same statements over the shared `words()` (`normalize.ts:18-34`). Its pre-existing tests are unedited; the diff touches only the import line. The two functions are empty on the same inputs: `singularize` keeps at least 1 character of a word of 3 or more, and the article shift needs 2 or more words. Tests: `normalize.test.ts:65-72`, with both assertions recorded (implementer-14).
4. pass - `match.test.ts:202-209`. Recorded breaks for listed text, strict value, key form, and raw text fail it. A heading set to the readable form of the listed text would pass this test, but the leak test catches it (`mac and cheese"`, recorded by implementer-14).
5. pass with a record gap - `:211-213` and `:216-219`. See findings 1 and 2.
6. pass - `:221-223`. The fallback is `displayText`, giving "?!" from " ?!  ". The later-member and no-fallback breaks are recorded.
7. pass - `:225-235` checks with `"heading" in e` on two schooled groups, one unschooled entry, and one no-answer entry. All three assertions are recorded.
8. pass - `:237-254`. The precondition asserts the key is `a:0` and both members are `[true, 0]`. The realistic leak (heading = `prompt.answers[...]`.text) and each item in the leak list have their own recorded failing break (implementer-14). I checked the strict keys by hand: "Macs & Cheeses!" -> `macandchees`, the same as listed "Mac and Cheese".
9. pass - `types.ts:78-84` states every Scope fact and the fallback. Checked against `match.ts:79-89`: the heading is `readableAnswer(first) || first`, and `first` is the stored `displayText`.
10. **fail** - findings 1 and 2. Every other assertion in the added or changed tests has a recorded break that fails on it.
11. pass - `reveal-view.test.tsx:63-79` counts 2 sections, and sameRun-always-false fails it (3 sections). The second "schooled group" is the no-answer run, which Scope counts as a schooled run.
12. pass - `:71` checks the `H3` tag; the prompt is the `h2` (`:66`). The `role="none"` break failed it.
13. pass - `:85-87`: one combined row assertion (`["MiaPizza", "BobPIZZA"]`) and two markers in total.
14. pass - `:108-125`.
15. pass - `:90-95`. Note: the fixture sets `heading: undefined` (the property is present) rather than leaving the property out.
16. pass - the `rows` helper and the table and ordering expectations are unchanged. Only the tests named in Scope changed assertions: the whole-reveal `toEqual`, the reveal-view row tests, and the room-screen `Schooled!` counts.
17. pass - see Invariants.

## Invariants touched

- No answer shown before the reveal: holds. `RevealView` returns null without `view.reveal`; the diff changes only markup inside the reveal.
- One server-side matching function: holds. The heading is decided only in `computeReveal`. `readableAnswer` is never used as a key (`answerKey` still calls only `normalizeAnswer`). The client's `sameRun` compares server group numbers and null answers and never normalizes.
- Room password gates the room: holds. No route, service entry point, or store read changed.
- Prompts stay hidden until played: holds. The heading comes only from the first member's own stored answer (`entry.answer`), never from `prompt.answers` or the key. The reveal reaches clients unchanged through `service.ts:212-235`. The new leak test covers a group that matches a listed entry.

spec-checklist: Contracts (no Key-surface name changed; `heading` and `readableAnswer` are the names in the ticket and in M2.md's Contracts and Modules tables) ok. Scope (no Out-of-scope work; no open question answered with an invented constant) ok. Naming ok. All four Game-rules items hold, as above. Design: M2.md `RevealEntry` "plus heading?" and the `normalize.ts` row (`readableAnswer`, server-only) match the code, and no seam is closed off.

## Lint

`npm ci`, then `npm run lint && npm run typecheck`: clean. Unit tests for `src/lib/game` and `src/components/room`: 19 files, 474 passed.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## UI inspection

Not run. `commands.preview` is set, but the repo has no Playwright: it is not in `package.json` or in the task checkout's `node_modules`. Judged from the code: the `h3 text-lg font-bold` heading and the `Schooled!` marker stack inside the existing bordered `li`, and names wrap through `flex flex-wrap gap-2`. Each state the ticket distinguishes renders different markup: a section with a heading versus a name and answer row.

## Non-blocking notes

- `match.test.ts:202-223`: the four heading-value tests call the `headings` helper and differ only in input and expected value. They could be one `it.each` table, and the two-direction case at `:217-218` would then become separate rows, each with its own break.
- `reveal-view.test.tsx:91`: the stored-reveal fixture keeps a `heading` property set to `undefined`. A JSON-stored reveal has no property at all. The view's `??` treats both shapes the same.
- `reveal-view.tsx:44-48`: a very long heading with no spaces can overflow the bordered box (there is no `break-words`). The old answer span had the same issue.
- `match.ts:79-89`: the heading loop sits between the `unschooled` and `unanswered` declarations. Placing it right after `schooled` would read more naturally.
- `reveal-view.test.tsx:67` uses `Array.from(..., (s) => s as HTMLElement)` while `:112` uses `querySelectorAll<HTMLElement>`. Pick one form.
- The manager still owes the M1 design-doc updates listed in ticket Scope.

## Coverage

I read every changed file in full or through its whole diff: `src/lib/game/{normalize,match,types}.ts`, `src/lib/game/{normalize,match}.test.ts`, `src/components/room/reveal-view.tsx`, `reveal-view.test.tsx`, `room-screen.test.tsx`. I traced the reveal from `service.ts` `storeReveal` -> `putReveal` -> `revealInput`/`buildView` to `RevealView`. Mutation records: implementer-9 and implementer-14. Production code has not changed since 52ae3fe, so implementer-9's breaks still count for the tests left unchanged.

REPO.md review checklist:
- Every diff: no Next.js API use changed, and no request-data component was added. The `"use client"` file `reveal-view.tsx` imports only types and the existing `HostControls`.
- App UI: the diff touches no `src/app/**` path. Game state was traced anyway (heading created in `computeReveal`, owned by the server, rendered only by `RevealView`).
- Shared code: no `next.config.ts` change.

LESSONS.md has no entries, `exemplars` is empty, and no LSP tool was available.
