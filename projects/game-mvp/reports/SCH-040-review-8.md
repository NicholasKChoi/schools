# SCH-040 review (8)

- Branch `sch-040-aliases-and-fuzzy-closeness`, tip `03e0a2f453007bafb3f4df050b543285ffe3d68a`, base `origin/main` (8f6681c). Full review after rework 1 (review bounced it at 3cdebd4).
- Verdict: **REQUEST CHANGES**

Six of the seven Required fixes landed as directed, and their breaks are recorded in implementer report 7. The seventh, the overflow fix, removes the horizontal scroll at 375 px. But `break-all` also splits ordinary words in every field error message, at both widths. I suggested `break-all` in review 6 myself; the browser check shows it was the wrong one of the two classes the ticket allows. `wrap-anywhere` fixes the overflow without the mid-word breaks (measured below).

## Blocking findings

1. `src/components/create-room-form.tsx:205` - correctness - The `break-all` class on the shared field error `<p>` sets `word-break: break-all`. That lets the browser break any word at the line end, not only the unbreakable token.
   - Evidence (UI inspection, Chromium, dev server on `localhost`):
     - At 375 px, the long-alias message renders as "…must be at most 8" / "0 characters ("New York")." (screenshot `long-alias-375.png`). The long-name message splits "80" the same way.
     - At 1280 px, both too-long messages render as "…at most 80 character" / "s (…" (screenshot `long-name-1280.png`).
     - The class sits in `errorText`, so every field error on the form (password, timer, prompt text, answers) wraps this way whenever it runs past one line.
   - Why it matters: this is a visible defect in the UI the diff changes (text broken mid-word). The rework added it to every form error.
   - Direction: replace `break-all` with `wrap-anywhere` (Tailwind 4.3 `overflow-wrap: anywhere`; the ticket's criterion allows either). Measured in the same pages with the error `<p>` switched to `overflow-wrap: anywhere`:
     - 375 px, long name: lines are "Each accepted answer and alias must be at most " / "80 characters " / `("xxx…` / `…x").`, and `document.documentElement.scrollWidth` is 375.
     - 375 px, long alias: "…at most " / `80 characters ("New York").`
     - 1280 px: "…at most 80 " / "characters …", with no word split.
     - Only the 81-character token breaks, and the page does not scroll sideways. (`break-words` is not enough here: `overflow-wrap: break-word` does not lower the min-content width inside the flex column.)
     - Change the assertion at `src/components/create-room-form.test.tsx:256` to `toContain("wrap-anywhere")`. Record the break: the class removed from `:205`, which fails `:256` after both exact-string checks pass.

## Required-fixes check (Rework 1 against review 6)

| # | Required fix | Landed | Evidence |
|---|---|---|---|
| 1 | `break-all` or `wrap-anywhere` on the error `<p>`; covered by a test or the review's 375 px check | Landed, but see finding 1 | `create-room-form.tsx:205`; class assertion `create-room-form.test.tsx:255-256`; 375 px: `scrollWidth` 375 (was 632) |
| 2 | Over-limit alias row from `MAX_ALIASES_PER_ENTRY + 1` | yes | `parse-answer-lines.test.ts:7`, `:31-35`; break `.slice(0, 5)` fails that row alone |
| 3 | Empty-string round-trip row dropped; breaks for `" \| "` join and `answers.slice(1)` | yes | `:55` filters `expected.length > 0`; both breaks recorded with the failing rows named |
| 4 | Valid "entry with aliases" row deleted | yes | `schemas.test.ts` diff |
| 5 | `aliases: undefined` break for the keys assertion | yes | recorded: `['text','aliases']` vs `['text']`, and the `toEqual` before it passed |
| 6 | Break naming every entry for `not.toContain("Ohio")` | yes | recorded: received `"Ohio, New York" can have at most 5 aliases.` |
| 7 | Exact-string checks; `tooMany` and its `cleanup()` dropped; breaks recorded | yes | `create-room-form.test.tsx:247-257` is exactly as directed; both breaks recorded with received messages |

The delta (`3cdebd4..03e0a2f`) touches only these four files and these lines.

## Spec gaps

None.

## Acceptance criteria

| Criterion | Verdict | Evidence |
|---|---|---|
| `parseAnswerLines` cases | pass | `parse-answer-lines.ts:9-15`; table rows and the "omits the aliases key" test |
| `formatAnswerLines` round trip and the separator test | pass | `:17-21`; join test; round-trip rows over the non-empty cases; the `" \| "` and `slice(1)` breaks fail the multi-entry and single-entry rows |
| Alias groups with its name, both schooled; alias vs an unrelated answer | pass | `match.ts:19-28`; `match.test.ts` "aliases" describe |
| A form under two entries gives entry 0, in both orders | pass | first-wins `!index.has`; the buildAnswerIndex alias rows and the answerKey table |
| Empty alias skipped; prompts without aliases or without the key group as before | pass | `normalized !== ""`; the `?!` row; "groups prompts without aliases as before" |
| Schema accepts and carries aliases, rejects `\|`, a long alias, an empty alias, and max+1 | pass | `schemas.ts:17-22`; rows; carry-through test; path table |
| (respec 1) Boundaries from constants; named test pins 7, 250, 5 | pass | `schemas.test.ts` rows; `describe("limits")` |
| `fuzzy.ts` table and mutations | pass | matches design M3 Fuzzy exactly; recorded breaks (review 6) |
| Boundary test lists `fuzzy`; removing the import fails | pass | `server-only-boundary.test.ts:14` |
| Form: initial aliases shown, payload with aliases, no key without `\|`, label | pass | tests at `:101-113`, `:350-363`; label seen in the browser |
| Form messages: alias count names the entry; distinct too-long message; entry-count message; Add prompt cap | pass | browser: `"New York" can have at most 5 aliases.`, `Each accepted answer and alias must be at most 80 characters ("New York").`, `At most 250 accepted answers per prompt.` |
| (respec 1) Tests build maxima from constants | pass | finding 2 of review 6 fixed; no literal maxima remain in the changed tests |
| Pre-existing tests keep assertions except by the rule; edited tests listed | pass | implementer report 7 lists the four edits; each is a test of the changed behavior or a Required fix |
| lint, typecheck, test, build | pass | ran here: `npm run lint` and `npm run typecheck` clean; vitest on `src/lib/game` and the form test gave 15 files and 729 passed. Full `npm test` and `npm run build` are per the implementer's record. |
| (rework 1) Long unbroken name wraps at 375 px, no horizontal scroll | pass as worded | browser: `documentElement.scrollWidth` 375 at 375 px for the long-name state. The class chosen adds mid-word breaks to ordinary words (finding 1). |
| No INVARIANTS.md regressions | pass | see below |

## Invariants touched

- **One server-side matching function: holds.** Aliases reach sameness only through `buildAnswerIndex`/`answerKey` in server-only `match.ts`. The form re-parses its own text only to name an entry in a message. `fuzzy.ts` is server-only and imported by no client.
- **Prompts stay hidden until played: holds.** The accepted lists reach only the create request and the store. No view or payload changed.
- **Room password gates the room: holds.** No route or service change.
- **No answer shown before the reveal: holds.** No room view changed.
- spec-checklist: names match the design (`AcceptedAnswerSchema`, `MAX_ALIASES_PER_ENTRY`, `formatAnswerLines`, `editDistance`/`maxEdits`/`isClose`). Nothing out of scope is implemented. No invented constants.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this step was skipped.

## UI inspection

- Setup:
  - Served the task checkout with `npm run dev` on port 3471, outside the command sandbox, since a sandboxed server is unreachable from the next command. Loaded it via `localhost`.
  - Used the cached Chromium headless shell 1248.
  - Loaded `/` at 375 and 1280 px in six states: initial; empty submit (password and prompt-text errors); long name (`x*81 | NYC`); long alias (`New York | x*81`); too many aliases (`Ohio\nNew York | a1 … a6`); too many entries (251 lines).
- Results:
  - Horizontal overflow: none in any state. `documentElement.scrollWidth` equals the viewport everywhere, and the error `<p>` has `scrollWidth == clientWidth` (317 px at 375, 390 px at 1280). Review 6's 632 px overflow is gone.
  - Mid-word wraps (finding 1):
    - 375 px: "80" in both too-long messages.
    - 1280 px: "characters" in both too-long messages.
    - The 81-x token breaks too, which is intended.
  - Clipped or overlapping boxes: none.
  - Computed style: `word-break: break-all` on every error `<p>`.
- Screenshots read: `long-alias-375.png` and `long-name-1280.png` (the flagged states), plus one per view.
- Re-measured with `overflow-wrap: anywhere` swapped in live: results as in finding 1.
- The server was stopped and port 3471 is free.

## Non-blocking notes

- `create-room-form.test.tsx:255-256` checks a class name for a layout effect that jsdom cannot measure. The ticket allows this, with the 375 px browser check as the real evidence. The assertion is still worth keeping, pointed at the right class, so the class cannot be dropped silently.
- Notes carried from review 6 that still apply:
  - The `|` branch of `describeAnswerIssue` (`create-room-form.tsx:52`) cannot be reached from the form and has no test.
  - In `match.test.ts`, the `Array.from({ length: 4 }, …)` filler builder appears three times.

## Coverage

- Diffs reviewed: every file in `git diff origin/main...HEAD` (13 files), plus the rework delta `3cdebd4..03e0a2f` line by line.
- Checked against: implementer report 7's mutation record, design M3 Fuzzy, spec-checklist, and INVARIANTS.
- Commands run in a scratch checkout: lint, typecheck, and vitest on the changed test areas. No acceptance or e2e tests were run.
- REPO.md checklist:
  - "Every diff": no Next.js API use. The one changed `"use client"` file imports only shared modules.
  - "App UI": does not apply (no `src/app/**` change).
  - "Shared code": no `next.config.ts` change.
- LESSONS.md has no entries. No LSP tool was available.
