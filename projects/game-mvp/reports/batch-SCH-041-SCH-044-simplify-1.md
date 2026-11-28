# Simplify batch SCH-041..SCH-044

Each member: /simplify invoked via the Skill tool in the task checkout (4-angle review by subagents), low-risk fixes applied, `npm test` and `npm run lint` clean (unit only), committed. Nothing pushed.

simplify-proof: sch-041-submit-time-correction commit eb2fe20aa2a7acf6015957f75c651e577d732fa0
simplify-proof: sch-042-reveal-merge-suggestions commit 2b4e40c597a996375db90500a08f60c61ef6fa94
simplify-proof: sch-043-draft-answers-server commit de0014dab0d3ecc5f756c2128578d11cdd6cdaad
simplify-proof: sch-044-draft-answers-form commit 237c7bd789043e0547de52686d088ab269824eec

Final tips: 041 eb2fe20, 042 2b4e40c, 043 de0014d, 044 237c7bd (full SHAs above).

## Changes
- 041: named the server-changed condition in round-view.tsx unmount path.
- 042: hostSuggestions returns early when no pairs stored; clearer review-applies check in rules.ts.
- 043: DRAFT_MAX_ENTRIES derived from MAX_ACCEPTED_PER_PROMPT.
- 044: rebased onto new 043 tip (fork point db9945dd60e9d7a6d6ee7ee15eab5684aff1528c, clean, no conflicts), then renamed e2e `entryCount` to `draftedEntries`.

## Skipped (judged larger than a trim or behavior-adjacent)
- 042: moving suggestion ownership into applyReview/dropping rawReveal; reusing clusterNumbers; e2e helper dedup.
- 043: sharing redis guard/parse helpers, Lua scripts to native commands, sha256 helper export, cleanForm double normalize.
- 044: create-room-form state consolidation, useDraftQueue extraction, e2e shared helper file.
- 041: shared entry-forms helper with match.ts, test helper consolidation in service.test.ts, prompt caching.
- Tried and reverted in 042: object-rest to drop `suggestions` (eslint no-unused-vars warning).
