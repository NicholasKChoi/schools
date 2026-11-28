# SCH-042 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-042-reveal-merge-suggestions.md

Summary: "Suggest merges for close unlisted answer groups on the host's reveal". Feature, M3 (M3.1), web-app, risk high (guards the one-matching-function invariant, changes the view builder and the stored reveal), about 190 business lines, depends on SCH-040 (`isClose`, alias-aware index, read from its ticket).

Covered: `MergeSuggestion` and `RoundReveal.suggestions` types; `computeReveal` pairs (unlisted `n:` groups only, each pair once, `a < b`, sorted, omitted when empty); `ViewInput.rawReveal`; `buildRoomView` always sets or removes `suggestions` on a copy (host + revealed only, filtered by review merges and fully rejected groups, membership from the raw reveal); `buildView` wiring only (no `submitAnswer` change, so no clash with SCH-041); new `MergeSuggestions` (Merge sends `{type:"merge",groups:[a,b]}` through `HostReview.send`, Ignore is client-local); `RevealView` host branch. Hotspot tests are named as criteria: the player and `ended` strip when no review exists, the reviewed-versus-raw group numbering, no input mutation, and no `a:` groups in pairs.

Ticket decisions to check:
- `computeReveal` omits `suggestions` when there is no pair. The design is silent, and this keeps existing `toEqual` comparisons of computed reveals valid.
- `ViewInput.rawReveal` is required (`RoundReveal | null`), so every `ViewInput` builder in tests must supply it.

Diagram: one Mermaid flowchart (crosses server and host UI). No acceptance spec, per the design.

Open questions: none. Overlap: none. SCH-041 also edits `service.ts`, but in a different function.

Checks: `ticket-lint.py --graph --spec` is clean after two fixes (fuzzy.ts is marked as new in SCH-040, and the design reference was reworded). Searches: README and `docs/` do not describe the reveal shape. Only comments in `rules.ts` and `types.ts` become stale, and Scope names them. No scratch checkout was made.
