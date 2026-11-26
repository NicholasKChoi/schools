# SCH-022 review (10)

Verdict: **NEEDS_SPEC** (plus blocking REQUEST CHANGES findings below, fixable now)

Branch: sch-022-reveal-group-sections-with-answer-heading, tip 52ae3fe02a88ab8321e3af22955815ac2bf0635d, base origin/main ccac500. Full review (not delta). Scratch: review-sch-022-reveal-group-sections-with-answer-heading.

## Spec gaps (NEEDS_SPEC)

1. **Ticket Type is `Chore`, but the change cannot be made as a Chore.** The review rule for a Chore is that no behavior the owner sees changes and no pre-existing test assertion changes. This ticket's whole purpose is a visible change: the reveal goes from per-row answer text to one section per schooled group, with an `h3` heading and one marker per section. It also has to change pre-existing assertions: `room-screen.test.tsx:304,314` (`Schooled!` counts 2 -> 1), the whole-reveal `toEqual` in `match.test.ts:186-193`, and the rewritten `reveal-view.test.tsx` row tests. The ticket's Scope even lists those edits. The implementer's own commit is typed `feat:`. Acceptance-test does not run on a Chore, so the rendering criteria (9-13) would ship with no acceptance-test pass. **Who decides:** the ticket agent in a re-spec, approved by spec-gate. Set the Type to Feature (or whichever non-Chore type the factory uses for a visible behavior change) so acceptance-test runs. No owner question is needed: the owner already asked for the visible change (Source: Q23/Q24). The code needs no change for this gap. The test findings below still need fixing.

## Blocking findings

1. `src/lib/game/match.test.ts:237-248` - test - The test "keeps accepted-answer text and keys out of the serialized reveal" does not have the setup criterion 8 requires. It needs "a list [that] holds the matched entry and other entries", but here the group ("NYC!"/"nyc") matches no listed entry: its key is `n:nyc`, and the existing table row "NYC against listed New York City" (`match.test.ts:80-85`) confirms NYC does not match "New York City". No `a:` key or matched listed text exists in this reveal, so a working "heading = the matched accepted answer's text" implementation can never fail it. The whole-reveal test (`:175-194`) has the same gap: its schooled group "Kilimanjaro" is unlisted. So no test covers leaking a matched entry's text into the serialized reveal. - why it matters - Criterion 8 and the invariant "Prompts stay hidden until played" (accepted answers reach only the host) rely on this test, and as written it cannot catch the realistic leak. - direction - Use a schooled group that matches a listed entry while no member's raw or readable text equals the listed text. Example: `prompt("Mac and Cheese", "Boston", "Chicago")`, answers `{ p1: "Macs & Cheeses!", p2: "mac and cheeses" }`. The strict keys are both `macandchees`, equal to the listed key; the readable forms are "macs and cheeses" and "mac and cheeses". First assert the precondition: `answerKey("Macs & Cheeses!", buildAnswerIndex(prompt(...)))` is `"a:0"`, and both entries are `schooled: true` with the same group. Then assert the JSON does not contain `"Mac and Cheese"`, `"mac and cheese"`, `"macandchees"`, `"Boston"`, `"Chicago"`, `"a:"`, `"n:"`. The production change it must fail on: `match.ts:85`, set `heading` to `input.prompt.answers[index.get(normalizeAnswer(first))!].text` when the key is listed. Before that break the JSON holds the heading "macs and cheeses"; after it, it holds "Mac and Cheese". Record that break, and the existing key-form break, against this test.

2. Several assertions have no recorded failing break - test - The mutation record (`SCH-022-implementer-9.md`, Mutation checks) is per test. A multi-assertion test stops at its first failing assertion, so the assertions below have no break in the record that can be the one that fails:
   - `src/lib/game/normalize.test.ts:69-72` "is non-empty when normalizeAnswer is": both assertions. The implementer states no break was run. Break: drop `.replace(/&/g, " and ")` in `words()` (`normalize.ts:23`).
   - `src/lib/game/normalize.test.ts:65` `expect(normalizeAnswer(input)).toBe("")` in the "is empty exactly when" table. The only recorded break ("returns x for empty") is in `readableAnswer` and fails line 66.
   - `src/lib/game/match.test.ts:232` playerId-order precondition. No recorded break changes entry order.
   - `src/components/room/reveal-view.test.tsx:66` (changed h2 assertion). None of the recorded reveal-view breaks touch the prompt heading.
   - `src/components/room/reveal-view.test.tsx:77-78` (no-answer section names and marker in the first test). Every recorded break that would hit them fails earlier on the taco section (lines 71-74).
   - `src/components/room/reveal-view.test.tsx:114` (one section for neighbouring no-answer entries). The recorded break for that test ("answer text per name") fails on line 115.
   - `src/components/room/room-screen.test.tsx:304` and `:314` (changed `Schooled!` counts). No recorded break was run against room-screen tests.

   - why it matters - an assertion with no failing break is not shown to be able to fail (common.md, Tests). - direction - For each listed assertion, run a break that fails on that assertion and record the break and the failing assertion. Examples: render `Schooled!` per name in `reveal-view.tsx:49-55` for room-screen (count 1 -> 2); emit the unschooled `<ul>` for the no-answer run for line 114 (sections 1 -> 0); render the prompt in an `h3` for line 66. Where an assertion is a pure precondition that no break can fail, delete it or split the test so a break reaches it. Do not leave it unrecorded.

3. `src/lib/game/types.ts:79-80` - contract (text) - The doc comment says the heading is "the readable form of the group's first member's answer". `match.ts:85` (`readableAnswer(first) || first`) sets it to the first member's display text when that readable form is empty (e.g. "?!"), and the test at `match.test.ts:221-223` pins exactly that. The sentence says more than the code does. - direction - replace lines 79-81 with:
   "Set by the server, and only displayed by clients, iff the entry has an answer and is schooled: the readable form of the group's first member's answer, or that member's answer text when the readable form is empty; the same on every entry of the group. Absent on unschooled and no-answer entries, and on reveals stored before it existed."
   Facts that must survive: set by the server; clients only display it; present iff the entry has an answer and is schooled; the readable form of the group's first member's answer; the same on every entry of the group; absent on unschooled entries, no-answer entries, and reveals stored before it existed.

## Acceptance criteria

1. pass - readable form keeps spaces and tidies the text: `normalize.test.ts:52-63` rows plain/ampersand/whitespace; the `join("")` break failed them.
2. pass - plural "Beatles", "-ies" "Cherries", "The Tacos" rows; the singularize and article breaks failed them.
3. pass - empty iff: `words()` is shared and `normalizeAnswer` is the same statements as at base (`normalize.ts:18-34` vs base). A `singularize` result can never be empty (the minimum length is 3 and it removes at most 2 chars), and the article shift needs more than 1 word, so the two functions are empty on the same inputs. Existing `normalizeAnswer` tests are unedited (diff touches only the import line). The assertion-record gaps at `:65` and `:69-72` are in finding 2.
4. pass - `match.test.ts:202-209`: members differ from the listed text and from each other. Listed-text, strict, key and raw-text breaks recorded as failing.
5. pass - `:211-219`, including the Taco/tacos order check in both directions.
6. pass - `:221-223` ("?!" vs "!?", fallback to the first member's text).
7. pass - `:225-235`: two schooled groups, one unschooled, one no-answer; property check with `"heading" in e`.
8. **fail** - finding 1: the list does not hold the matched entry.
9. pass - `reveal-view.test.tsx:63-79` counts 2 sections (the taco group and the no-answer run, which the ticket counts as a schooled run), checks one heading, the names, and no per-name answer text. Note: the second "schooled group" is the no-answer run, not a second answered group.
10. pass - `:71` checks tagName `H3` under the `h2`; the `role="none"` break failed it.
11. pass - `:85-88` (exact row text "MiaPizza"/"BobPIZZA", two markers in total).
12. pass - `:109-126`.
13. pass - `:91-96`. Note: the fixture sets `heading: undefined` (property present) rather than deleting the property. The view uses `??`, so both shapes behave the same here.
14. pass - the `rows` helper and the table/ordering expectations are unchanged. Only tests named in Scope changed assertions.
15. pass - see Invariants.

## Invariants touched

- No answer shown before the reveal: holds. `RevealView` returns null without `view.reveal`; the diff only changes markup inside the reveal.
- One server-side matching function: holds. The heading is computed only in `computeReveal` (`match.ts:79-89`). The client's `sameRun` compares server group numbers (pre-existing) and never normalizes. `readableAnswer` is never used for matching (only `answerKey` -> `normalizeAnswer`).
- Room password gates the room: holds. No route, action or store read changed.
- Prompts stay hidden until played: holds by code. The heading is derived only from the first member's own stored answer (`entry.answer`, which is display text), never from `prompt.answers` or the key. Test coverage of the listed-match case is finding 1.

spec-checklist: Contracts/Key surfaces (no listed name changed; `heading` is a new optional field the ticket names): ok. Scope (no Out-of-scope work; no open question answered with a constant, since the readable-form rules come from the owner's Q24 answer): ok. Naming: ok. Game rules: all four hold as above.

## Bot reconciliation

REPO.md has no `reviewBot` block; skipped.

## Lint

`npm run lint` and `npm run typecheck` clean in the scratch (after `npm ci`). Unit tests for `src/lib/game` and `src/components/room`: 19 files, 474 passed.

## UI inspection

Not run. The repo has no Playwright: there is no `playwright` or `@playwright/test` in `package.json` or in the task checkout's `node_modules`. Judged from code instead: the heading `h3 text-lg font-bold` sits inside the existing bordered `li`, and names wrap via `flex flex-wrap gap-2`.

## Non-blocking notes

- `reveal-view.tsx:42`: a reveal stored before the no-answer change (its no-answer entries have `schooled: false`; see the shape in `room-store.contract.ts:61`) now goes down the unschooled branch and renders `{entry.answer}` = null. The player's name then shows with no "no answer" text, where the base showed "no answer". Rooms live 1 day, so this affects only rooms open across both deploys.
- `reveal-view.tsx:44-47`: a very long single-token heading (no spaces) can overflow the bordered box (no `break-words`). The answer span already had this problem.
- `match.ts:79-89`: the heading loop sits between the `unschooled` and `unanswered` declarations. Putting it right after `schooled` would read more naturally. The casts `entry.group as number` / `entry.answer as string` follow from the filter.
- `reveal-view.test.tsx:67` uses `Array.from(..., (s) => s as HTMLElement)`, while `:113` uses `querySelectorAll<HTMLElement>`. Pick one form.
- The manager still owes the M1 design-doc updates listed in the ticket Scope.

## Coverage

Reviewed every changed file: `src/lib/game/{normalize,match,types}.ts`, `src/lib/game/{normalize,match}.test.ts`, `src/components/room/reveal-view.tsx`, `reveal-view.test.tsx`, `room-screen.test.tsx`. Also read: the `RevealEntry` consumers (store contract and fixtures, which have no schema that would strip `heading`), and sibling components for heading/section style (`round-view.tsx:47-51`, `lobby-view.tsx:19-22`, `room-screen.tsx:26-27,132`). REPO.md review checklist: Every diff (no Next.js API use changed; the `"use client"` file `reveal-view.tsx` imports only types and the existing `HostControls`). App UI: game state traced (heading created in `computeReveal`, server-owned, rendered only by `RevealView`); every comparison goes through `normalizeAnswer`. Shared code: no `next.config.ts` change. LESSONS.md has no entries; `exemplars` is empty. No LSP tool was available.
