# SCH-081: Update the M3 design doc's closeness contract to the typed-length allowance

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: One server-side matching function; Room password gates the room; Prompts stay hidden until played (adjacent by path only: the ticket describes `fuzzy.ts` and edits no code)
- **Unverified assumptions**: none
- **LOC estimate**: ~0 business logic (docs only; about 8 statements in the M3 design doc)
- **Depends on**: SCH-079
- **On merge**: none
- **Source**: BACKLOG.md "(docs) The M3 design doc Fuzzy section ... [follow-up SCH-079]"; reports/SCH-079-implementer-7.md

## Context

The M3 design doc is the authority for submit correction and reveal merge suggestions (CONTEXT.md Design docs), so its Fuzzy contract must match the merged code. SCH-079 changes how the edit allowance is decided: it comes from the shorter of the two answers' typed lengths (`typedAnswer` in `src/lib/game/normalize.ts`), not from the key lengths, and `maxEdits` and `isClose` take `ClosenessForm` values (`{ key, typedLength }`) instead of bare keys. The design doc still says all three functions take keys and that `maxEdits` uses `min(a.length, b.length)`.

## Scope

Docs only; no code changes. Describe the code as merged by SCH-079 (branch `sch-079-short-answer-typo-suggestion`): `normalize.ts` exports `typedAnswer` (the `normalizeAnswer` processing without `singularize`, same article rule, words joined); `fuzzy.ts` exports `ClosenessForm`, and `maxEdits(a, b)` and `isClose(a, b)` take `ClosenessForm`s while `editDistance` still takes two key strings; `suggest.ts` keeps each name's and alias's form and `match.ts` `closePairs` carries the typed length of each group's first answer, so both use the same decision. The thresholds (0 under 4, 1 for 4 to 7, 2 for 8 or more) are unchanged but are now read on the shorter typed length. Verify each claim below against the code at origin/main once SCH-079 is merged; the code wins over this ticket.

the M3 design doc (state dir, design/M3.md), statements that become untrue, each to fix against the code:

- Module table row for `src/lib/game/fuzzy.ts`: "closeness of two normalized keys" and its exports list (it omits the `ClosenessForm` type).
- Fuzzy section: "All three functions take `normalizeAnswer` keys." Only `editDistance` takes keys now.
- Fuzzy section: the `maxEdits` bullet's `m = min(a.length, b.length)` (key lengths) and the `isClose` bullet's key-based signature and formula.
- Fuzzy section samples: `krillion`/`krillin` ("m=7") and `cat`/`bat` ("m=3") state their allowance by key length; restate them by typed length. Add a sample for the case the change exists for (an answer whose key is shorter than its typed form, such as `blue`/`bleu`, whose key `blu` is 3 characters but whose typed length is 4).
- Submit correction section, step 3: "`isClose(n, f)`" compares keys only; it now compares the typed answer's and each form's `ClosenessForm`. Ranking still uses `editDistance` on keys.
- `computeReveal` row "pairs" in the behavior table: "whose normalized keys are `isClose`".
- Extension-points row "tuning closeness": check it still holds (`maxEdits` remains the only threshold).
- Defaults section, "Threshold" line: "0 edits under 4 characters, 1 for 4–7, and 2 for 8 or more (normalized)" states the thresholds by key length; restate them as read on the shorter typed length.
- The M3.3 task-table row names `isClose`/`editDistance`/`maxEdits`; add `typedAnswer` and `ClosenessForm` only if that row lists the exported surface.

The implementer searches the state dir design docs and CONTEXT.md for any other statement of the key-length rule (`maxEdits`, `isClose`, `min(a.length`, "very short") and fixes the design docs; CONTEXT.md's `fuzzy.ts` line is handled by SCH-079's On merge. The README Answer correction text is SCH-079's and is not touched here.

**Out of scope:** any code, test, or README change; editing SCH-079's ticket; the M1, M2, M6, or M7 design docs unless the search finds the rule stated there.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The M3 design doc's Fuzzy section states that `maxEdits` and `isClose` decide by the shorter of the two answers' typed lengths (the `typedAnswer` form, before plural and trailing-`e` stripping), that `editDistance` is still measured between `normalizeAnswer` keys, and that the 0/1/2 thresholds are unchanged. Review checks it against `fuzzy.ts` and `normalize.ts` at the merged code.
- [ ] No statement in the M3 design doc still says all three Fuzzy functions take keys or that the allowance is by key length; the Fuzzy section's samples state their allowance by typed length, and one sample shows a key shorter than its typed form.
- [ ] (respec 1) The M3 design doc's module table, Submit correction step 3, the `computeReveal` pairs row, and the Defaults "Threshold" line describe the closeness check consistently with the Fuzzy section.
- [ ] Every function, type, and file name the edited statements use exists at the merged code with that signature (review reads `fuzzy.ts`, `normalize.ts`, `suggest.ts`, `match.ts`).
- [ ] Only design docs change; no source, test, or README file is in the diff.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-11

- Underspecified: the Defaults "Threshold" line in the M3 design doc also states the allowance by key length and was missing from Scope.
- Changed: added it to Scope's statements list and to criterion 3's consistency list.
- Nothing in the code branch is affected; this is a docs-only ticket.
