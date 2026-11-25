# SCH-022 research 3: reveal heading source

**Question**: may a schooled group's heading on the reveal be the host's matched accepted-answer text (A), or only the first player's own text (B)?

## Facts
- Rule: INVARIANTS.md:34 "the prompt list and accepted answers reach only the host". M1 design Decision: "The reveal never shows accepted answers or whether an answer was on the list". Spec-gate 2 gap 1 flagged the same conflict.
- Accepted answers do not change who is grouped today. `answerKey` (src/lib/game/match.ts:26-29 at origin/main 23a8d51) maps a listed answer to `a:<i>`, else `n:<normalized>`. The listed map is keyed by the same `normalizeAnswer` (match.ts:20), so two answers share a key exactly when they normalize equal, listed or not. The list only changes which key string is used. Heading text is the only visible effect of option A.
- `normalizeAnswer` (src/lib/game/normalize.ts:18-30) folds case, accents, "&" to "and", punctuation, leading articles, plural "s": "mac & cheese!!" and "Mac and cheese" group together.
- Option A leaks: a heading different from what players typed shows that the answer was on the list (spec-gate 2). Only the matched entry's text leaks, not the full list. It also forces Risk to high and edits to INVARIANTS.md, the M1 design and PROJECT.md Decisions.
- Option B: ticket drops the accepted-answer branch, the `a:` criterion and the leak carve-out; heading = first member's display text (trim, collapse whitespace) in join order. A unlisted answer already behaves this way. Cost: heading can read "mac & cheese!!" when the host listed "Mac and cheese"; it is whatever the first-joined player typed. No spec work on invariants. SCH-023 (fun phrase) unaffected in kind.
- Option A upside: clean, host-curated headings ("Mac and cheese"), matters most with sloppy typing. Later fuzzy matching (M2) would make the curated heading more useful, but nothing needs it now.

## Options
- A - amend rule: matched accepted answer's text may be the heading - tidy heading; cost: reveals that an answer was on the list, invariant/decision/design amendments, Risk high, one more test - conflicts with INVARIANTS.md:34 and M1 decision until amended.
- B - heading is first player's text only - no leak, smaller ticket, no rule change - heading may be messy - no conflicts.

## Recommendation
B. The list currently changes nothing but the heading, so the leak buys only cosmetics; B keeps the invariant and the "no hint whether listed" design. Revisit A if owners find messy headings annoying in play (small follow-up). This is the owner's call: the backlog item asked for A.

## Unknowns
- How messy real headings get in play (needs a game). Unverified: M1 design Decision wording read via spec-gate 2 quote, not the design file itself.

## Sources
- INVARIANTS.md:34; PROJECT.md:45; reports/SCH-022-spec-gate-2.md; tickets/SCH-022-reveal-group-sections-with-answer-heading.md (Scope, criteria 1-3)
- src/lib/game/match.ts:20,26-29; src/lib/game/normalize.ts:18-30 (origin/main 23a8d51)

## Board item

## Q?: Reveal group heading: may it show the host's accepted-answer text? Yes (A): players learn an answer was on the list
kind: decision
blocks: SCH-022 (Show each schooled group on the reveal as one section headed by its shared answer), SCH-023 (fun phrase per schooled group)
options: A) Allow it: heading is the host's listed text, e.g. "Mac and cheese"; players can tell it was listed | B) Don't: heading is the first player's own text, e.g. "mac & cheese!!"; nothing from the host's list is shown
recommendation: B: the list only changes the heading, so A buys looks at the cost of changing a privacy rule; revisit if headings look messy

Only you can settle this: you asked for the group heading to be the matched accepted answer, but a standing rule says the host's accepted answers never reach players and the reveal never hints whether an answer was on the list. Both reveal tickets wait on it.
- Grouping is the same either way: "mac & cheese!!" and "Mac and cheese" already land in one group because answers are compared after tidying case, punctuation, "&" and plurals.
- A: heading is the host's text for that group only (not the rest of the list). Players can infer it was on the list when the heading differs from what they typed. Needs the rule, the M1 design and the decision log amended, and a stricter review.
- B: heading is whatever the first player to join typed, tidied for spaces. May look messy, no rule change, smaller ticket.

### Answer
