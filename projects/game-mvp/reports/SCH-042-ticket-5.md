# SCH-042 ticket author report (re-spec 2)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-042-reveal-merge-suggestions.md

Both mechanical gaps from spec-gate-4 are folded in. Re-spec mode, mechanical gaps: applied the stated fixes without re-exploring the code.

- Gap 1: Scope now says the Ignore set is local state of `MergeSuggestions`, reset because `HostReview` remounts per `roundIndex`, with no round prop passed. It must not live above `HostReview`. The old (respec 1) criterion is replaced by a (respec 2) criterion: a `RevealView` test ignores a pair, rerenders with the next round's view carrying the same group numbers, and expects the row shown. The mutation that must fail is an Ignore set hoisted above `HostReview` (for example into `RevealView`) and keyed by pair only.
- Gap 2: the service criterion adds the case where the host first merges two other raw groups so the reviewed groups are renumbered. A pair that still refers to different raw groups must stay in the host view with its raw numbers. A test fails if `buildView` passes the reviewed reveal as `rawReveal`. The Tests bullet in Scope names this case.
- Non-blocking: the `RoundReveal` Docs bullet now says it gets a doc comment, since it has none today.
- `## Re-spec 2 - 2026-11-27` appended, with three bullets.
- Lint: `ticket-lint.py --spec` reported no errors or warnings (rc=0).
- Diagrams: the existing flowchart is unchanged.
- Open questions: none. No overlap with other tickets. No branch exists, so no branch work stands or needs redoing.
- Pattern search: Scope's other "keyed by round" wording was the only site of the Ignore statement. I changed it.
