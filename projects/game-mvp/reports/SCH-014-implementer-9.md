# SCH-014 implementer report (9), Rework 1

- Ticket: SCH-014, Add the round, countdown, reveal views and host controls (Feature, risk high). This is the corrective pass for Rework 1 (review report 8).
- Branch: `sch-014-round-countdown-reveal-views`. Base: `origin/main` (2562055).
- Tip SHA: `76db79c6065c60a8891d1bfde5e67b0c30e2acb8`. One new commit on top of `a641703`: "test: Share pending submit and advance setup in room view tests".
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-014-round-countdown-reveal-views`
- Status: **needs_review**

## Setup

- `checkout.sh task … sch-014-round-countdown-reveal-views origin/main` printed `reused … a641703` and exited 0.
- Own-commit check: skipped. The checkout had no `origin/sch-014-round-countdown-reveal-views` ref (`git rev-parse --verify` exit 1), so the script cannot rewrite local commits. The tip was a641703 both before and after the call.

## Required fixes (all ticked in the ticket)

- [x] `round-view.test.tsx`: added `startSubmit(view = makeView(), text = "Pizza")`, which returns `{ call, rerender, unmount }`. It calls `pending()`, `renderRound(view)`, `type(text)`, and `fireEvent.submit(answerForm())`. Five blocks now use it:
  - the error table (`startSubmit(makeView(), "?!")`);
  - "clears the lock, typed text, and error on the next round";
  - the three late-result tests.
- [x] `host-controls.test.tsx`: added `startAdvance(view, beforeClick?)`, which returns `{ call, rerender }`. It calls `pending()`, `renderControls(view)`, an optional `beforeClick()`, then `fireEvent.click(button()!)`. Four blocks now use it: the request table, the error table, and both late-result tests.
  - Both assertions that ran before the click are kept unchanged, passed as `beforeClick`:
    - `expect(button()!.disabled).toBe(false)`, now at l.126;
    - `expect(button()!.textContent).toBe("Next prompt")`, now at l.168.
- [x] I re-ran every recorded R and H break against the new files. No assertion was changed, added, or removed. Only the setup lines moved into the helpers.

## Files touched

- `src/components/room/round-view.test.tsx`: new `startSubmit` helper, used in 5 blocks.
- `src/components/room/host-controls.test.tsx`: new `startAdvance` helper, used in 4 blocks.

No production file changed. The `git diff --stat a641703` shows these 2 files only: 27 insertions, 34 deletions.

## Tests run

- `npx vitest run src/components/room`: 4 files, 48 passed, 0 failed.
- `npm test`: 25 files, 550 passed, 58 skipped (the existing Redis-gated store tests), 0 failed.
- The invariants the tests encode are unchanged from report 7.
- No acceptance spec was added or edited, because `acceptanceHarness` is empty.

## Pre-existing tests edited

None. The two edited files are this branch's own new tests, not files on the base.

## Doc claims

None. I added no comments or doc sentences.

## Pinned outputs

None.

## Mutation checks

- **Where**: all breaks ran in the `mutate-SCH-014` scratch, never in the task checkout. I created it with `checkout.sh scratch "$PROJECT_DIR" mutate-SCH-014 sch-014-round-countdown-reveal-views sch-014-round-countdown-reveal-views` at 76db79c. The fix was committed before the scratch was created, so there were no uncommitted files to copy in.
- **Provisioning**: `run.sh <scratch> "npm ci --cache /tmp/claude-1000/sch014/npm-cache --prefer-offline --no-audit --no-fund"`. A cache flag is needed because `~/.npm/_cacache` is read-only in the sandbox. There is no codegen or acceptance setup.
- **Runner**: the same runner as report 7, `/tmp/claude-1000/sch014/mutate.sh`, with the same substitutions. I ran it with the `R` filter and then the `H` filter.
  - Logs: `/tmp/claude-1000/sch014/out-c3-R.txt` and `out-c3-H.txt`.
  - All 50 R breaks and 27 H breaks applied (0 "NOT APPLIED").
  - Every break printed `RESET OK` (`git checkout -- <file>`, then `git diff --quiet`).
  - The two extra one-off runs of R42 also ended with `git checkout -- … && git diff --exit-code` → `RESET OK`.
- **tree-record.sh** on the task checkout gave the same output before creating the scratch and after removing it:
  - status listing empty;
  - `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- **Removal**: `checkout.sh remove … mutate-SCH-014` exited 0.

All lines below refer to the test files at 76db79c.

### round-view.tsx (and countdown.tsx) -> round-view.test.tsx

The lines moved because the helper adds 8 lines above the tests and the five blocks shrank. Each break fails the same items as in report 7:

- R01: l.141 (input present for the host), l.175 (host page contains `myAnswer`).
- R28: l.142.
- R29: l.143.
- R03, R04, R05: l.144, l.167. R04 also fails l.280.
- R43: l.149, l.292, l.317, l.331.
- R44: l.152.
- R02: l.153, l.297, l.305, l.313, l.325.
- R27: l.153, l.229, l.234, l.295, l.303, l.313, l.325.
- R45: l.172, both rows.
- R08: l.177, l.209.
- R46: l.178, l.210.
- R30: l.191.
- R31: l.192, and whitespace Enter row l.238.
- R10a: l.194, and whitespace Enter row l.238.
- R32: l.196, l.291.
- R12: click row l.199.
- R13: Enter row l.199; pending-row setup l.220. Through `startSubmit`'s `fireEvent.submit` it also fails l.312, l.343, l.353 and the error rows.
- R06, R33: l.200, both rows.
- R09a: l.201.
- R07: l.205.
- R34: l.206.
- Enter guard rows (l.238):
  - R09b: the pending row;
  - R10b: the whitespace row;
  - R11: the time's-up row;
  - R35: the time's-up row, plus l.296 and l.304.
  - R26 fails the time's-up row's setup at l.229, l.234, and also l.295, l.303.
- **Error table**, all through `startSubmit(makeView(), "?!")`:
  - l.251:
    - R14 and R48: the already_answered row;
    - R47: the answer_empty and store_unavailable rows;
    - R16: the round_closed row.
  - l.252:
    - R48: the already_answered row;
    - R15b: the answer_empty row;
    - R49: the round_closed row;
    - R17: the store_unavailable row.
  - l.253: R15a, the answer_empty and store_unavailable rows.
  - l.254: R18, all four rows.
- R19: l.263.
- R20: l.267.
- R50: l.263, l.290, l.317, l.331.
- R21: l.270, l.317, l.331, l.342.
- Joiner test: R24 l.279, R25 l.280, R22 l.281, R23 l.282.
- **Per-round reset, through `startSubmit`**: R15a and R17 fail its l.312–314 checks, and R21 fails l.317 (`formState`).
- **Late results, through `startSubmit`**:
  - R38: l.332, l.342, l.352.
  - R36: l.333.
  - R37: l.343, l.353.
- R39 and R40: the import test fails at l.361.
- **Rejected alternative** (`alts/round-view.alt1.tsx`): one long-lived instance that resets per-round state in effects and handles every settled submit against what is rendered now.
  - R41 fails on its own checks:
    - l.331: `formState` `error` is "Message for store_unavailable", expected null;
    - l.342 and l.352: `applyView` was called once.
  - R42 is the same alternative restoring the sent text. At l.331 the diff shows `value` "Pizza" instead of "Taco" and `error` "Message for store_unavailable" instead of null.
  - The alt file has no progress list, so the progress-based tests also fail with a missing-list error. Those failures are not counted as evidence.

### host-controls.tsx -> host-controls.test.tsx

- H01: last-prompt row l.108, l.143, l.174.
- H02: not-last row l.108, and l.168. l.168 is the kept pre-click assertion, now run through `startAdvance`'s `beforeClick`: "expected 'End game' to be 'Next prompt'", stack `:168:37` from `:167`. H02 also fails l.191.
- H03: lobby row l.108.
- H04: answering and ended rows l.107.
- H05: player row l.107.
- H06: minimum row l.116.
- H07a: minimum-minus-one row l.116.
- H07b: minimum-minus-one row l.117.
- H24: minimum row l.117.
- H25: l.126 col 84. This is the kept pre-click assertion `expect(button()!.disabled).toBe(false)` inside `beforeClick`: "expected true to be false". H25 also fails l.116 and the post-click checks.
- H26: l.128.
- H08: l.129, both rows.
- H09a: l.132, l.154.
- H10: l.135.
- H11: l.136.
- H27: l.139.
- H12: l.142, l.174, l.189.
- H23 (alt, `ALT_LATCH_LABEL=1`): l.143, both rows.
- H14: stale row l.158.
- H15: not_enough_players and store rows l.158.
- H13: stale row l.159.
- H17: not_enough_players and store rows l.159.
- H18: l.160, all rows.
- H16: l.161.
- H21: l.179, l.190.
- H20: l.180.
- H19: l.191.
- **Rejected alternative** (`alts/host-controls.alt.tsx`), H22: l.174 (error shown) and l.190 (`applyView` called).

I did not re-run the countdown and reveal-view breaks (C01–C14, V01–V18). Those test files and all production files are byte-identical to a641703.

## Codegen, build, lint

- `codegen`: not set.
- `npm run build`: passes. It needed `fonts.googleapis.com` and `fonts.gstatic.com` allowed for `next/font`, as in report 7.
- `npm run lint`: 0 issues.
- `npm run typecheck` (`next typegen && tsc --noEmit`): 0 issues.
- `git status` is clean after build. `git diff --stat origin/main` lists only the 8 SCH-014 files, with no lockfile, formatting, or editor changes.

## Invariant check

Unchanged from report 7, because no production code changed. All four hold:
- No answer shown before the reveal.
- One server-side matching function.
- Room password gates the room.
- Prompts stay hidden until played.

## Unverified assumptions added

None.

## Out-of-scope findings

None new.

## Status

`needs_review`. Committed to `sch-014-round-countdown-reveal-views` at `76db79c`; not pushed.
