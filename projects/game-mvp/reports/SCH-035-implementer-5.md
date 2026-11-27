# SCH-035 implementer 5 (rework 1)

- Ticket SCH-035, branch `sch-035-end-summary-column-gutter`, tip `0df7252f72b4ae0f1ffe1a90acf4a82e5de0e612` (was 76765d7; `checkout.sh task` reused the checkout and left the tip unchanged, so no own-commit check was needed).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-035-end-summary-column-gutter`
- Status: `needs_review`

## Files touched

- `src/components/room/summary-view.test.tsx`: renamed the test at line 52 to `it("separates the two columns by at least 16px", () => {`. No component change.

## Required fixes

- [x] Mutation `{p.name}` to `{p.name.slice(0, 19)}`: see Mutation checks.
- [x] Bug regression at base: see below.
- [x] Real-app measurement at `/r/<id>`: see below.
- [x] Rename: done.

## Bug regression at base

Scratch `regress-SCH-035` at base `origin/main` (f332635), with the branch's new `summary-view.test.tsx` copied in. After `npm ci`, run: `npx vitest run src/components/room/summary-view.test.tsx` gave 5 failed, 8 passed. Each failure is on its intended assertion:

| Test | Assertion that failed at base |
|---|---|
| separates the two columns by at least 16px | `expected NaN to be greater than or equal to 16` (no inline column gap at base, so it reads NaN, not 4) |
| renders AAAAAAAAAAAAAAAAAAAA in full and lets it shrink and break | `expected 'auto' to be '0px'` |
| renders Alexandra Bartholome in full and lets it shrink and break | `expected 'auto' to be '0px'` |
| keeps you on one line at full size | `expected 'normal' to be 'nowrap'` |
| keeps 100 drinks on one line at full size | `expected 'normal' to be 'nowrap'` |

Scratch removed with `checkout.sh remove`.

## Mutation checks

Run in the `mutate-SCH-035` scratch (branch tip 0df7252, provisioned with `npm ci`; no codegen or acceptance setup configured). Task-checkout `tree-record.sh` before the scratch was created and after removal: both `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing. They match.

| Break | Test run | Result |
|---|---|---|
| `summary-view.tsx:19` `{p.name}` to `{p.name.slice(0, 19)}` | `summary-view.test.tsx` | 2 failed, 11 passed. Row `renders AAAAAAAAAAAAAAAAAAAA in full...` failed with `Unable to find an element with the text: AAAAAAAAAAAAAAAAAAAA`; row `renders Alexandra Bartholome in full...` failed with `Unable to find an element with the text: Alexandra Bartholome`. Both on `getByText`. Reset with `git checkout -- <file>`, `git diff --exit-code` clean. |

The rename changes only a test title; the earlier breaks 1 to 7 in `reports/SCH-035-implementer-3.md` still apply to the same assertions.

## Real-app measurement (criterion 5)

Method: `commands.preview` equivalent (`npm run dev -- --port 3135` on the in-memory store, started and stopped by one script, since a server started in one sandboxed command is unreachable from the next; production `next start` cannot be used because it needs the Redis store). Over the HTTP API: created a room with 12 prompts, joined 30 players (6 named `W`x19 plus a letter, 6 named `Alexandra Bartholom?` of 20 characters, 18 short names), all answered every round so the reveal opened, advanced through the rounds and ended from the last reveal. Loaded `/r/<roomId>` in headless Chromium 1248 (via `playwright-core` from another project's `node_modules`) as the first `W` player, with a stored session in localStorage, at each viewport. The page must be opened as `localhost`; `127.0.0.1` never hydrates in the Next dev server (cross-origin dev resources). Temporary scripts were in `/tmp/claude-1000/sch035`, not in the repo.

Worst case: 12 of 30 names are 20 characters, every row has "12 drinks", viewer row has "you" plus "12 drinks".

| Viewport | Column gap (computed) | Measured gap between columns | List top | List height | List bottom | Viewport height | Overlapping row boxes | Text rects past their row | Horizontal scroll |
|---|---|---|---|---|---|---|---|---|---|
| 375x667 | 24px | 24.5px | 84 | 744 | 828 | 667 | 0 | 0 | none (scroll width 375) |
| 390x844 | 24px | 24px | 84 | 696 | 780 | 844 | 0 | 0 | none (scroll width 390) |

Page chrome above the list is 84px (`py-8` plus the 36px "Game over" heading plus `gap-4`), as the review estimated. I read the 375x667 full-page screenshot: gutter visible, each drink label right-aligned in its own column, `W` names wrap inside their column, "you" on one line.

One-screen decision from these figures:
- 390x844: the whole summary list ends at 780 px, inside the 844 px viewport, with 64 px to spare, so 30 players fit one screen with the worst-case names.
- 375x667: the list ends at 828 px, 161 px past the viewport, so the worst case scrolls. This is the allowed, reported overflow: 12 of 30 names of 20 `W` (the widest glyph) with "12 drinks" on every row is the worst I could build; narrower names wrap less. No font-size change (out of scope), wrapping kept (no truncation, as the ticket requires). Earlier report 3's figure (696 list-only, about 29 px over) is superseded: it omitted the 84 px header and used a smaller drink label.
- The page continues below the list (the last round's reveal and the "Create a new room" link); that is existing behavior and not measured against the one-screen bar.
- Not covered: mobile Safari (stays in the ticket's Unverified assumptions).

## Clean

- `npm run lint && npm run typecheck`: zero issues.
- `npm run build`: succeeded (it wrote only gitignored `.next`).
- `npm test`: 36 files, 1205 passed, 58 skipped, 0 failed.
- Codegen: none configured. `git status` clean after commit.

## Doc claims

The only text change is the test title `separates the two columns by at least 16px`; it is true because the test asserts `columnGap >= 16` from the computed style (`summary-view.test.tsx:52`).

## Pinned outputs, pre-existing tests edited, unverified assumptions

None added. No pre-existing test was edited.

## Invariant check

Layout and test title only; no answer, matching, or prompt data touched. All hold.

## Out-of-scope findings

- The Next dev server never hydrates a page loaded as `http://127.0.0.1:<port>` (HMR websocket and client chunks stall at "Loading room..."); `localhost` works. Anyone doing a browser check on `commands.preview` needs `localhost`. Not filed in BACKLOG.md.
