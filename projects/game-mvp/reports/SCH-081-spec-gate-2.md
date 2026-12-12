# SCH-081 spec-gate report 2

Read at the SCH-079 branch tip (1bd0484, the task checkout `worktrees/sch-079-short-answer-typo-suggestion`), since SCH-079 is not integrated. The ticket's claims match it: `typedAnswer` in `normalize.ts`, `ClosenessForm` and `maxEdits`/`isClose` taking forms in `fuzzy.ts`, `editDistance` still on strings, `suggest.ts` building a form, and `match.ts` `closePairs` carrying `typedLength`. The `blue`/`bleu` sample is sound: key `blu` has 3 characters, `typedAnswer` is `blue` with 4, and the keys are one edit apart.

ticket-lint: no errors. Two review-only warnings (criteria 1 and 4). Both are on prose in a design doc that no test can run, so reviewer confirmation is acceptable under item 2.

Checked with no gap: grounded scope (every M3.md statement the ticket lists exists at the line the ticket describes: rows at lines 33, 147-148, 161, 224, 296 and 376); no open questions; Type Docs with Milestone none adds no behavior; no code diff; no diagram trigger; On merge `none`; risk standard is right (no critical path touched); no Unverified assumptions apply; no rule exceptions; no overlap with other open tickets. M1, M2, M4 to M7 and CONTEXT.md hold no other statement of the key-length rule (searched `maxEdits`, `isClose`, `min(a.length`, "very short").

## Notes

- The graph row for SCH-081 has an empty Component, while the ticket says `web-app`. Manager bookkeeping only.
- Criterion 2 says "one sample shows a key shorter than its typed form" and Scope names `blue`/`bleu`. Sound as written.

## Spec gaps

- Docs (item 11) and Scope - `design/M3.md` Defaults section, line 382 ("Threshold: fuzzy closeness is 0 edits under 4 characters, 1 for 4-7, and 2 for 8 or more (normalized)") also states the rule by normalized (key) length and is not in Scope's list. The ticket's own search instruction would probably find it only through "very short" or `maxEdits`, which this line does not contain. An implementer following the list would leave a stale decision line, and criterion 2 ("no statement ... still says the allowance is by key length") would fail on review. Fix: add this line to Scope's statements-to-fix list so it states the thresholds are read on the shorter typed length, and name it in criterion 3's consistency list. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
