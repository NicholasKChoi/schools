# SCH-050 docs report 2

- Ticket: SCH-050. Branch: sch-050-document-answer-correction. Tip: 442438a6e7d21ca3160a9dee1132f0c3c314cc2f
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-050-document-answer-correction

## Docs touched

- `README.md`: new "Answer correction and merge suggestions" section after "Answer drafting".

## Doc claims

- "A typed answer that normalizes to a listed entry name is stored as typed." `suggest.ts:suggestEntry` returns null when a target name equals the normalized text; `service.ts:submitAnswer` then stores the text.
- "An exact alias ... or a text close to an entry name or alias ... is not stored. The call returns `{ suggestion }` carrying the entry's name." `suggestEntry` alias hit and `isClose` loop return `target.text`; `submitAnswer` returns `{ suggestion }` before the store call.
- "the tolerance grows with the answer's length, and very short answers are never close". `fuzzy.ts:maxEdits` (0, 1, or 2 by the shorter key's length) and `isClose`.
- "An alias goes to the lowest-index entry that lists it. Otherwise the closest form wins, and a tie goes to the lower entry index." `suggestEntry` (`targets.find` on aliases; the strict `<` on distance keeps the first target).
- "A suggestion changes no round state: the player has not answered yet." `submitAnswer` returns before `deps.store.submitAnswer`.
- "The suggestion is only that one entry name, never the prompt's list of accepted answers." The return value is `{ suggestion: string }`.
- "shows the suggestion as a `<typed> -> <entry>` line ... Submitting the same text again sends the entry name ... Editing the text drops the suggestion." `round-view.tsx` lines 101, 154, 147-150. The entry name normalizes to a listed name, so `suggestEntry` returns null and it is stored.
- "records each pair of unlisted answer groups ... whose normalized answers are close. A listed group is never in a pair." `match.ts:closePairs` filters `!head.listed`, then `isClose` on normalized forms.
- "strips these pairs from every viewer but the host. The host gets them only in the revealed phase, minus pairs already merged and pairs with a group whose members are all rejected." `rules.ts:viewReveal` deletes `suggestions`; `hostSuggestions` checks role host, phase revealed, the cluster and live-group filters.
- "a pair the host leaves alone stays unmerged." The merge happens only through the review merge op in `merge-suggestions.tsx`.
- "Neither merges anything on its own." Nothing in the paths above applies a merge.

## Removed claims

None.

## CONTEXT.md Design docs rows

None.

## Checks

- Lint: not run (docs-only change to one Markdown file; no code touched).
- Codegen: not configured.
- Links: the section adds no links. No threshold, count, or line number is quoted.
- Only `README.md` changed.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 442438a6e7d21ca3160a9dee1132f0c3c314cc2f
