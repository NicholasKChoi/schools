# SCH-041 implementer report 11 (Rework 1)

- Ticket: SCH-041-submit-time-correction (rework pass, `## Rework 1` Required fixes only)
- Branch: sch-041-submit-time-correction
- Tip: 31cbda08b6ab26b6b8c1571283e04c427f5b4766 (parent 2b32345)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-041-submit-time-correction
- Base: origin/main

## Checkout
- Pre-call: tip 2b32345661ec5a404273d4230c30c9e0d3b6ec86. The checkout has no `origin/sch-041-submit-time-correction` ref, so the own-commit check was skipped (common.md Checkouts, Skips). `checkout.sh task` printed `reused ... 2b32345...`. The tip did not change.

## Required fixes (both ticked in the ticket)
- [x] Added `expect(applyView).not.toHaveBeenCalled();` to the test "does not refresh for a suggestion that settles after unmount".
- [x] Added `wrap-anywhere` to the suggestion line's classes (`min-h-5 wrap-anywhere text-sm`). This is the same utility create-room-form.tsx:205 uses for user text. It only sets `overflow-wrap: anywhere`, so a normal answer renders the same.

## Files touched
- src/components/room/round-view.tsx: adds `wrap-anywhere` to the `aria-live="polite"` suggestion `<p>`.
- src/components/room/round-view.test.tsx: adds the `applyView` assertion to the unmount test.

## Tests
- `npx vitest run src/components/room/round-view.test.tsx`: 34 passed.
- `npm test`: 38 files passed, 1349 tests passed, 58 skipped.
- Invariant this encodes: a suggestion that arrives after unmount neither refreshes nor applies a view.
- I added or edited no acceptance spec.

## Pre-existing tests edited
- `src/components/room/round-view.test.tsx:"does not refresh for a suggestion that settles after unmount"` is this branch's own test, not a test on main. I added one assertion as Rework 1 requires. The name is unchanged.

## Doc claims
- None added or changed.

## Pinned outputs
- None.

## Mutation checks
- Scratch: `mutate-SCH-041`, created with `checkout.sh scratch ... mutate-SCH-041 sch-041-submit-time-correction sch-041-submit-time-correction`. I copied in the two modified files and committed them in the scratch with explicit paths.
- Provisioning: `npm ci --no-audit --no-fund --cache /tmp/claude-1000/npm-cache`. The default `~/.npm` cache is read-only in the sandbox (EROFS), so I used the temp cache. No codegen, and no acceptanceSetup, since no spec is under check.
- Break 1:
  - Where: src/components/room/round-view.tsx:105-106, the prescribed break. I put `if (result.ok) { applyView(result.data as RoomView); return; }` at the top of the `!mounted.current` branch.
  - Run: `npx vitest run src/components/room/round-view.test.tsx -t 'settles after unmount'`.
  - Result: "does not refresh for a suggestion that settles after unmount" failed at round-view.test.tsx:374, the new `expect(applyView).not.toHaveBeenCalled()`, with 1 call `{ suggestion: "Krillin" }`. Line 373 (`refresh`) still passed.
  - The `-t` filter also matched the existing test "does not apply an ok that settles after unmount", which failed too. That test is not under check.
  - Reset: `git checkout -- src/components/room/round-view.tsx && git diff --exit-code` printed clean.
- The `wrap-anywhere` class has no unit test, because jsdom does no layout. It adds no test, row or assertion, so there is nothing to mutation-check.
- tree-record before: ` M src/components/room/round-view.test.tsx`, ` M src/components/room/round-view.tsx`, hash 305db41109f019b9216686773613e79b95d53bb5.
- tree-record after: identical listing, hash 305db41109f019b9216686773613e79b95d53bb5. The two records match.
- Scratch removed (`removed .../worktrees/mutate-SCH-041`).

## Stages
- codegen: not set.
- lint (`npm run lint && npm run typecheck`): passed, 0 issues.
- build (`npm run build`): passed.
- unit (`npm test`): passed.
- Every stage ran.

## Invariant check
- No answer shown before the reveal: upheld. The line shows only the sender's own typed text and the one returned name.
- One server-side matching function: upheld. The client does no comparison beyond the existing raw `text === suggestion.from`.
- Prompts stay hidden until played: upheld. Nothing changed in the payload.
- Room password gates the room: upheld. The server is unchanged.

## Unverified assumptions added
- None.

## Out-of-scope findings
- None.

## Status
needs_review
