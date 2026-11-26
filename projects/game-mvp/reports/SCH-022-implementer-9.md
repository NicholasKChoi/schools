# SCH-022 implementer report (9)

Status: needs_review
Branch: sch-022-reveal-group-sections-with-answer-heading, tip 52ae3fe02a88ab8321e3af22955815ac2bf0635d (base origin/main ccac500)
Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-022-reveal-group-sections-with-answer-heading

## Files
- src/lib/game/normalize.ts: shared `words()` folding; `normalizeAnswer` uses it (output unchanged); new `readableAnswer`.
- src/lib/game/types.ts: optional `RevealEntry.heading` with doc comment.
- src/lib/game/match.ts: `computeReveal` sets `heading` on schooled answered entries (first member's readable form, display text if empty).
- src/components/room/reveal-view.tsx: schooled runs render as a `section` with `h3` heading, one "Schooled!", names only; unschooled rows unchanged minus marker.
- Tests: normalize.test.ts (readableAnswer tests added), match.test.ts (heading describe added; whole-reveal toEqual gains `heading`), reveal-view.test.tsx (rewritten for sections), room-screen.test.tsx (Schooled! counts 2 -> 1).

## Tests
Full `npm test`: 31 files, 756 passed, 58 skipped (pre-existing skips), 0 failed. No acceptance spec added (no harness).
Invariants encoded: readable form keeps spaces and leaves plural/article/trailing letters, empty iff normalizeAnswer empty; heading = first member's readable form (not listed text, later member, strict value, key); fallback display text; heading property only on schooled answered entries; no accepted text or `a:`/`n:` in serialized reveal; one section per run, one marker per section, no per-name answers, h3 heading role; stored-reveal fallback to first entry's answer (fixture without `heading`); the default fixture has `heading` for the primary path.

## Pre-existing tests edited
- match.test.ts "returns the round index and only RevealEntry fields...": the two schooled entries gain `heading: "kilimanjaro"`; leak list unchanged. Ticket Scope allows it.
- reveal-view.test.tsx "renders entries in server order..." and no-answer tests: rewritten for sections; fixture comment updated. Ticket Scope allows it.
- room-screen.test.tsx two `Schooled!` length assertions 2 -> 1. Ticket Scope allows it.
- normalize.test.ts existing assertions untouched (only import line extended).

## Doc claims
- types.ts `RevealEntry.heading`: "Set by the server, and only displayed by clients, iff the entry has an answer and is schooled: the readable form of the group's first member's answer, the same on every entry of the group. Absent on unschooled and no-answer entries, and on reveals stored before it existed." True per match.ts `computeReveal` loop over `schooled`.
- normalize.ts `readableAnswer`: "Display form of an answer: normalizeAnswer's folding with spaces kept and no singularizing or article stripping. Never a matching key." True per `words()` shared and `join(" ")`.
- Test fixture comment in reveal-view.test.tsx: heading "taco" is first member's readable form, matches neither member's answer text (members "Taco", "tacos").

## Pinned outputs
None pinned from engine output beyond the explicit expected values above.

## Mutation checks
Run in scratch `mutate-sch022` (provisioned with `npm ci`; recreated once to confirm the leak test, removed after). tree-record.sh on the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (status listing empty, branch committed), match. Every break reset with `git checkout -- <file>` and `git diff --exit-code` rc=0.
- normalize.ts `readableAnswer` join("") (rejected alternative: words joined): readableAnswer table rows plain/ampersand/whitespace/accent failed.
- `readableAnswer` map(singularize): plain row ("mac and chees") and plural/-ies/trailing-e rows failed.
- `readableAnswer` strips leading article: "leading article kept" row failed.
- `readableAnswer` returns "x" for empty: all four "is empty exactly when" rows failed.
- match.ts heading = strict `normalizeAnswer`: listed-group, unlisted-group and differing-forms tests failed.
- heading = raw display text: whole-reveal toEqual, listed and unlisted tests failed.
- no empty fallback: fallback test failed (`''` vs `'?!'`).
- per-member heading (later member's text): unlisted, differing-forms, fallback tests failed.
- heading on all answered entries: "present only on schooled answered entries" and whole-reveal toEqual failed.
- heading = listed text: listed-group test and "keeps accepted-answer text..." failed.
- heading = key form (`answerKey`): listed-group test, leak test, whole-reveal leak list failed.
- reveal-view.tsx heading `role="none"` (plain text alternative): section test, unschooled test, fallback test, lone no-answer test failed on heading role queries.
- no fallback to run's first answer: stored-reveal fallback test failed.
- marker removed from section: section, unschooled-marker count, lone no-answer tests failed.
- answer text per name: section test, neighbouring no-answer, lone no-answer failed.
- unschooled rendered as section: section count (2 vs 4), unschooled row text failed.
- no-answer heading emptied: section and lone no-answer tests failed.
Row "is non-empty when normalizeAnswer is" in normalize.test.ts (`&` gives "and") was not covered by a dedicated break beyond the join/empty mutants; it is a single assertion pair that `words()` returning no words for `&` would fail, but I did not run that break. Treat as unverified by mutation.

## Build, lint
`npm run lint` clean (0 warnings), `npm run typecheck` clean, `npm run build` succeeds. No codegen configured.

## Invariants
- No answer before reveal: view only renders on `reveal`; unchanged.
- One server-side matching function: client does no normalization; heading computed in `computeReveal`; `normalizeAnswer` output unchanged and existing assertions pass.
- Password gate, hidden prompts: no endpoint changed; heading never uses `prompt.answers` text (leak test).

## Unverified assumptions added
None.

## Out-of-scope findings
None. Manager still owes the M1 design doc updates listed in the ticket Scope.
